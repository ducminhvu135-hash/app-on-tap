import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateMockExam } from "@/lib/gemini-exam-viva";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const courseId = String(body.courseId || "");
    const questionCount = Number(body.questionCount || 15);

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

    const questions = await generateMockExam(
      course.title,
      course.sourceSummary,
      course.nodes,
      questionCount
    );

    return NextResponse.json({ questions });
  } catch (error) {
    console.error("Generate exam error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Lỗi khi tạo đề thi giả lập.",
      },
      { status: 500 }
    );
  }
}
