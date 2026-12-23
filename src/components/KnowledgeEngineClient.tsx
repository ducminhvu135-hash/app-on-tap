"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  FileUp,
  GitBranch,
  Globe,
  Loader2,
  Sparkles,
  Trash2,
  Video,
  AlertCircle,
} from "lucide-react";

interface KeyTerm {
  term: string;
  definition: string;
}

interface NodeDTO {
  id: string;
  orderIndex: number;
  title: string;
  summary: string | null;
  keyTerms: string | null;
  masteryScore: number;
  level: number;
}

export interface CourseListItemDTO {
  id: string;
  title: string;
  code: string | null;
  description: string | null;
  sourceType: string;
  sourceSummary: string | null;
  createdAt: string;
  nodes: NodeDTO[];
}

interface GroundingSource {
  title: string;
  uri: string;
}

type InputTab = "file" | "text" | "youtube" | "auto-research";

const SOURCE_LABELS: Record<string, string> = {
  pdf: "File PDF",
  text: "Văn bản / TXT",
  youtube: "YouTube",
  "auto-research": "Auto-Research",
  manual: "Mẫu",
};

export function KnowledgeEngineClient({
  initialCourses,
}: {
  initialCourses: CourseListItemDTO[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseListItemDTO[]>(initialCourses);
  const [activeTab, setActiveTab] = useState<InputTab>("auto-research");

  // Form states
  const [courseTitle, setCourseTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [targetLevel, setTargetLevel] = useState(3);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [topic, setTopic] = useState("");
  const [keywords, setKeywords] = useState("");

  // Request states
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    course: CourseListItemDTO;
    groundingSources: GroundingSource[];
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedResult(null);
    setIsLoading(true);

    try {
      let response: Response;

      if (activeTab === "file") {
        if (!selectedFile) {
          throw new Error("Vui lòng chọn một file PDF hoặc TXT trước khi phân tích.");
        }
        const formData = new FormData();
        formData.append("file", selectedFile);
        if (courseTitle) formData.append("courseTitle", courseTitle);
        if (examDate) formData.append("examDate", examDate);
        formData.append("targetLevel", String(targetLevel));

        response = await fetch("/api/knowledge/ingest", {
          method: "POST",
          body: formData,
        });
      } else {
        const payload =
          activeTab === "text"
            ? { mode: "text", content: rawText, courseTitle, examDate, targetLevel }
            : activeTab === "youtube"
            ? { mode: "youtube", url: youtubeUrl, courseTitle, examDate, targetLevel }
            : {
                mode: "auto-research",
                topic,
                keywords,
                courseTitle,
                examDate,
                targetLevel,
              };

        response = await fetch("/api/knowledge/ingest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Không thể xử lý tài liệu.");
      }

      const newCourse = data.course as CourseListItemDTO;
      setCreatedResult({
        course: newCourse,
        groundingSources: data.groundingSources || [],
      });
      setCourses((prev) => [newCourse, ...prev]);

      // Reset inputs
      setSelectedFile(null);
      setRawText("");
      setYoutubeUrl("");
      setTopic("");
      setKeywords("");
      setCourseTitle("");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteCourse(id: string) {
    try {
      const res = await fetch(`/api/courses/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCourses((prev) => prev.filter((c) => c.id !== id));
        if (createdResult?.course.id === id) {
          setCreatedResult(null);
        }
        router.refresh();
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-2">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Module 1 · AI Knowledge Engine (Gemini 3.5 Flash)</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">
          &ldquo;Tiêu hóa&rdquo; &amp; Săn tìm tài liệu tự động
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Nạp PDF, TXT, văn bản thô, link YouTube hoặc để AI tự tìm kiếm kiến thức chuẩn xác qua Google Search Grounding.
        </p>
      </div>

      {/* Ingestion Studio */}
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-6">
        {/* 4 Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              id: "auto-research" as const,
              label: "Auto-Research",
              sub: "Google Search Grounding",
              icon: Globe,
            },
            {
              id: "file" as const,
              label: "Tải PDF / TXT",
              sub: "Đọc trực tiếp tài liệu",
              icon: FileUp,
            },
            {
              id: "text" as const,
              label: "Dán văn bản",
              sub: "Slide, ghi chú thô",
              icon: FileText,
            },
            {
              id: "youtube" as const,
              label: "Link YouTube",
              sub: "Trích xuất Transcript",
              icon: Video,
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
                    ? "bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-500/10"
                    : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    active
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {tab.label}
                  </div>
                  <div className="text-[11px] opacity-75 truncate">
                    {tab.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Tab-specific input */}
          {activeTab === "auto-research" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Tên học phần hoặc chủ đề cần săn tài liệu *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="VD: Mạng máy tính (TCP/IP, OSI, Routing) hoặc Kinh tế vĩ mô"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Từ khóa trọng tâm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="VD: Subnetting, DNS, HTTP, BGP"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          )}

          {activeTab === "file" && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Chọn file giáo trình / đề cương (.pdf, .txt, .md — tối đa 18MB) *
              </label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-indigo-500/70 bg-slate-900/50 p-6 cursor-pointer transition-colors">
                <FileUp className="w-8 h-8 text-indigo-400 mb-2" />
                <span className="text-sm font-medium text-slate-200">
                  {selectedFile
                    ? `Đã chọn: ${selectedFile.name} (${(
                        selectedFile.size / 1024
                      ).toFixed(1)} KB)`
                    : "Bấm để chọn file PDF hoặc TXT từ máy tính"}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Gemini AI sẽ đọc trực tiếp nội dung và bóc tách thành các Nút kiến thức
                </span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          )}

          {activeTab === "text" && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Dán nội dung văn bản / ghi chú bài giảng *
              </label>
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Dán nội dung slide, tóm tắt chương hoặc ghi chú ôn tập tại đây..."
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
              />
            </div>
          )}

          {activeTab === "youtube" && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Đường dẫn video bài giảng YouTube *
              </label>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
              />
              <p className="text-[11px] text-slate-400 mt-1.5">
                Hệ thống sẽ tự động tải phụ đề (transcript) của video để AI tóm tắt và chia Nút kiến thức.
              </p>
            </div>
          )}

          {/* Optional Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Tên môn học tùy chỉnh (tùy chọn)
              </label>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Để trống để AI tự đặt tên"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Ngày thi dự kiến (tùy chọn)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Mục tiêu Mastery
              </label>
              <select
                value={targetLevel}
                onChange={(e) => setTargetLevel(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white"
              >
                <option value={2}>Level 2+ (Đang rèn luyện · 30+đ)</option>
                <option value={3}>Level 3+ (Vững vàng · 60+đ)</option>
                <option value={4}>Level 4 (Master · 85+đ)</option>
              </select>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 flex items-start gap-2.5 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {activeTab === "auto-research"
                      ? "Đang săn tài liệu & phân tích..."
                      : "Gemini đang bóc tách kiến thức..."}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Phân tích &amp; Tạo Nút kiến thức</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Newly Created Result Preview */}
      {createdResult && (
        <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-lg font-bold text-white">
                  Đã tạo thành công: {createdResult.course.title}
                </h2>
                <p className="text-xs text-emerald-300">
                  Đã lưu {createdResult.course.nodes.length} Nút kiến thức vào SQLite
                </p>
              </div>
            </div>
            <Link
              href={`/skill-tree?course=${createdResult.course.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all"
            >
              <GitBranch className="w-4 h-4" />
              <span>Mở trên Cây Kỹ Năng</span>
            </Link>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/70 rounded-xl p-4 border border-slate-800">
            {createdResult.course.sourceSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {createdResult.course.nodes.map((node) => {
              let terms: KeyTerm[] = [];
              try {
                terms = node.keyTerms ? JSON.parse(node.keyTerms) : [];
              } catch {
                terms = [];
              }
              return (
                <div
                  key={node.id}
                  className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2"
                >
                  <div className="text-xs font-mono text-indigo-400">
                    Nút #{node.orderIndex}
                  </div>
                  <div className="font-semibold text-white text-sm">
                    {node.title}
                  </div>
                  <p className="text-xs text-slate-400">{node.summary}</p>
                  {terms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {terms.map((t, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
                          title={t.definition}
                        >
                          {t.term}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {createdResult.groundingSources.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80">
              <div className="text-xs font-semibold text-slate-400 mb-2">
                Nguồn Google Search Grounding:
              </div>
              <div className="flex flex-wrap gap-2">
                {createdResult.groundingSources.slice(0, 6).map((src, i) => (
                  <a
                    key={i}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 hover:border-cyan-500/50"
                  >
                    <span className="truncate max-w-[200px]">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved Courses Library */}
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            Thư viện Học phần đã lưu ({courses.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                      {course.code || "COURSE"}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800/80 text-slate-400">
                      {SOURCE_LABELS[course.sourceType] || course.sourceType}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourse(course.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Xóa học phần"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="font-semibold text-white">{course.title}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  {course.sourceSummary || course.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                <span className="text-slate-400">
                  {course.nodes.length} Nút kiến thức
                </span>
                <Link
                  href={`/skill-tree?course=${course.id}`}
                  className="font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  Xem Skill Tree
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
