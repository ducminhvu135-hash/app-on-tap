"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  GraduationCap,
  Loader2,
  RotateCcw,
  Send,
  ShieldQuestion,
  Sparkles,
} from "lucide-react";

interface VivaTurn {
  role: "examiner" | "student";
  content: string;
  focus?: string;
  score?: number | null;
  critique?: string | null;
}

const SAMPLE_TITLE =
  "Ứng dụng Học sâu (YOLOv8) phát hiện sớm sâu bệnh trên lá lúa qua ảnh điện thoại";
const SAMPLE_ABSTRACT =
  "Đồ án xây dựng ứng dụng di động giúp nông dân chụp ảnh lá lúa để nhận diện 4 loại bệnh phổ biến (đạo ôn, bạc lá, khô vằn, đốm nâu). Nhóm thu thập 1.200 ảnh từ Internet và tự chụp tại 1 cánh đồng ở Đồng bằng sông Cửu Long, sau đó huấn luyện mô hình YOLOv8n với tỷ lệ chia train/test là 80/20 và đạt mAP@50 là 91.5%. Ứng dụng chạy inference qua API Flask đặt trên server cloud.";

export default function VivaPage() {
  const [projectTitle, setProjectTitle] = useState("");
  const [projectAbstract, setProjectAbstract] = useState("");
  const [sessionStarted, setSessionStarted] = useState(false);
  const [flaws, setFlaws] = useState<string[]>([]);
  const [turns, setTurns] = useState<VivaTurn[]>([]);
  const [studentAnswer, setStudentAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleStartViva(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/viva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectTitle,
          projectAbstract,
          history: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể bắt đầu phiên phản biện.");
      setFlaws(data.flawsDetected || []);
      setTurns([
        {
          role: "examiner",
          content: data.nextQuestion,
          focus: data.questionFocus,
        },
      ]);
      setSessionStarted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Lỗi khởi tạo phản biện."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSendAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!studentAnswer.trim()) return;
    const answerText = studentAnswer.trim();
    const nextHistory: VivaTurn[] = [
      ...turns,
      { role: "student", content: answerText },
    ];
    setTurns(nextHistory);
    setStudentAnswer("");
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/viva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectTitle,
          projectAbstract,
          history: turns,
          studentAnswer: answerText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi chấm điểm câu trả lời.");

      setTurns([
        ...nextHistory,
        {
          role: "examiner",
          content: data.nextQuestion,
          focus: data.questionFocus,
          score: data.previousScore,
          critique: data.previousCritique,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Lỗi phản hồi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-medium mb-2">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Module 5 · Project &amp; Viva Prep</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Phòng vấn Giả lập Bảo vệ Đồ án / Tiểu luận
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Gemini AI đóng vai Giảng viên phản biện khó tính, soi lỗ hổng đề tài, đặt câu hỏi xoáy và chấm điểm câu trả lời.
          </p>
        </div>

        {sessionStarted && (
          <button
            type="button"
            onClick={() => {
              setSessionStarted(false);
              setTurns([]);
              setFlaws([]);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer self-start"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Đổi đề tài mới</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-sm text-red-300">
          {errorMsg}
        </div>
      )}

      {!sessionStarted ? (
        <form
          onSubmit={handleStartViva}
          className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Nhập thông tin Đồ án / Tiểu luận của bạn
            </h2>
            <button
              type="button"
              onClick={() => {
                setProjectTitle(SAMPLE_TITLE);
                setProjectAbstract(SAMPLE_ABSTRACT);
              }}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Dùng đề tài mẫu để test nhanh
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Tên đề tài *
            </label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="VD: Hệ thống gợi ý khóa học cá nhân hóa sử dụng Graph Neural Networks..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Tóm tắt đề tài (Mục tiêu, Phương pháp, Dữ liệu, Kết quả) *
            </label>
            <textarea
              rows={6}
              value={projectAbstract}
              onChange={(e) => setProjectAbstract(e.target.value)}
              placeholder="Dán tóm tắt đồ án hoặc tiểu luận của bạn vào đây..."
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-cyan-600/20 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldQuestion className="w-4 h-4" />
              )}
              <span>Bắt đầu Hội đồng Phản biện</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Detected Flaws */}
          {flaws.length > 0 && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Lỗ hổng Giảng viên phản biện vừa soi ra trong đề tài:</span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-200 space-y-1">
                {flaws.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Q&A Timeline */}
          <div className="space-y-4">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-5 space-y-3 ${
                  turn.role === "examiner"
                    ? "bg-[#0f1629] border-cyan-500/30"
                    : "bg-indigo-500/10 border-indigo-500/30 ml-4 sm:ml-10"
                }`}
              >
                {turn.role === "examiner" ? (
                  <>
                    {turn.score !== null && turn.score !== undefined && (
                      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-amber-300">
                            Đánh giá câu trả lời vừa rồi:
                          </span>
                          <span className="text-sm font-bold text-white px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30">
                            {turn.score} / 10 điểm
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {turn.critique}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Giảng viên Phản biện
                      </span>
                      {turn.focus && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {turn.focus}
                        </span>
                      )}
                    </div>
                    <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
                      {turn.content}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-semibold text-indigo-300">
                      Sinh viên trả lời:
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed">
                      {turn.content}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Student Reply Box */}
          <form
            onSubmit={handleSendAnswer}
            className="rounded-2xl bg-[#0f1629] border border-slate-800 p-4 space-y-3"
          >
            <textarea
              rows={3}
              value={studentAnswer}
              onChange={(e) => setStudentAnswer(e.target.value)}
              placeholder="Nhập câu trả lời bảo vệ quan điểm của bạn trước hội đồng..."
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !studentAnswer.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Trả lời Hội đồng</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
