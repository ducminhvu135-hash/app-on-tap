"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarCheck2,
  CalendarOff,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  computeReverseStudyPlan,
  type DailyQuestDay,
} from "@/lib/planner";
import { getLevelInfo } from "@/lib/mastery";

export interface ExamCourseDTO {
  id: string;
  title: string;
  code: string | null;
  examDate: string | null;
  targetLevel: number;
  skippedDays: number;
  nodes: Array<{
    id: string;
    orderIndex: number;
    title: string;
    masteryScore: number;
    level: number;
    isDecayed: boolean;
  }>;
  examSessions: Array<{
    id: string;
    score: number;
    totalQuestions: number;
    correctCount: number;
    durationMin: number;
    tabSwitches: number;
    createdAt: string;
  }>;
}

interface ExamQuestion {
  id: string;
  nodeId: string;
  nodeTitle: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface GradedResult {
  score: number;
  correctCount: number;
  totalQuestions: number;
  tabSwitches: number;
  breakdown: Array<{
    nodeTitle: string;
    correct: number;
    total: number;
    accuracy: number;
  }>;
  gradedItems: Array<ExamQuestion & { userAnswer: string; isCorrect: boolean }>;
}

export function ExamPlannerClient({
  initialCourses,
}: {
  initialCourses: ExamCourseDTO[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<ExamCourseDTO[]>(initialCourses);
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourses[0]?.id ?? ""
  );
  const [activeTab, setActiveTab] = useState<"planner" | "exam">("planner");

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) ?? courses[0],
    [courses, selectedCourseId]
  );

  // Planner form state
  const [examDateInput, setExamDateInput] = useState(
    activeCourse?.examDate ? activeCourse.examDate.slice(0, 10) : ""
  );
  const [targetLevelInput, setTargetLevelInput] = useState(
    activeCourse?.targetLevel ?? 3
  );
  const [plannerSaving, setPlannerSaving] = useState(false);

  // Sync inputs when switching course
  useEffect(() => {
    if (activeCourse) {
      setExamDateInput(
        activeCourse.examDate ? activeCourse.examDate.slice(0, 10) : ""
      );
      setTargetLevelInput(activeCourse.targetLevel);
    }
  }, [activeCourse]);

  const plan = useMemo(() => {
    if (!activeCourse) return null;
    return computeReverseStudyPlan(
      activeCourse.nodes,
      activeCourse.examDate ? new Date(activeCourse.examDate) : null,
      activeCourse.targetLevel,
      activeCourse.skippedDays
    );
  }, [activeCourse]);

