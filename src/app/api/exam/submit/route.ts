import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface SubmittedQuestion {
  id: string;
  nodeId: string;
  nodeTitle: string;
  question: string;
  correctAnswer: string;
  explanation: string;
  userAnswer: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const courseId = String(body.courseId || "");
    const durationMin = Number(body.durationMin || 15);
    const tabSwitches = Number(body.tabSwitches || 0);
    const items = (body.items || []) as SubmittedQuestion[];

    if (!courseId || items.length === 0) {
      return NextResponse.json(
        { error: "Dữ liệu nộp bài không hợp lệ." },
        { status: 400 }
      );
    }

    let correctCount = 0;
    const nodeMap = new Map<
      string,
      { nodeTitle: string; correct: number; total: number }
    >();

    const gradedItems = items.map((item) => {
      const isCorrect =
        (item.userAnswer || "").trim() === (item.correctAnswer || "").trim();
      if (isCorrect) correctCount += 1;

      const cur = nodeMap.get(item.nodeId) || {
        nodeTitle: item.nodeTitle,
        correct: 0,
        total: 0,
      };
      cur.total += 1;
      if (isCorrect) cur.correct += 1;
      nodeMap.set(item.nodeId, cur);

      return { ...item, isCorrect };
    });

    const totalQuestions = items.length;
    const score = Number(((correctCount / totalQuestions) * 10).toFixed(2));

    const breakdown = Array.from(nodeMap.values()).map((b) => ({
      nodeTitle: b.nodeTitle,
      correct: b.correct,
      total: b.total,
      accuracy: Math.round((b.correct / b.total) * 100),
    }));

    const session = await prisma.examSession.create({
      data: {
        courseId,
        score,
        totalQuestions,
        correctCount,
        durationMin,
        tabSwitches,
        breakdown: JSON.stringify(breakdown),
      },
    });

    const now = new Date();
    await prisma.userStats.upsert({
      where: { id: "default" },
      update: { totalXp: { increment: 40 + correctCount * 5 }, lastStudyDate: now },
      create: {
        id: "default",
        streakDays: 1,
        totalXp: 40 + correctCount * 5,
        lastStudyDate: now,
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      score,
      correctCount,
      totalQuestions,
      tabSwitches,
      breakdown,
      gradedItems,
    });
  } catch (error) {
    console.error("Submit exam error:", error);
    return NextResponse.json(
      { error: "Lỗi khi chấm điểm bài thi." },
      { status: 500 }
    );
  }
}
