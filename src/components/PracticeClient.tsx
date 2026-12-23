"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GitBranch,
  Loader2,
  MessageSquareQuote,
  Repeat,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { getLevelInfo } from "@/lib/mastery";

export interface PracticeNodeDTO {
  id: string;
  courseId: string;
  orderIndex: number;
  title: string;
  summary: string | null;
  keyTerms: string | null;
  masteryScore: number;
  level: number;
}

export interface PracticeCourseDTO {
  id: string;
  title: string;
  code: string | null;
  nodes: PracticeNodeDTO[];
}

export interface ReviewCardDTO {
  id: string;
  courseId: string;
  nodeId: string;
  nodeTitle: string;
  courseTitle: string;
  type: string;
  difficulty: string;
  question: string;
  options: string[];
  correctAnswer: string;
  intervalMinutes: number;
  repetitions: number;
  nextReviewAt: string;
}

type PracticeTab = "diagnostic" | "practice" | "feynman" | "sm2";

interface DiagQuestion {
  id: string;
  nodeId: string;
  nodeTitle: string;
  cognitiveLevel: string;
  difficulty: "easy" | "hard";
  question: string;
  options: string[];
  correctAnswer: string;
}

interface PracQuestion {
  id: string;
  type: "mcq" | "fill_blank";
  difficulty: "easy" | "hard";
  question: string;
  options: string[];
  correctAnswer: string;
}

interface AnswerFeedback {
  isCorrect: boolean;
  correctAnswer: string;
  delta: number;
  newScore: number;
  newLevel: number;
  sm2Label: string | null;
  tutor: { explanation: string; sourceQuote: string } | null;
}

