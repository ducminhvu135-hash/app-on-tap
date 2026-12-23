"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  GitBranch,
  Lock,
  Sparkles,
  Zap,
} from "lucide-react";
import { getLevelInfo } from "@/lib/mastery";

export interface SkillNodeDTO {
  id: string;
  courseId: string;
  title: string;
  summary: string | null;
  keyTerms: string | null;
  orderIndex: number;
  masteryScore: number;
  level: number;
  lastReviewedAt: string | null;
  isDecayed: boolean;
}

export interface CourseWithNodesDTO {
  id: string;
  title: string;
  code: string | null;
  description: string | null;
  sourceType: string;
  sourceSummary: string | null;
  targetLevel: number;
  nodes: SkillNodeDTO[];
}

const LEVEL_LEGEND = [
  { level: 0, range: "0đ" },
  { level: 1, range: "1–29đ" },
  { level: 2, range: "30–59đ" },
  { level: 3, range: "60–84đ" },
  { level: 4, range: "85–100đ" },
];

export function SkillTreeView({
  courses,
  initialCourseId,
  initialNodeId,
}: {
  courses: CourseWithNodesDTO[];
  initialCourseId?: string;
  initialNodeId?: string;
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourseId && courses.some((c) => c.id === initialCourseId)
      ? initialCourseId
      : courses[0]?.id ?? ""
  );

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) ?? courses[0],
    [courses, selectedCourseId]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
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

  const parsedTerms = useMemo(() => {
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

  if (!activeCourse) {
    return (
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800 p-8 text-center text-slate-400">
        Chưa có học phần nào. Hãy thêm tài liệu ở Module 1.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Course Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium mb-2">
            <GitBranch className="w-3.5 h-3.5" />
            <span>Module 2 · Định vị Năng lực & Hệ thống Level</span>
          </div>
          <h1 className="text-2xl font-bold text-white">
            Cây Kỹ Năng (Skill Tree)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Mỗi nút kiến thức được chấm điểm Mastery Score (0–100đ) và tự động cảnh báo rỉ sét sau 7 ngày không ôn.
          </p>
        </div>

        {/* Course Selector */}
        <div className="flex flex-wrap gap-2">
          {courses.map((course) => {
            const isSelected = course.id === activeCourse.id;
            return (
              <button
                key={course.id}
                onClick={() => {
                  setSelectedCourseId(course.id);
                  setSelectedNodeId(course.nodes[0]?.id ?? "");
                }}
                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20"
                    : "bg-[#0f1629] border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <span className="font-mono text-xs opacity-80 mr-2">
                  {course.code}
                </span>
                {course.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5-Level Legend */}
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Thang đo 5 Level:
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          {LEVEL_LEGEND.map(({ level, range }) => {
            const info = getLevelInfo(level);
            return (
              <div
                key={level}
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${info.badgeClass}`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${info.progressClass}`}
                />
                <span>
                  Lv{level} {info.shortLabel} ({range})
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split View: Skill Tree Nodes + Detail Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Skill Tree Flow */}
        <div className="xl:col-span-2 rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {activeCourse.title}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeCourse.sourceSummary}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-400">Mục tiêu</div>
              <div className="text-sm font-semibold text-emerald-400">
                Tất cả đạt Lv{activeCourse.targetLevel}+
              </div>
            </div>
          </div>

          <div className="relative space-y-4">
            {activeCourse.nodes.map((node, index) => {
              const info = getLevelInfo(node.level);
              const isSelected = activeNode?.id === node.id;

              return (
                <div key={node.id} className="relative">
                  {/* Connector line */}
                  {index < activeCourse.nodes.length - 1 && (
                    <div
                      className="hidden sm:block absolute left-7 top-16 bottom-[-16px] w-0.5 bg-slate-800"
                      aria-hidden="true"
                    />
                  )}

                  <button
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer shadow-lg ${
                      info.bgClass
                    } ${info.borderClass} ${info.glowClass} ${
                      isSelected
                        ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-[#0f1629]"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${info.badgeClass}`}
                        >
                          {node.level === 0 ? (
                            <Lock className="w-4 h-4" />
                          ) : node.level === 4 ? (
                            <Sparkles className="w-4 h-4" />
                          ) : (
                            <span>C{node.orderIndex}</span>
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono text-slate-400">
                              Nút #{node.orderIndex}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${info.badgeClass}`}
                            >
                              {info.label}
                            </span>
                            {node.isDecayed && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                <AlertTriangle className="w-3 h-3" />
                                Rỉ sét (-5đ do &gt;7 ngày)
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-semibold text-white mt-1">
                            {node.title}
                          </h3>
                          <p className="text-xs text-slate-300/80 mt-1 line-clamp-2">
                            {node.summary}
                          </p>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0 min-w-[110px]">
                        <div className="text-xl font-bold text-white">
                          {node.masteryScore}
                          <span className="text-xs font-normal text-slate-400">
                            /100đ
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full sm:w-28 rounded-full bg-slate-900/80 overflow-hidden ml-auto">
                          <div
                            className={`h-full rounded-full transition-all ${info.progressClass}`}
                            style={{ width: `${node.masteryScore}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Node Detail Sidebar */}
        {activeNode && (
          <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5 sm:p-6 sticky top-24 space-y-5">
            {(() => {
              const info = getLevelInfo(activeNode.level);
              return (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${info.badgeClass}`}
                      >
                        {info.label}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {activeNode.lastReviewedAt
                          ? `Ôn gần nhất: ${new Date(
                              activeNode.lastReviewedAt
                            ).toLocaleDateString("vi-VN")}`
                          : "Chưa từng ôn"}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {activeNode.title}
                    </h3>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {activeNode.summary}
                    </p>
                  </div>

                  {/* Mastery Breakdown */}
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Điểm Mastery hiện tại</span>
                      <span className="font-bold text-white">
                        {activeNode.masteryScore} / 100
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${info.progressClass}`}
                        style={{ width: `${activeNode.masteryScore}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 pt-1">
                      Quy tắc: Câu dễ +5đ · Câu khó/tự luận +15đ · Trả lời sai -10đ.
                    </p>
                  </div>

                  {/* Key Terms */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                      Thuật ngữ & Khái niệm cốt lõi
                    </h4>
                    {parsedTerms.length > 0 ? (
                      <div className="space-y-2">
                        {parsedTerms.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-slate-900/70 border border-slate-800 p-3"
                          >
                            <div className="text-xs font-semibold text-indigo-300">
                              {item.term}
                            </div>
                            <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                              {item.definition}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Chưa có thuật ngữ được trích xuất.
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2 space-y-2.5">
                    <Link
                      href={`/practice?course=${activeCourse.id}&node=${activeNode.id}&tab=practice`}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Luyện tập ngay</span>
                    </Link>
                    <Link
                      href={`/practice?course=${activeCourse.id}&node=${activeNode.id}&tab=feynman`}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4 text-purple-400" />
                      <span>Chế độ Feynman Mode</span>
                    </Link>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
