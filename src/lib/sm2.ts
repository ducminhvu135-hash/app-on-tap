// Thuật toán SM-2 (Spaced Repetition) theo SPEC.md:
// 10 phút -> 1 ngày -> 3 ngày -> 7 ngày -> 14 ngày

const SM2_STEPS_MINUTES = [
  10,           // Step 0: 10 phút
  24 * 60,      // Step 1: 1 ngày (1440 phút)
  3 * 24 * 60,  // Step 2: 3 ngày (4320 phút)
  7 * 24 * 60,  // Step 3: 7 ngày (10080 phút)
  14 * 24 * 60, // Step 4: 14 ngày (20160 phút)
];

export interface Sm2Result {
  repetitions: number;
  intervalMinutes: number;
  easeFactor: number;
  nextReviewAt: Date;
  label: string;
}

export function formatIntervalLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} giờ`;
  return `${Math.round(minutes / (24 * 60))} ngày`;
}

export function computeNextSm2(
  currentRepetitions: number,
  currentEaseFactor: number,
  isCorrect: boolean,
  isSlowOrHard = false
): Sm2Result {
  // Quality score (0-5): incorrect = 2, correct but slow = 3, correct = 5
  const quality = !isCorrect ? 2 : isSlowOrHard ? 3 : 5;

  let nextEase =
    currentEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (nextEase < 1.3) nextEase = 1.3;

  let nextReps: number;
  let intervalMinutes: number;

  if (!isCorrect) {
    // Sai -> reset về 10 phút
    nextReps = 0;
    intervalMinutes = SM2_STEPS_MINUTES[0];
  } else if (isSlowOrHard) {
    // Đúng nhưng chậm -> giữ nguyên hoặc tiến chậm
    nextReps = Math.max(1, currentRepetitions);
    const idx = Math.min(nextReps, SM2_STEPS_MINUTES.length - 1);
    intervalMinutes = SM2_STEPS_MINUTES[idx];
  } else {
    nextReps = currentRepetitions + 1;
    if (nextReps < SM2_STEPS_MINUTES.length) {
      intervalMinutes = SM2_STEPS_MINUTES[nextReps];
    } else {
      const prevDays = 14;
      intervalMinutes = Math.round(prevDays * nextEase * 24 * 60);
    }
  }

  const nextReviewAt = new Date(Date.now() + intervalMinutes * 60 * 1000);

  return {
    repetitions: nextReps,
    intervalMinutes,
    easeFactor: Number(nextEase.toFixed(2)),
    nextReviewAt,
    label: formatIntervalLabel(intervalMinutes),
  };
}

export function calculateMasteryDelta(
  difficulty: string,
  isCorrect: boolean
): number {
  if (!isCorrect) return -10;
  return difficulty === "hard" ? 15 : 5;
}

export function clampMastery(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}
