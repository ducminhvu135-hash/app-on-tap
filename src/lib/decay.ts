import { prisma } from "./prisma";

/**
 * Hiệu ứng Rỉ sét (Knowledge Decay):
 * Nếu một Nút đạt Level 4 nhưng quá 7 ngày không ôn lại,
 * điểm tự động giảm nhẹ về 80đ (chuyển sang Level 3 - xanh lá).
 */
export async function applyKnowledgeDecay() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  await prisma.knowledgeNode.updateMany({
    where: {
      level: 4,
      lastReviewedAt: {
        lt: sevenDaysAgo,
      },
    },
    data: {
      masteryScore: 80,
      level: 3,
      isDecayed: true,
    },
  });
}
