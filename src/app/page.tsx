import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  GitBranch,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";
import { applyKnowledgeDecay } from "@/lib/decay";
import { computeReverseStudyPlan } from "@/lib/planner";
import { getLevelInfo } from "@/lib/mastery";
import { DashboardCharts, type LevelDistItem } from "@/components/DashboardCharts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureSeedData();
  await applyKnowledgeDecay();

  const courses = await prisma.course.findMany({
    include: {
      nodes: { orderBy: { orderIndex: "asc" } },
      examSessions: { orderBy: { createdAt: "desc" }, take: 3 },
    },
    orderBy: { createdAt: "asc" },
  });

  const allNodes = courses.flatMap((c) =>
    c.nodes.map((n) => ({ ...n, courseTitle: c.title, courseCode: c.code }))
  );

  const totalNodes = allNodes.length;
  const avgMastery =
    totalNodes > 0
      ? Math.round(
          allNodes.reduce((acc, n) => acc + n.masteryScore, 0) / totalNodes
        )
      : 0;

  const masteredOrSolid = allNodes.filter((n) => n.level >= 3).length;
  const decayedNodes = allNodes.filter((n) => n.isDecayed);

  // Readiness Score: kết hợp % nút đạt targetLevel và điểm thi giả lập gần nhất
  const readyNodesCount = courses.reduce(
    (sum, c) =>
      sum + c.nodes.filter((n) => n.level >= c.targetLevel).length,
    0
  );
  const nodeReadiness =
    totalNodes > 0 ? Math.round((readyNodesCount / totalNodes) * 100) : 0;

  const levelDistribution: LevelDistItem[] = [
    { name: "Lv0 · Xám", count: allNodes.filter((n) => n.level === 0).length, color: "#64748b" },
    { name: "Lv1 · Đỏ", count: allNodes.filter((n) => n.level === 1).length, color: "#ef4444" },
    { name: "Lv2 · Cam", count: allNodes.filter((n) => n.level === 2).length, color: "#f97316" },
    { name: "Lv3 · Xanh", count: allNodes.filter((n) => n.level === 3).length, color: "#10b981" },
    { name: "Lv4 · Vàng", count: allNodes.filter((n) => n.level === 4).length, color: "#f59e0b" },
  ];

  const nearestExamCourse = courses
    .filter((c) => c.examDate)
    .sort((a, b) => a.examDate!.getTime() - b.examDate!.getTime())[0];

  const daysUntilExam = nearestExamCourse?.examDate
    ? Math.max(
        0,
        Math.ceil(
          (nearestExamCourse.examDate.getTime() - Date.now()) /
            (1000 * 60 * 60 * 24)
        )
      )
    : null;

  // Daily Quests thực tế từ Reverse Study Planner của các học phần
  const todayQuests = courses.flatMap((c) => {
    const plan = computeReverseStudyPlan(
      c.nodes,
      c.examDate,
      c.targetLevel,
      c.skippedDays
    );
    const today = plan.schedule[0];
    if (!today) return [];
    return today.tasks.map((t) => ({
      ...t,
      courseId: c.id,
      courseCode: c.code || "COURSE",
    }));
  });

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Nền tảng Học tập &amp; Ôn tập Cá nhân hóa · SQLite Live</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Xin chào! Sẵn sàng chinh phục mục tiêu hôm nay?
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Mọi chỉ số Mastery, Độ sẵn sàng thi (Readiness) và Nhiệm vụ hàng ngày đều đồng bộ trực tiếp từ cơ sở dữ liệu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/skill-tree"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all"
          >
            <GitBranch className="w-4 h-4" />
            <span>Mở Cây Kỹ Năng</span>
          </Link>
          <Link
            href="/knowledge"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition-all"
          >
            <BookOpen className="w-4 h-4" />
            <span>Thêm tài liệu</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Mastery Trung bình
            </span>
            <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{avgMastery}</span>
            <span className="text-sm text-slate-400">/ 100 điểm</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
              style={{ width: `${avgMastery}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Readiness Score (Sẵn sàng thi)
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {nodeReadiness}%
            </span>
            <span className="text-sm text-slate-400">
              ({masteredOrSolid}/{totalNodes} nút Lv3+)
            </span>
          </div>
          <p className="mt-2 text-xs text-emerald-400/90">
            Tính theo mục tiêu từng môn học
          </p>
        </div>

        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Cảnh báo Rỉ sét / Nhiệm vụ
            </span>
            <div className="p-2 rounded-lg bg-red-500/15 text-red-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {todayQuests.length}
            </span>
            <span className="text-sm text-slate-400">
              ({decayedNodes.length} nút rỉ sét)
            </span>
          </div>
          <p className="mt-2 text-xs text-orange-300/90">
            Nhiệm vụ ưu tiên từ Lộ trình ngược
          </p>
        </div>

        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Kỳ thi gần nhất
            </span>
            <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {daysUntilExam !== null ? `${daysUntilExam} ngày` : "—"}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 truncate">
            {nearestExamCourse
              ? `${nearestExamCourse.code || "COURSE"} · ${nearestExamCourse.title}`
              : "Chưa đặt lịch thi"}
          </p>
        </div>
      </div>

      {/* Charts */}
      <DashboardCharts levelDistribution={levelDistribution} />

      {/* Bottom Grid: Courses & Urgent Quests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Courses */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-semibold text-white">
                Học phần đang theo dõi ({courses.length})
              </h2>
            </div>
            <Link
              href="/skill-tree"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
            >
              Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {courses.map((course) => {
              const avg =
                course.nodes.length > 0
                  ? Math.round(
                      course.nodes.reduce((s, n) => s + n.masteryScore, 0) /
                        course.nodes.length
                    )
                  : 0;
              const solidCount = course.nodes.filter((n) => n.level >= 3).length;
              const latestExam = course.examSessions[0];

              return (
                <Link
                  key={course.id}
                  href={`/skill-tree?course=${course.id}`}
                  className="group rounded-xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 p-4 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                        {course.code || "COURSE"}
                      </span>
                      <span className="text-xs text-slate-400">
                        {solidCount}/{course.nodes.length} nút đạt Lv3+
                      </span>
                    </div>
                    <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Tiến độ Mastery</span>
                      <span className="font-semibold text-white">{avg}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${avg}%` }}
                      />
                    </div>
                    {latestExam && (
                      <div className="text-[11px] text-emerald-400">
                        Thi thử gần nhất: {latestExam.score}/10 điểm
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Daily Quests / Urgent Nodes */}
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-orange-400" />
              <h2 className="text-base font-semibold text-white">
                Daily Quests hôm nay
              </h2>
            </div>
            <Link
              href="/exam"
              className="text-xs text-orange-400 hover:text-orange-300"
            >
              Lộ trình →
            </Link>
          </div>

          <div className="space-y-3">
            {todayQuests.length === 0 ? (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4">
                ✓ Bạn đã hoàn thành toàn bộ mục tiêu! Hãy thử sức ở Phòng thi giả lập.
              </div>
            ) : (
              todayQuests.slice(0, 4).map((task) => {
                const info = getLevelInfo(task.level);
                return (
                  <Link
                    key={task.nodeId}
                    href={`/practice?course=${task.courseId}&node=${task.nodeId}&tab=practice`}
                    className="block rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-600 p-3.5 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-medium text-slate-400 truncate">
                        {task.courseCode} · Chương {task.orderIndex}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${info.badgeClass}`}
                      >
                        {task.priorityLabel} · {task.masteryScore}đ
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-100">
                      {task.title}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
