import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getLevelFromScore } from "@/lib/mastery";
import {
  calculateMasteryDelta,
  clampMastery,
  computeNextSm2,
} from "@/lib/sm2";
import { explainWrongAnswer } from "@/lib/gemini-practice";

export const maxDuration = 60;

function normalizeAnswer(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nodeId = String(body.nodeId || "");
    const question = String(body.question || "");
    const options = Array.isArray(body.options) ? body.options : [];
    const correctAnswer = String(body.correctAnswer || "");
    const userAnswer = String(body.userAnswer || "");
    const type = String(body.type || "mcq");
    const difficulty = String(body.difficulty || "easy");
    const isSlow = Boolean(body.isSlow);

    const node = await prisma.knowledgeNode.findUnique({
      where: { id: nodeId },
      include: { course: true },
    });

    if (!node) {
      return NextResponse.json(
        { error: "Không tìm thấy nút kiến thức." },
        { status: 404 }
      );
    }

    const isCorrect =
      type === "fill_blank"
        ? normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer)
        : userAnswer.trim() === correctAnswer.trim();

    const delta = calculateMasteryDelta(difficulty, isCorrect);
    const newScore = clampMastery(node.masteryScore + delta);
    const newLevel = getLevelFromScore(newScore);
    const now = new Date();

    await prisma.knowledgeNode.update({
      where: { id: node.id },
      data: {
        masteryScore: newScore,
        level: newLevel,
        lastReviewedAt: now,
        isDecayed: false,
      },
    });

    await prisma.userStats.upsert({
      where: { id: "default" },
      update: {
        totalXp: { increment: isCorrect ? (difficulty === "hard" ? 25 : 15) : 5 },
        lastStudyDate: now,
      },
      create: {
        id: "default",
        streakDays: 1,
        totalXp: isCorrect ? 15 : 5,
        lastStudyDate: now,
      },
    });

    let tutor: { explanation: string; sourceQuote: string } | null = null;
    let sm2Label: string | null = null;

    if (!isCorrect) {
      try {
        tutor = await explainWrongAnswer(
          node.course.title,
          node.course.sourceSummary,
          node,
          question,
          userAnswer,
          correctAnswer
        );
      } catch {
        tutor = {
          explanation: `Đáp án đúng là "${correctAnswer}". Hãy xem lại phần tóm tắt của chương "${node.title}".`,
          sourceQuote: node.summary || node.course.sourceSummary || "",
        };
      }
    }

    // Lưu vào hàng đợi SM-2 nếu làm sai hoặc trả lời chậm
    if (!isCorrect || isSlow) {
      const sm2 = computeNextSm2(0, 2.5, isCorrect, isSlow);
      sm2Label = sm2.label;

      await prisma.reviewCard.create({
        data: {
          courseId: node.courseId,
          nodeId: node.id,
          type,
          difficulty,
          question,
          options: JSON.stringify(options),
          correctAnswer,
          explanation: tutor?.explanation || null,
          easeFactor: sm2.easeFactor,
          intervalMinutes: sm2.intervalMinutes,
          repetitions: sm2.repetitions,
          nextReviewAt: sm2.nextReviewAt,
        },
      });
    }

    return NextResponse.json({
      isCorrect,
      correctAnswer,
      delta,
      newScore,
      newLevel,
      sm2Label,
      tutor,
    });
  } catch (error) {
    console.error("Answer API error:", error);
    return NextResponse.json(
      { error: "Lỗi khi chấm điểm câu trả lời." },
      { status: 500 }
    );
  }
}
