import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generatePracticeQuestions } from "@/lib/gemini-practice";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nodeId = String(body.nodeId || "");
    const mode = (body.mode || "mixed") as "mcq" | "fill_blank" | "mixed";

    if (!nodeId) {
      return NextResponse.json({ error: "Thiếu nodeId." }, { status: 400 });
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

    const questions = await generatePracticeQuestions(
      node.course.title,
      node,
      mode
    );

    return NextResponse.json({ questions });
  } catch (error) {
    console.error("Generate practice error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Lỗi khi tạo câu hỏi luyện tập.",
      },
      { status: 500 }
    );
  }
}
