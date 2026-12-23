import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";
import {
  KnowledgeEngineClient,
  type CourseListItemDTO,
} from "@/components/KnowledgeEngineClient";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  await ensureSeedData();

  const courses = await prisma.course.findMany({
    include: {
      nodes: {
        orderBy: { orderIndex: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized: CourseListItemDTO[] = courses.map((c) => ({
    id: c.id,
    title: c.title,
    code: c.code,
    description: c.description,
    sourceType: c.sourceType,
    sourceSummary: c.sourceSummary,
    createdAt: c.createdAt.toISOString(),
    nodes: c.nodes.map((n) => ({
      id: n.id,
      orderIndex: n.orderIndex,
      title: n.title,
      summary: n.summary,
      keyTerms: n.keyTerms,
      masteryScore: n.masteryScore,
      level: n.level,
    })),
  }));

  return <KnowledgeEngineClient initialCourses={serialized} />;
}
