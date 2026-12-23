export interface LevelInfo {
  level: number;
  label: string;
  shortLabel: string;
  colorName: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
  progressClass: string;
  glowClass: string;
}

export function getLevelFromScore(score: number): number {
  if (score <= 0) return 0;
  if (score <= 29) return 1;
  if (score <= 59) return 2;
  if (score <= 84) return 3;
  return 4;
}

export function getLevelInfo(level: number): LevelInfo {
  switch (level) {
    case 1:
      return {
        level: 1,
        label: "Level 1 · Mới làm quen",
        shortLabel: "Mới làm quen",
        colorName: "Đỏ",
        bgClass: "bg-red-500/10",
        borderClass: "border-red-500/40 hover:border-red-400",
        textClass: "text-red-400",
        badgeClass: "bg-red-500/20 text-red-300 border-red-500/30",
        progressClass: "bg-red-500",
        glowClass: "shadow-red-500/10",
      };
    case 2:
      return {
        level: 2,
        label: "Level 2 · Đang rèn luyện",
        shortLabel: "Đang rèn luyện",
        colorName: "Cam",
        bgClass: "bg-orange-500/10",
        borderClass: "border-orange-500/40 hover:border-orange-400",
        textClass: "text-orange-400",
        badgeClass: "bg-orange-500/20 text-orange-300 border-orange-500/30",
        progressClass: "bg-orange-500",
        glowClass: "shadow-orange-500/10",
      };
    case 3:
      return {
        level: 3,
        label: "Level 3 · Vững vàng",
        shortLabel: "Vững vàng",
        colorName: "Xanh lá",
        bgClass: "bg-emerald-500/10",
        borderClass: "border-emerald-500/40 hover:border-emerald-400",
        textClass: "text-emerald-400",
        badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
        progressClass: "bg-emerald-500",
        glowClass: "shadow-emerald-500/10",
      };
    case 4:
      return {
        level: 4,
        label: "Level 4 · Master",
        shortLabel: "Master",
        colorName: "Vàng kim",
        bgClass: "bg-amber-400/10",
        borderClass: "border-amber-400/50 hover:border-amber-300",
        textClass: "text-amber-300",
        badgeClass: "bg-amber-400/20 text-amber-200 border-amber-400/40",
        progressClass: "bg-amber-400",
        glowClass: "shadow-amber-400/15",
      };
    default:
      return {
        level: 0,
        label: "Level 0 · Chưa học",
        shortLabel: "Chưa học",
        colorName: "Xám",
        bgClass: "bg-slate-800/60",
        borderClass: "border-slate-700 hover:border-slate-500",
        textClass: "text-slate-400",
        badgeClass: "bg-slate-700/60 text-slate-300 border-slate-600",
        progressClass: "bg-slate-500",
        glowClass: "shadow-none",
      };
  }
}
