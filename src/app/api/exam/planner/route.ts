import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeReverseStudyPlan } from "@/lib/planner";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const courseId = String(body.courseId || "");
    const action = String(body.action || "update");

    if (!courseId) {
      return NextResponse.json({ error: "Thiếu courseId." }, { status: 400 });
    }

    const existing = await prisma.course.findUnique({
      where: { id: courseId },
      include: { nodes: { orderBy: { orderIndex: "asc" } } },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy học phần." },
        { status: 404 }
      );
    }

    let updatedCourse = existing;

    if (action === "skip-day") {
      updatedCourse = await prisma.course.update({
        where: { id: courseId },
        data: { skippedDays: { increment: 1 } },
        include: { nodes: { orderBy: { orderIndex: "asc" } } },
      });
    } else if (action === "reset-skip") {
      updatedCourse = await prisma.course.update({
        where: { id: courseId },
        data: { skippedDays: 0 },
        include: { nodes: { orderBy: { orderIndex: "asc" } } },
      });
    } else {
      const examDateStr = body.examDate ? String(body.examDate) : null;
      const targetLevel = Number(body.targetLevel || existing.targetLevel);
      const parsedDate = examDateStr ? new Date(examDateStr) : existing.examDate;

      updatedCourse = await prisma.course.update({
        where: { id: courseId },
        data: {
          examDate:
            parsedDate && !Number.isNaN(parsedDate.getTime())
              ? parsedDate
              : existing.examDate,
          targetLevel: Math.min(4, Math.max(2, targetLevel)),
          skippedDays: 0,
        },
        include: { nodes: { orderBy: { orderIndex: "asc" } } },
      });
    }

    const plan = computeReverseStudyPlan(
      updatedCourse.nodes,
      updatedCourse.examDate,
      updatedCourse.targetLevel,
      updatedCourse.skippedDays
    );

    return NextResponse.json({
      course: {
        id: updatedCourse.id,
        examDate: updatedCourse.examDate?.toISOString() ?? null,
        targetLevel: updatedCourse.targetLevel,
        skippedDays: updatedCourse.skippedDays,
      },
      plan,
    });
  } catch (error) {
    console.error("Planner API error:", error);
    return NextResponse.json(
      { error: "Lỗi khi cập nhật lộ trình học tập ngược." },
      { status: 500 }
    );
  }
}
