import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateMasteryDelta,
  clampMastery,
  computeNextSm2,
} from "@/lib/sm2";
import { getLevelFromScore } from "@/lib/mastery";
import { explainWrongAnswer } from "@/lib/gemini-practice";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cardId = String(body.cardId || "");
    const userAnswer = String(body.userAnswer || "");
    const isSlow = Boolean(body.isSlow);

    const card = await prisma.reviewCard.findUnique({
      where: { id: cardId },
      include: {
        node: true,
        course: true,
      },
    });

    if (!card) {
      return NextResponse.json(
        { error: "Không tìm thấy thẻ ôn tập." },
        { status: 404 }
      );
    }

    const isCorrect =
      card.type === "fill_blank"
        ? userAnswer.trim().toLowerCase() ===
          card.correctAnswer.trim().toLowerCase()
        : userAnswer.trim() === card.correctAnswer.trim();

    const sm2 = computeNextSm2(
      card.repetitions,
      card.easeFactor,
      isCorrect,
      isSlow
    );

    await prisma.reviewCard.update({
      where: { id: card.id },
      data: {
        repetitions: sm2.repetitions,
        easeFactor: sm2.easeFactor,
        intervalMinutes: sm2.intervalMinutes,
        nextReviewAt: sm2.nextReviewAt,
      },
    });

    const delta = calculateMasteryDelta(card.difficulty, isCorrect);
    const newScore = clampMastery(card.node.masteryScore + delta);
    const newLevel = getLevelFromScore(newScore);
    const now = new Date();

    await prisma.knowledgeNode.update({
      where: { id: card.nodeId },
      data: {
        masteryScore: newScore,
        level: newLevel,
        lastReviewedAt: now,
        isDecayed: false,
      },
    });

    let tutor: { explanation: string; sourceQuote: string } | null = null;
    if (!isCorrect) {
      try {
        tutor = await explainWrongAnswer(
          card.course.title,
          card.course.sourceSummary,
          card.node,
          card.question,
          userAnswer,
          card.correctAnswer
        );
      } catch {
        tutor = {
          explanation: card.explanation || `Đáp án đúng: ${card.correctAnswer}`,
          sourceQuote: card.node.summary || "",
        };
      }
    }

    return NextResponse.json({
      isCorrect,
      correctAnswer: card.correctAnswer,
      nextIntervalLabel: sm2.label,
      nextReviewAt: sm2.nextReviewAt.toISOString(),
      delta,
      newScore,
      newLevel,
      tutor,
    });
  } catch (error) {
    console.error("SM2 review error:", error);
    return NextResponse.json(
      { error: "Lỗi khi cập nhật lịch ôn SM-2." },
      { status: 500 }
    );
  }
}
