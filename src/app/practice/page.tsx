import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";
import { applyKnowledgeDecay } from "@/lib/decay";
import {
  PracticeClient,
  type PracticeCourseDTO,
  type ReviewCardDTO,
} from "@/components/PracticeClient";

export const dynamic = "force-dynamic";

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; node?: string; tab?: string }>;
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

  const dueCards = await prisma.reviewCard.findMany({
    where: {
      nextReviewAt: { lte: new Date() },
    },
    include: {
      node: true,
      course: true,
    },
    orderBy: { nextReviewAt: "asc" },
  });

  const serializedCourses: PracticeCourseDTO[] = courses.map((c) => ({
    id: c.id,
    title: c.title,
    code: c.code,
    nodes: c.nodes.map((n) => ({
      id: n.id,
      courseId: n.courseId,
      orderIndex: n.orderIndex,
      title: n.title,
      summary: n.summary,
      keyTerms: n.keyTerms,
      masteryScore: n.masteryScore,
      level: n.level,
    })),
  }));

  const serializedCards: ReviewCardDTO[] = dueCards.map((card) => {
    let opts: string[] = [];
    try {
      opts = card.options ? JSON.parse(card.options) : [];
    } catch {
      opts = [];
    }
    return {
      id: card.id,
      courseId: card.courseId,
      nodeId: card.nodeId,
      nodeTitle: card.node.title,
      courseTitle: card.course.title,
      type: card.type,
      difficulty: card.difficulty,
      question: card.question,
      options: opts,
      correctAnswer: card.correctAnswer,
      intervalMinutes: card.intervalMinutes,
      repetitions: card.repetitions,
      nextReviewAt: card.nextReviewAt.toISOString(),
    };
  });

  return (
    <PracticeClient
      courses={serializedCourses}
      initialReviewCards={serializedCards}
      initialCourseId={params.course}
      initialNodeId={params.node}
      initialTab={params.tab}
    />
  );
}
