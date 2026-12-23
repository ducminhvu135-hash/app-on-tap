import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";
import { applyKnowledgeDecay } from "@/lib/decay";
import {
  ExamPlannerClient,
  type ExamCourseDTO,
} from "@/components/ExamPlannerClient";

export const dynamic = "force-dynamic";

export default async function ExamPage() {
  await ensureSeedData();
  await applyKnowledgeDecay();

  const courses = await prisma.course.findMany({
    include: {
      nodes: { orderBy: { orderIndex: "asc" } },
      examSessions: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { createdAt: "asc" },
  });

  const serialized: ExamCourseDTO[] = courses.map((c) => ({
    id: c.id,
    title: c.title,
    code: c.code,
    examDate: c.examDate ? c.examDate.toISOString() : null,
    targetLevel: c.targetLevel,
    skippedDays: c.skippedDays,
    nodes: c.nodes.map((n) => ({
      id: n.id,
      orderIndex: n.orderIndex,
      title: n.title,
      masteryScore: n.masteryScore,
      level: n.level,
      isDecayed: n.isDecayed,
    })),
    examSessions: c.examSessions.map((s) => ({
      id: s.id,
      score: s.score,
      totalQuestions: s.totalQuestions,
      correctCount: s.correctCount,
      durationMin: s.durationMin,
      tabSwitches: s.tabSwitches,
      createdAt: s.createdAt.toISOString(),
    })),
  }));

  return <ExamPlannerClient initialCourses={serialized} />;
}