export function PracticeClient({
  courses,
  initialReviewCards,
  initialCourseId,
  initialNodeId,
  initialTab,
}: {
  courses: PracticeCourseDTO[];
  initialReviewCards: ReviewCardDTO[];
  initialCourseId?: string;
  initialNodeId?: string;
  initialTab?: string;
}) {
  const router = useRouter();
  const [courseList, setCourseList] = useState<PracticeCourseDTO[]>(courses);
  const [reviewCards, setReviewCards] =
    useState<ReviewCardDTO[]>(initialReviewCards);

  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourseId && courses.some((c) => c.id === initialCourseId)
      ? initialCourseId
      : courses[0]?.id ?? ""
  );

  const activeCourse = useMemo(
    () =>
      courseList.find((c) => c.id === selectedCourseId) ?? courseList[0],
    [courseList, selectedCourseId]
  );

  const [selectedNodeId, setSelectedNodeId] = useState(
    initialNodeId && activeCourse?.nodes.some((n) => n.id === initialNodeId)
      ? initialNodeId
      : activeCourse?.nodes[0]?.id ?? ""
  );

  const activeNode = useMemo(
    () =>
      activeCourse?.nodes.find((n) => n.id === selectedNodeId) ??
      activeCourse?.nodes[0],
    [activeCourse, selectedNodeId]
  );

  const [activeTab, setActiveTab] = useState<PracticeTab>(
    initialTab === "feynman" ||
      initialTab === "diagnostic" ||
      initialTab === "sm2" ||
      initialTab === "practice"
      ? initialTab
      : "practice"
  );

  // Diagnostic state
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagQuestions, setDiagQuestions] = useState<DiagQuestion[]>([]);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, string>>({});
  const [diagResultNodes, setDiagResultNodes] = useState<PracticeNodeDTO[] | null>(
    null
  );

  // Practice state
  const [pracMode, setPracMode] = useState<"mixed" | "mcq" | "fill_blank">(
    "mixed"
  );
  const [pracLoading, setPracLoading] = useState(false);
  const [pracQuestions, setPracQuestions] = useState<PracQuestion[]>([]);
  const [pracIndex, setPracIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [answering, setAnswering] = useState(false);
  const [answerFeedback, setAnswerFeedback] = useState<AnswerFeedback | null>(
    null
  );

  // Feynman state
  const [feynmanConcept, setFeynmanConcept] = useState("");
  const [feynmanText, setFeynmanText] = useState("");
  const [feynmanLoading, setFeynmanLoading] = useState(false);
  const [feynmanResult, setFeynmanResult] = useState<{
    evaluation: {
      score: number;
      feedback: string;
      strengths: string[];
      missingPoints: string[];
    };
    delta: number;
    newScore: number;
    newLevel: number;
  } | null>(null);

  // SM-2 state
  const [sm2Answer, setSm2Answer] = useState("");
  const [sm2Submitting, setSm2Submitting] = useState(false);
  const [sm2Feedback, setSm2Feedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    nextIntervalLabel: string;
    delta: number;
    newScore: number;
    tutor: { explanation: string; sourceQuote: string } | null;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nodeTerms = useMemo(() => {
    if (!activeNode?.keyTerms) return [];
    try {
      return JSON.parse(activeNode.keyTerms) as Array<{
        term: string;
        definition: string;
      }>;
    } catch {
      return [];
    }
  }, [activeNode]);

  function updateLocalNodeScore(nodeId: string, newScore: number, newLevel: number) {
    setCourseList((prev) =>
      prev.map((c) => ({
        ...c,
        nodes: c.nodes.map((n) =>
          n.id === nodeId
            ? { ...n, masteryScore: newScore, level: newLevel }
            : n
        ),
      }))
    );
  }

  // --- Diagnostic Handlers ---
  async function handleStartDiagnostic() {
    if (!activeCourse) return;
    setErrorMsg(null);
    setDiagResultNodes(null);
    setDiagAnswers({});
    setDiagLoading(true);
    try {
      const res = await fetch("/api/practice/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", courseId: activeCourse.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tạo bài test.");
      setDiagQuestions(data.questions || []);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi tạo bài test.");
    } finally {
      setDiagLoading(false);
    }
  }

  async function handleSubmitDiagnostic() {
    if (!activeCourse) return;
    setDiagLoading(true);
    setErrorMsg(null);
    try {
      const results = diagQuestions.map((q) => ({
        nodeId: q.nodeId,
        difficulty: q.difficulty,
        isCorrect: (diagAnswers[q.id] || "").trim() === q.correctAnswer.trim(),
      }));
      const res = await fetch("/api/practice/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          courseId: activeCourse.id,
          results,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi nộp bài.");
      setDiagResultNodes(data.updatedNodes);
      setCourseList((prev) =>
        prev.map((c) =>
          c.id === activeCourse.id ? { ...c, nodes: data.updatedNodes } : c
        )
      );
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi nộp bài.");
    } finally {
      setDiagLoading(false);
    }
  }

  // --- Practice Handlers ---
  async function handleGeneratePractice() {
    if (!activeNode) return;
    setErrorMsg(null);
    setAnswerFeedback(null);
    setUserAnswer("");
    setPracIndex(0);
    setPracLoading(true);
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId: activeNode.id, mode: pracMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể sinh câu hỏi.");
      setPracQuestions(data.questions || []);
      setQuestionStartTime(Date.now());
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi sinh câu hỏi.");
    } finally {
      setPracLoading(false);
    }
  }

  async function handleSubmitPracticeAnswer() {
    const q = pracQuestions[pracIndex];
    if (!q || !activeNode || !userAnswer.trim()) return;
    setAnswering(true);
    setErrorMsg(null);
    const elapsedSec = (Date.now() - questionStartTime) / 1000;
    const isSlow = elapsedSec > 25;

    try {
      const res = await fetch("/api/practice/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: activeNode.id,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          userAnswer,
          type: q.type,
          difficulty: q.difficulty,
          isSlow,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi chấm điểm.");
      setAnswerFeedback(data);
      updateLocalNodeScore(activeNode.id, data.newScore, data.newLevel);
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi chấm điểm.");
    } finally {
      setAnswering(false);
    }
  }

  // --- Feynman Handler ---
  async function handleSubmitFeynman(e: React.FormEvent) {
    e.preventDefault();
    if (!activeNode) return;
    const concept = feynmanConcept.trim() || activeNode.title;
    setFeynmanLoading(true);
    setErrorMsg(null);
    setFeynmanResult(null);
    try {
      const res = await fetch("/api/practice/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: activeNode.id,
          concept,
          userExplanation: feynmanText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi chấm điểm Feynman.");
      setFeynmanResult(data);
      updateLocalNodeScore(activeNode.id, data.newScore, data.newLevel);
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi chấm điểm Feynman.");
    } finally {
      setFeynmanLoading(false);
    }
  }

  // --- SM-2 Handler ---
  const dueCard = reviewCards[0] ?? null;

  async function handleSubmitSm2() {
    if (!dueCard || !sm2Answer.trim()) return;
    setSm2Submitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/practice/sm2-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: dueCard.id,
          userAnswer: sm2Answer,
          isSlow: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi cập nhật SM-2.");
      setSm2Feedback(data);
      updateLocalNodeScore(dueCard.nodeId, data.newScore, data.newLevel);
      router.refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Lỗi cập nhật SM-2.");
    } finally {
      setSm2Submitting(false);
    }
  }

  const currentPracQ = pracQuestions[pracIndex];
  const nodeLevelInfo = activeNode ? getLevelInfo(activeNode.level) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-medium mb-2">
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>Module 2 &amp; 3 · Luyện tập Thích ứng &amp; Gia sư AI</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Phòng Luyện Tập &amp; Thuật Toán Ghi Nhớ
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Test định vị, Trắc nghiệm/Điền khuyết, Feynman Mode, Gia sư trích dẫn tài liệu gốc và Lặp lại ngắt quãng SM-2.
          </p>
        </div>

        {activeCourse && (
          <Link
            href={`/skill-tree?course=${activeCourse.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-all self-start"
          >
            <GitBranch className="w-4 h-4 text-indigo-400" />
            <span>Xem Cây Kỹ Năng</span>
          </Link>
        )}
      </div>

      {/* Course & Node Selector */}
      {activeCourse && (
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Chọn Học phần
            </label>
            <select
              value={activeCourse.id}
              onChange={(e) => {
                const nextCourse = courseList.find((c) => c.id === e.target.value);
                setSelectedCourseId(e.target.value);
                setSelectedNodeId(nextCourse?.nodes[0]?.id ?? "");
                setPracQuestions([]);
                setDiagQuestions([]);
                setDiagResultNodes(null);
                setAnswerFeedback(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {courseList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `[${c.code}] ` : ""}
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-slate-400">
                Chọn Nút kiến thức
              </label>
              {activeNode && nodeLevelInfo && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${nodeLevelInfo.badgeClass}`}
                >
                  {activeNode.masteryScore}đ · {nodeLevelInfo.shortLabel}
                </span>
              )}
            </div>
            <select
              value={activeNode?.id ?? ""}
              onChange={(e) => {
                setSelectedNodeId(e.target.value);
                setPracQuestions([]);
                setAnswerFeedback(null);
                setFeynmanResult(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {activeCourse.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  Chương {n.orderIndex}: {n.title} ({n.masteryScore}đ)
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          {
            id: "practice" as const,
            label: "Trắc nghiệm & Điền khuyết",
            sub: "+5đ dễ · +15đ khó · -10đ sai",
            icon: Zap,
          },
          {
            id: "feynman" as const,
            label: "Feynman Mode",
            sub: "Tự giải thích · AI chấm 0–10",
            icon: Sparkles,
          },
          {
            id: "diagnostic" as const,
            label: "Test Định Vị Đầu Vào",
            sub: "10–12 câu xếp hạng toàn môn",
            icon: ClipboardCheck,
          },
          {
            id: "sm2" as const,
            label: `Ôn tập SM-2 (${reviewCards.length})`,
            sub: "Lặp lại ngắt quãng đến hạn",
            icon: Repeat,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setErrorMsg(null);
              }}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? "bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-500/10"
                  : "bg-[#0f1629] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  active
                    ? "bg-purple-500 text-white"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{tab.label}</div>
                <div className="text-[11px] opacity-75 truncate">{tab.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 flex items-start gap-2.5 text-sm text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: PRACTICE (MCQ & FILL BLANK) */}
      {activeTab === "practice" && activeNode && (
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Luyện tập: {activeNode.title}
              </h2>
              <p className="text-xs text-slate-400">
                Làm sai hoặc trả lời chậm (&gt;25s) sẽ tự động lưu vào hàng đợi SM-2 và gọi Gia sư AI giải thích.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={pracMode}
                onChange={(e) =>
                  setPracMode(e.target.value as "mixed" | "mcq" | "fill_blank")
                }
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="mixed">Kết hợp Trắc nghiệm &amp; Điền khuyết</option>
                <option value="mcq">Chỉ Trắc nghiệm</option>
                <option value="fill_blank">Chỉ Điền khuyết</option>
              </select>
              <button
                type="button"
                onClick={handleGeneratePractice}
                disabled={pracLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {pracLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4" />
                )}
                <span>
                  {pracQuestions.length > 0 ? "Tạo bộ 5 câu mới" : "Bắt đầu 5 câu"}
                </span>
              </button>
            </div>
          </div>

          {!currentPracQ && !pracLoading && (
            <div className="py-10 text-center text-slate-400 text-sm">
              Bấm <strong className="text-white">&ldquo;Bắt đầu 5 câu&rdquo;</strong> để Gemini AI tạo bộ câu hỏi thích ứng cho nút kiến thức này.
            </div>
          )}

          {currentPracQ && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-indigo-300">
                  Câu {pracIndex + 1} / {pracQuestions.length} ·{" "}
                  {currentPracQ.type === "fill_blank"
                    ? "Điền khuyết"
                    : "Trắc nghiệm"}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold ${
                    currentPracQ.difficulty === "hard"
                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  }`}
                >
                  {currentPracQ.difficulty === "hard"
                    ? "Câu khó (+15đ)"
                    : "Câu dễ (+5đ)"}
                </span>
              </div>

              <div className="text-base font-medium text-white leading-relaxed">
                {currentPracQ.question}
              </div>

              {currentPracQ.type === "mcq" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentPracQ.options.map((opt, i) => {
                    const selected = userAnswer === opt;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!!answerFeedback}
                        onClick={() => setUserAnswer(opt)}
                        className={`p-3.5 rounded-xl border text-left text-sm transition-all cursor-pointer ${
                          selected
                            ? "bg-indigo-600/25 border-indigo-400 text-white"
                            : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input
                  type="text"
                  disabled={!!answerFeedback}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Nhập từ / cụm từ cần điền vào chỗ trống..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-white"
                />
              )}

              {!answerFeedback ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!userAnswer.trim() || answering}
                    onClick={handleSubmitPracticeAnswer}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    {answering && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Kiểm tra đáp án</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  <div
                    className={`rounded-xl border p-4 flex items-center justify-between ${
                      answerFeedback.isCorrect
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {answerFeedback.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400" />
                      )}
                      <div>
                        <div className="font-semibold text-sm">
                          {answerFeedback.isCorrect
                            ? `Chính xác! (${answerFeedback.delta > 0 ? `+${answerFeedback.delta}` : answerFeedback.delta}đ Mastery)`
                            : `Chưa đúng! Đáp án chuẩn: ${answerFeedback.correctAnswer} (${answerFeedback.delta}đ)`}
                        </div>
                        {answerFeedback.sm2Label && (
                          <div className="text-xs opacity-85 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Đã lưu vào lịch ôn tập SM-2: nhắc lại sau{" "}
                            <strong>{answerFeedback.sm2Label}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div>Mastery mới</div>
                      <div className="font-bold text-white text-base">
                        {answerFeedback.newScore}đ (Lv{answerFeedback.newLevel})
                      </div>
                    </div>
                  </div>

                  {/* Contextual AI Tutor */}
                  {answerFeedback.tutor && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-4 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                        <MessageSquareQuote className="w-4 h-4" />
                        <span>Gia sư AI theo ngữ cảnh (Contextual AI Tutor)</span>
                      </div>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {answerFeedback.tutor.explanation}
                      </p>
                      {answerFeedback.tutor.sourceQuote && (
                        <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3 text-xs text-slate-300">
                          <span className="font-semibold text-cyan-300 block mb-1">
                            Trích dẫn từ tài liệu gốc:
                          </span>
                          &ldquo;{answerFeedback.tutor.sourceQuote}&rdquo;
                        </div>
                      )}
                    </div>
                  )}

                  {pracIndex < pracQuestions.length - 1 ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setPracIndex((i) => i + 1);
                          setUserAnswer("");
                          setAnswerFeedback(null);
                          setQuestionStartTime(Date.now());
                        }}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
                      >
                        Câu tiếp theo →
                      </button>
                    </div>
                  ) : (
                    <div className="text-center text-sm text-emerald-300 font-medium pt-2">
                      ✓ Bạn đã hoàn thành bộ 5 câu luyện tập! Bấm &ldquo;Tạo bộ 5 câu mới&rdquo; hoặc chuyển sang Feynman Mode.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FEYNMAN MODE */}
      {activeTab === "feynman" && activeNode && (
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Chế độ Gợi nhớ chủ động &amp; Feynman Mode
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Chọn một khái niệm và tự giải thích bằng ngôn ngữ đơn giản nhất. Gemini AI sẽ chấm điểm (0–10) và chỉ ra lỗ hổng bản chất.
            </p>
          </div>

          {nodeTerms.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-xs text-slate-400 py-1">Gợi ý khái niệm:</span>
              {nodeTerms.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFeynmanConcept(t.term)}
                  className="text-xs px-3 py-1 rounded-full bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 text-indigo-300 cursor-pointer"
                >
                  {t.term}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitFeynman} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Khái niệm bạn muốn giải thích
              </label>
              <input
                type="text"
                value={feynmanConcept}
                onChange={(e) => setFeynmanConcept(e.target.value)}
                placeholder={`VD: ${nodeTerms[0]?.term || activeNode.title}`}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-purple-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Giải thích bằng lời của bạn (như đang giảng lại cho người mới) *
              </label>
              <textarea
                rows={5}
                value={feynmanText}
                onChange={(e) => setFeynmanText(e.target.value)}
                placeholder="Hãy viết giải thích bản chất, cơ chế hoạt động và ví dụ minh họa..."
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-purple-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={feynmanLoading || feynmanText.trim().length < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {feynmanLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Chấm điểm Feynman</span>
              </button>
            </div>
          </form>

          {feynmanResult && (
            <div className="rounded-xl bg-slate-900/90 border border-purple-500/30 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Điểm độ chính xác</div>
                  <div className="text-3xl font-bold text-white">
                    {feynmanResult.evaluation.score}
                    <span className="text-sm text-slate-400"> / 10</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Cập nhật Mastery</div>
                  <div className="text-sm font-bold text-emerald-400">
                    {feynmanResult.delta > 0
                      ? `+${feynmanResult.delta}`
                      : feynmanResult.delta}
                    đ → {feynmanResult.newScore}đ (Lv{feynmanResult.newLevel})
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {feynmanResult.evaluation.feedback}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5">
                  <div className="text-xs font-semibold text-emerald-300 mb-2">
                    ✓ Ý bạn đã nắm vững
                  </div>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                    {feynmanResult.evaluation.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3.5">
                  <div className="text-xs font-semibold text-amber-300 mb-2">
                    ! Ý còn thiếu hoặc cần làm rõ
                  </div>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                    {feynmanResult.evaluation.missingPoints.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DIAGNOSTIC PLACEMENT TEST */}
      {activeTab === "diagnostic" && activeCourse && (
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Bài Test Định Vị Đầu Vào: {activeCourse.title}
              </h2>
              <p className="text-xs text-slate-400">
                10–12 câu trải đều Nhận biết → Thông hiểu → Vận dụng để tự động xếp hạng điểm xuất phát cho từng Nút kiến thức.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartDiagnostic}
              disabled={diagLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {diagLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ClipboardCheck className="w-4 h-4" />
              )}
              <span>Tạo bài Test Định vị</span>
            </button>
          </div>

          {diagQuestions.length > 0 && !diagResultNodes && (
            <div className="space-y-5">
              {diagQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-indigo-300 font-medium">
                      Câu {idx + 1}/{diagQuestions.length} · {q.nodeTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {q.cognitiveLevel}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-white">
                    {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setDiagAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                        className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                          diagAnswers[q.id] === opt
                            ? "bg-indigo-600/25 border-indigo-400 text-white"
                            : "bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={
                    diagLoading ||
                    Object.keys(diagAnswers).length < diagQuestions.length
                  }
                  onClick={handleSubmitDiagnostic}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  Nộp bài &amp; Xếp hạng Skill Tree
                </button>
              </div>
            </div>
          )}

          {diagResultNodes && (
            <div className="space-y-4">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-300">
                ✓ Đã hoàn thành định vị năng lực! Điểm xuất phát của các Nút kiến thức đã được cập nhật vào SQLite.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {diagResultNodes.map((n) => {
                  const info = getLevelInfo(n.level);
                  return (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-3.5 ${info.bgClass} ${info.borderClass}`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-300">Chương {n.orderIndex}</span>
                        <span className={`font-semibold ${info.textClass}`}>
                          {n.masteryScore}đ · {info.shortLabel}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white">
                        {n.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SM-2 SPACED REPETITION */}
      {activeTab === "sm2" && (
        <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Ôn tập Lặp lại Ngắt quãng (Thuật toán SM-2)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Chu kỳ tự động: 10 phút → 1 ngày → 3 ngày → 7 ngày → 14 ngày. Hiện có{" "}
              <strong className="text-white">{reviewCards.length}</strong> thẻ đến hạn ôn lại.
            </p>
          </div>

          {!dueCard ? (
            <div className="py-10 text-center text-slate-400 text-sm space-y-2">
              <BookOpen className="w-8 h-8 text-emerald-400 mx-auto" />
              <div>Tuyệt vời! Bạn không còn thẻ SM-2 nào đến hạn lúc này.</div>
              <div className="text-xs text-slate-500">
                Các câu làm sai hoặc trả lời chậm trong lúc luyện tập sẽ tự động xuất hiện tại đây khi đến lịch nhắc.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {dueCard.courseTitle} · {dueCard.nodeTitle}
                </span>
                <span>Lần lặp: {dueCard.repetitions}</span>
              </div>

              <div className="text-base font-medium text-white">
                {dueCard.question}
              </div>

              {dueCard.type === "mcq" && dueCard.options.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dueCard.options.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={!!sm2Feedback}
                      onClick={() => setSm2Answer(opt)}
                      className={`p-3.5 rounded-xl border text-left text-sm cursor-pointer ${
                        sm2Answer === opt
                          ? "bg-purple-600/25 border-purple-400 text-white"
                          : "bg-slate-900/70 border-slate-800 text-slate-300"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  disabled={!!sm2Feedback}
                  value={sm2Answer}
                  onChange={(e) => setSm2Answer(e.target.value)}
                  placeholder="Nhập câu trả lời..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                />
              )}

              {!sm2Feedback ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!sm2Answer.trim() || sm2Submitting}
                    onClick={handleSubmitSm2}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    Xác nhận ôn tập
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-4 text-sm ${
                      sm2Feedback.isCorrect
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    {sm2Feedback.isCorrect
                      ? `✓ Chính xác! Thẻ được dời lịch ôn tiếp theo sau ${sm2Feedback.nextIntervalLabel}.`
                      : `✗ Chưa đúng (Đáp án: ${sm2Feedback.correctAnswer}). Đặt lại lịch nhắc sau ${sm2Feedback.nextIntervalLabel}.`}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewCards((prev) => prev.slice(1));
                        setSm2Answer("");
                        setSm2Feedback(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Thẻ tiếp theo →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
