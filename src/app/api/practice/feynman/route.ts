import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateFeynmanExplanation } from "@/lib/gemini-practice";
import { clampMastery } from "@/lib/sm2";
import { getLevelFromScore } from "@/lib/mastery";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nodeId = String(body.nodeId || "");
    const concept = String(body.concept || "").trim();
    const userExplanation = String(body.userExplanation || "").trim();

    if (!nodeId || !concept || userExplanation.length < 10) {
      return NextResponse.json(
        { error: "Vui lòng nhập giải thích ít nhất 10 ký tự." },
        { status: 400 }
      );
    }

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

    const evaluation = await evaluateFeynmanExplanation(
      node.course.title,
      node,
      concept,
      userExplanation
    );

    const delta =
      evaluation.score >= 7 ? 15 : evaluation.score >= 5 ? 5 : -10;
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
        totalXp: { increment: evaluation.score >= 5 ? 30 : 10 },
        lastStudyDate: now,
      },
      create: {
        id: "default",
        streakDays: 1,
        totalXp: 30,
        lastStudyDate: now,
      },
    });

    return NextResponse.json({
      evaluation,
      delta,
      newScore,
      newLevel,
    });
  } catch (error) {
    console.error("Feynman API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Lỗi khi chấm điểm Feynman Mode.",
      },
      { status: 500 }
    );
  }
}