  // Exam Simulator state
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMin, setDurationMin] = useState(15);
  const [examLoading, setExamLoading] = useState(false);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [examActive, setExamActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [tabWarning, setTabWarning] = useState(false);
  const [examResult, setExamResult] = useState<GradedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Countdown timer
  useEffect(() => {
    if (!examActive) return;
    if (secondsLeft <= 0) {
      handleSubmitExam();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examActive, secondsLeft]);

  // Tab-switch detection during active exam
  useEffect(() => {
    if (!examActive) return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((c) => c + 1);
        setTabWarning(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [examActive]);

  async function handlePlannerAction(action: "update" | "skip-day" | "reset-skip") {
    if (!activeCourse) return;
    setPlannerSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/exam/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: activeCourse.id,
          action,
          examDate: examDateInput || null,
          targetLevel: targetLevelInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi cập nhật lộ trình.");
      setCourses((prev) =>
        prev.map((c) =>
          c.id === activeCourse.id
            ? {
                ...c,
                examDate: data.course.examDate,
                targetLevel: data.course.targetLevel,
                skippedDays: data.course.skippedDays,
              }
            : c
        )
      );
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi lộ trình.");
    } finally {
      setPlannerSaving(false);
    }
  }

  async function handleStartExam() {
    if (!activeCourse) return;
    setExamLoading(true);
    setErrorMsg(null);
    setExamResult(null);
    setExamAnswers({});
    setTabSwitches(0);
    setTabWarning(false);
    try {
      const res = await fetch("/api/exam/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: activeCourse.id,
          questionCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tạo đề thi.");
      setExamQuestions(data.questions || []);
      setSecondsLeft(durationMin * 60);
      setExamActive(true);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi tạo đề thi.");
    } finally {
      setExamLoading(false);
    }
  }

  async function handleSubmitExam() {
    if (!activeCourse || examQuestions.length === 0) return;
    setExamActive(false);
    setExamLoading(true);
    try {
      const items = examQuestions.map((q) => ({
        ...q,
        userAnswer: examAnswers[q.id] || "",
      }));
      const res = await fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: activeCourse.id,
          durationMin,
          tabSwitches,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi chấm điểm.");
      setExamResult(data);
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi nộp bài.");
    } finally {
      setExamLoading(false);
    }
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (!activeCourse) {
    return (
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800 p-8 text-center text-slate-400">
        Chưa có học phần nào.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-medium mb-2">
            <Timer className="w-3.5 h-3.5" />
            <span>Module 4 · Lộ trình Ngược &amp; Phòng thi Giả lập</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Kế hoạch Ôn thi &amp; Phòng thi Giả lập
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tự động chia Daily Quests ưu tiên Nút Đỏ/Cam, dời lịch thông minh khi nghỉ và thi thử có đếm ngược + chống chuyển tab.
          </p>
        </div>

        <select
          disabled={examActive}
          value={activeCourse.id}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setExamResult(null);
            setExamQuestions([]);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#0f1629] border border-slate-700 text-sm text-white focus:border-indigo-500 focus:outline-none"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code ? `[${c.code}] ` : ""}
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-3 max-w-xl">
        <button
          type="button"
          disabled={examActive}
          onClick={() => setActiveTab("planner")}
          className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "planner"
              ? "bg-orange-500/20 border-orange-500 text-white"
              : "bg-[#0f1629] border-slate-800 text-slate-400 hover:text-slate-200"
          }`}
        >
          <CalendarCheck2 className="w-4 h-4 text-orange-400" />
          <span>Lộ trình Ngược (Daily Quests)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("exam")}
          className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "exam"
              ? "bg-red-500/20 border-red-500 text-white"
              : "bg-[#0f1629] border-slate-800 text-slate-400 hover:text-slate-200"
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-red-400" />
          <span>Phòng thi Giả lập</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-sm text-red-300">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: REVERSE STUDY PLANNER */}
      {activeTab === "planner" && plan && (
        <div className="space-y-6">
          {/* Config Bar */}
          <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Ngày thi dự kiến
              </label>
              <input
                type="date"
                value={examDateInput}
                onChange={(e) => setExamDateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Mục tiêu điểm các Nút
              </label>
              <select
                value={targetLevelInput}
                onChange={(e) => setTargetLevelInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value={2}>Level 2+ (30+ điểm)</option>
                <option value={3}>Level 3+ (60+ điểm · Vững vàng)</option>
                <option value={4}>Level 4 (85+ điểm · Master)</option>
              </select>
            </div>

            <button
              type="button"
              disabled={plannerSaving}
              onClick={() => handlePlannerAction("update")}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              {plannerSaving ? "Đang lưu..." : "Cập nhật & Chia lại lịch"}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={plannerSaving}
                onClick={() => handlePlannerAction("skip-day")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold cursor-pointer"
              >
                <CalendarOff className="w-3.5 h-3.5" />
                <span>Nghỉ hôm nay</span>
              </button>
              {activeCourse.skippedDays > 0 && (
                <button
                  type="button"
                  onClick={() => handlePlannerAction("reset-skip")}
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  title="Đặt lại ngày nghỉ"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Summary Bar */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800">
              Còn <strong className="text-white">{plan.daysRemaining}</strong> ngày đến kỳ thi
            </span>
            <span className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800">
              Cần nâng cấp <strong className="text-orange-300">{plan.pendingCount}</strong> nút kiến thức
            </span>
            {activeCourse.skippedDays > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                Đã tự động dồn lịch do nghỉ {activeCourse.skippedDays} ngày
              </span>
            )}
          </div>

          {/* Schedule Grid */}
          {plan.schedule.length === 0 ? (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-6 text-center text-emerald-300 text-sm">
              ✓ Xuất sắc! Tất cả các Nút kiến thức của môn này đã đạt mục tiêu Level {activeCourse.targetLevel}+. Hãy thử sức ở Phòng thi Giả lập!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plan.schedule.map((day: DailyQuestDay) => (
                <div
                  key={day.dayNumber}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    day.isToday
                      ? "bg-indigo-500/10 border-indigo-500/40"
                      : "bg-[#0f1629] border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                      Ngày {day.dayNumber} · {day.dateLabel}
                    </span>
                    {day.isToday && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500 text-white">
                        Ưu tiên hôm nay
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {day.tasks.map((task) => {
                      const info = getLevelInfo(task.level);
                      return (
                        <Link
                          key={task.nodeId}
                          href={`/practice?course=${activeCourse.id}&node=${task.nodeId}&tab=practice`}
                          className="block rounded-xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 p-3 transition-all"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${info.badgeClass}`}
                            >
                              {task.priorityLabel}
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              {task.masteryScore}đ
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-white">
                            Chương {task.orderIndex}: {task.title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            → {task.recommendedAction}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXAM SIMULATOR */}
      {activeTab === "exam" && (
        <div className="space-y-6">
          {!examActive && !examResult && (
            <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Cấu hình Phòng thi Giả lập
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Đề thi tổng hợp phủ đều toàn bộ chương. Hệ thống sẽ đếm ngược và cảnh báo nếu bạn rời khỏi tab trình duyệt.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Số lượng câu hỏi
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value={10}>10 câu (Nhanh)</option>
                    <option value={15}>15 câu (Tiêu chuẩn)</option>
                    <option value={25}>25 câu (Nâng cao)</option>
                    <option value={40}>40 câu (Thi thật)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Thời gian làm bài
                  </label>
                  <select
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value={10}>10 phút</option>
                    <option value={15}>15 phút</option>
                    <option value={30}>30 phút</option>
                    <option value={45}>45 phút</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={examLoading}
                onClick={handleStartExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-red-600/20 cursor-pointer"
              >
                {examLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>Bắt đầu tính giờ &amp; Làm bài</span>
              </button>

              {activeCourse.examSessions.length > 0 && (
                <div className="pt-4 border-t border-slate-800">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Lịch sử thi gần đây
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeCourse.examSessions.slice(0, 3).map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-white">
                          <span>{s.score} / 10 điểm</span>
                          <span className="text-slate-400 font-normal">
                            {s.correctCount}/{s.totalQuestions} câu
                          </span>
                        </div>
                        <div className="text-slate-500 mt-1">
                          {new Date(s.createdAt).toLocaleString("vi-VN")} ·{" "}
                          {s.tabSwitches} lần chuyển tab
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ACTIVE EXAM */}
          {examActive && (
            <div className="space-y-5">
              {/* Sticky Timer & Anti-cheat Bar */}
              <div className="sticky top-20 z-20 rounded-2xl bg-[#0f1629]/95 backdrop-blur-md border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 font-mono font-bold text-lg flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{formatTime(secondsLeft)}</span>
                  </div>
                  <span className="text-xs text-slate-300">
                    Đã trả lời:{" "}
                    <strong>
                      {Object.keys(examAnswers).length}/{examQuestions.length}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {tabSwitches > 0 && (
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Cảnh báo: {tabSwitches} lần rời tab
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSubmitExam}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Nộp bài ngay
                  </button>
                </div>
              </div>

              {tabWarning && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/40 p-3.5 flex items-center justify-between text-xs text-red-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <span>
                      <strong>Cảnh báo gian lận:</strong> Hệ thống phát hiện bạn vừa chuyển sang tab hoặc cửa sổ khác ({tabSwitches} lần).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTabWarning(false)}
                    className="underline cursor-pointer"
                  >
                    Đã hiểu
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {examQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-[#0f1629] border border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-indigo-300">
                        Câu {idx + 1}
                      </span>
                      <span>{q.nodeTitle}</span>
                    </div>
                    <div className="text-sm font-medium text-white">
                      {q.question}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setExamAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            examAnswers[q.id] === opt
                              ? "bg-indigo-600/25 border-indigo-400 text-white"
                              : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXAM RESULT & SCORE BREAKDOWN */}
          {examResult && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#0f1629] border border-slate-800 p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-400">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Điểm tổng kết</div>
                    <div className="text-3xl font-bold text-white">
                      {examResult.score}
                      <span className="text-sm text-slate-400"> / 10</span>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Số câu đúng</div>
                  <div className="text-xl font-bold text-emerald-400">
                    {examResult.correctCount} / {examResult.totalQuestions}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Chuyển tab</div>
                  <div className="text-xl font-bold text-orange-300">
                    {examResult.tabSwitches} lần
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setExamResult(null);
                      setExamQuestions([]);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Thi đề mới
                  </button>
                </div>
              </div>

              {/* Phổ điểm theo Nút kiến thức */}
              <div className="rounded-2xl bg-[#0f1629] border border-slate-800 p-5">
                <h3 className="text-base font-semibold text-white mb-4">
                  Phân tích phổ điểm theo Nút kiến thức (% Chính xác)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={examResult.breakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis
                        dataKey="nodeTitle"
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        fontSize={12}
                        domain={[0, 100]}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="accuracy"
                        name="Độ chính xác (%)"
                        fill="#6366f1"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Detailed Answers */}
              <div className="space-y-3">
                {examResult.gradedItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 space-y-1.5 ${
                      item.isCorrect
                        ? "bg-emerald-500/5 border-emerald-500/25"
                        : "bg-red-500/5 border-red-500/25"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {item.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400" />
                      )}
                      <span className="text-white">
                        Câu {idx + 1}: {item.question}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 pl-6">
                      Bạn chọn:{" "}
                      <strong>{item.userAnswer || "(Bỏ trống)"}</strong> · Đáp án đúng:{" "}
                      <strong className="text-emerald-300">
                        {item.correctAnswer}
                      </strong>
                    </div>
                    <div className="text-xs text-slate-400 pl-6">
                      {item.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
