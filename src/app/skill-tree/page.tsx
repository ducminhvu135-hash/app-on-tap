import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";
import { applyKnowledgeDecay } from "@/lib/decay";
import {
  SkillTreeView,
  type CourseWithNodesDTO,
} from "@/components/SkillTreeView";

export const dynamic = "force-dynamic";

export default async function SkillTreePage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; node?: string }>;
}) {
  await ensureSeedData();
  await applyKnowledgeDecay();
  const params = await searchParams;

  const courses = await prisma.course.findMany({
    include: {
      nodes: {
        orderBy: { orderIndex: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const serializedCourses: CourseWithNodesDTO[] = courses.map((c) => ({
    id: c.id,
    title: c.title,
    code: c.code,
    description: c.description,
    sourceType: c.sourceType,
    sourceSummary: c.sourceSummary,
    targetLevel: c.targetLevel,
    nodes: c.nodes.map((n) => ({
      id: n.id,
      courseId: n.courseId,
      title: n.title,
      summary: n.summary,
      keyTerms: n.keyTerms,
      orderIndex: n.orderIndex,
      masteryScore: n.masteryScore,
      level: n.level,
      lastReviewedAt: n.lastReviewedAt ? n.lastReviewedAt.toISOString() : null,
      isDecayed: n.isDecayed,
    })),
  }));

  return (
    <SkillTreeView
      courses={serializedCourses}
      initialCourseId={params.course}
      initialNodeId={params.node}
    />
  );
}
