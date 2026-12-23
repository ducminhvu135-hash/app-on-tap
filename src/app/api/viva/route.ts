import { NextRequest, NextResponse } from "next/server";
import { runVivaTurn, type VivaTurn } from "@/lib/gemini-exam-viva";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectTitle = String(body.projectTitle || "").trim();
    const projectAbstract = String(body.projectAbstract || "").trim();
    const history = (body.history || []) as VivaTurn[];
    const studentAnswer = body.studentAnswer
      ? String(body.studentAnswer).trim()
      : undefined;

    if (!projectTitle || projectAbstract.length < 30) {
      return NextResponse.json(
        {
          error:
            "Vui lòng nhập Tên đề tài và Tóm tắt đồ án/tiểu luận (ít nhất 30 ký tự).",
        },
        { status: 400 }
      );
    }

    const result = await runVivaTurn(
      projectTitle,
      projectAbstract,
      history,
      studentAnswer
    );

    if (studentAnswer) {
      await prisma.userStats.upsert({
        where: { id: "default" },
        update: { totalXp: { increment: 25 }, lastStudyDate: new Date() },
        create: {
          id: "default",
          streakDays: 1,
          totalXp: 25,
          lastStudyDate: new Date(),
        },
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Viva API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Lỗi khi chạy phiên phản biện đồ án.",
      },
      { status: 500 }
    );
  }
}
