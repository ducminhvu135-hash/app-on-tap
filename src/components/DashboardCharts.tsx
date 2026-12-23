"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from "recharts";

const WEEKLY_PROGRESS = [
  { day: "T2", mastery: 41, minutes: 35 },
  { day: "T3", mastery: 46, minutes: 45 },
  { day: "T4", mastery: 49, minutes: 30 },
  { day: "T5", mastery: 54, minutes: 60 },
  { day: "T6", mastery: 58, minutes: 50 },
  { day: "T7", mastery: 63, minutes: 75 },
  { day: "CN", mastery: 67, minutes: 55 },
];

export interface LevelDistItem {
  name: string;
  count: number;
  color: string;
}

export function DashboardCharts({
  levelDistribution,
}: {
  levelDistribution: LevelDistItem[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Mastery Trend Chart */}
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Đà tăng trưởng Mastery (7 ngày)
            </h3>
            <p className="text-xs text-slate-400">
              Điểm thông thạo trung bình qua các buổi ôn tập
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            +26đ tuần này
          </span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={WEEKLY_PROGRESS}>
              <defs>
                <linearGradient id="masteryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="day"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
              />
              <Area
                type="monotone"
                dataKey="mastery"
                name="Mastery TB"
                stroke="#818cf8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#masteryGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Level Distribution Chart */}
      <div className="rounded-2xl bg-[#0f1629] border border-slate-800/90 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Phân bổ Nút kiến thức theo Level
            </h3>
            <p className="text-xs text-slate-400">
              Thống kê từ Level 0 (Chưa học) đến Level 4 (Master)
            </p>
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={levelDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
              />
              <Bar dataKey="count" name="Số nút" radius={[8, 8, 0, 0]}>
                {levelDistribution.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
