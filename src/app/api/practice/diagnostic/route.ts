import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDiagnosticTest } from "@/lib/gemini-practice";
import { getLevelFromScore } from "@/lib/mastery";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || "generate");
    const courseId = String(body.courseId || "");

    if (!courseId) {
      return NextResponse.json({ error: "Thiếu courseId." }, { status: 400 });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { nodes: { orderBy: { orderIndex: "asc" } } },
    });

    if (!course || course.nodes.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy học phần hoặc chưa có nút kiến thức." },
        { status: 404 }
      );
    }

    if (action === "generate") {
      const questions = await generateDiagnosticTest(
        course.title,
        course.sourceSummary,
        course.nodes
      );
      return NextResponse.json({ questions });
    }

    if (action === "submit") {
      const results = (body.results || []) as Array<{
        nodeId: string;
        isCorrect: boolean;
        difficulty?: string;
      }>;

      const byNode = new Map<string, { correct: number; total: number }>();
      for (const r of results) {
        const cur = byNode.get(r.nodeId) || { correct: 0, total: 0 };
        cur.total += 1;
        if (r.isCorrect) cur.correct += 1;
        byNode.set(r.nodeId, cur);
      }

      const now = new Date();
      const updatedNodes = [];

      for (const node of course.nodes) {
        const stat = byNode.get(node.id);
        let newScore = node.masteryScore;

        if (stat && stat.total > 0) {
          const ratio = stat.correct / stat.total;
          if (ratio >= 0.99) newScore = 85; // Lv4 Master
          else if (ratio >= 0.66) newScore = 68; // Lv3 Vững vàng
          else if (ratio >= 0.4) newScore = 42; // Lv2 Đang rèn luyện
          else newScore = 18; // Lv1 Đỏ - Lỗ hổng
        }

        const newLevel = getLevelFromScore(newScore);
        const updated = await prisma.knowledgeNode.update({
          where: { id: node.id },
          data: {
            masteryScore: newScore,
            level: newLevel,
            lastReviewedAt: now,
            isDecayed: false,
          },
        });
        updatedNodes.push(updated);
      }

      await prisma.userStats.upsert({
        where: { id: "default" },
        update: { totalXp: { increment: 50 }, lastStudyDate: now },
        create: { id: "default", streakDays: 1, totalXp: 50, lastStudyDate: now },
      });

      return NextResponse.json({ updatedNodes });
    }

    return NextResponse.json({ error: "Action không hợp lệ." }, { status: 400 });
  } catch (error) {
    console.error("Diagnostic API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Lỗi khi xử lý bài test định vị.",
      },
      { status: 500 }
    );
  }
}
