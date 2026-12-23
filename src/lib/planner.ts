export interface PlannerNodeInput {
  id: string;
  orderIndex: number;
  title: string;
  masteryScore: number;
  level: number;
  isDecayed: boolean;
}

export interface QuestTask {
  nodeId: string;
  orderIndex: number;
  title: string;
  masteryScore: number;
  level: number;
  isDecayed: boolean;
  priorityLabel: string;
  recommendedAction: string;
}

export interface DailyQuestDay {
  dayNumber: number;
  dateLabel: string;
  isToday: boolean;
  tasks: QuestTask[];
}

export function getTargetScoreForLevel(level: number): number {
  if (level >= 4) return 85;
  if (level === 3) return 60;
  if (level === 2) return 30;
  return 1;
}

function getPriorityRank(node: PlannerNodeInput): number {
  // Ưu tiên cao nhất: Rỉ sét -> Đỏ (Lv1) -> Cam (Lv2) -> Xám (Lv0) -> Xanh (Lv3)
  if (node.isDecayed) return 0;
  if (node.level === 1) return 1;
  if (node.level === 2) return 2;
  if (node.level === 0) return 3;
  return 4;
}

export function computeReverseStudyPlan(
  nodes: PlannerNodeInput[],
  examDate: Date | null,
  targetLevel: number,
  skippedDays: number
): {
  daysRemaining: number;
  pendingCount: number;
  schedule: DailyQuestDay[];
} {
  const targetScore = getTargetScoreForLevel(targetLevel);

  const now = new Date();
  const rawDays = examDate
    ? Math.max(
        1,
        Math.ceil((examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      )
    : 7;

  // Nếu người dùng đã báo nghỉ, số ngày học thực tế giảm đi (tối thiểu 1 ngày nước rút)
  const effectiveDays = Math.max(1, rawDays - skippedDays);

  const pendingNodes = nodes
    .filter((n) => n.masteryScore < targetScore || n.isDecayed)
    .sort((a, b) => {
      const rankDiff = getPriorityRank(a) - getPriorityRank(b);
      if (rankDiff !== 0) return rankDiff;
      return a.masteryScore - b.masteryScore;
    });

  if (pendingNodes.length === 0) {
    return {
      daysRemaining: rawDays,
      pendingCount: 0,
      schedule: [],
    };
  }

  const displayDays = Math.min(effectiveDays, Math.max(1, pendingNodes.length));
  const schedule: DailyQuestDay[] = [];

  for (let d = 0; d < displayDays; d++) {
    const date = new Date(
      now.getTime() + (d + skippedDays) * 24 * 60 * 60 * 1000
    );
    schedule.push({
      dayNumber: d + 1,
      dateLabel:
        d === 0 && skippedDays === 0
          ? "Hôm nay"
          : date.toLocaleDateString("vi-VN", {
              weekday: "short",
              day: "2-digit",
              month: "2-digit",
            }),
      isToday: d === 0,
      tasks: [],
    });
  }

  pendingNodes.forEach((node, idx) => {
    const dayIdx = idx % displayDays;
    let priorityLabel = "Củng cố";
    let recommendedAction = "Luyện tập 5 câu & Feynman Mode";

    if (node.isDecayed) {
      priorityLabel = "Rỉ sét · Ôn gấp";
      recommendedAction = "Ôn lại để khôi phục Level 4";
    } else if (node.level === 1) {
      priorityLabel = "Lỗ hổng Đỏ";
      recommendedAction = "Học lại lý thuyết + Trắc nghiệm cơ bản";
    } else if (node.level === 2) {
      priorityLabel = "Đang rèn (Cam)";
      recommendedAction = "Luyện câu khó (+15đ) để lên Xanh";
    } else if (node.level === 0) {
      priorityLabel = "Chưa học";
      recommendedAction = "Đọc tóm tắt + Làm bài test khởi động";
    }

    schedule[dayIdx].tasks.push({
      nodeId: node.id,
      orderIndex: node.orderIndex,
      title: node.title,
      masteryScore: node.masteryScore,
      level: node.level,
      isDecayed: node.isDecayed,
      priorityLabel,
      recommendedAction,
    });
  });

  return {
    daysRemaining: rawDays,
    pendingCount: pendingNodes.length,
    schedule,
  };
}
