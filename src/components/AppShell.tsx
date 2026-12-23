"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  GitBranch,
  BrainCircuit,
  Timer,
  GraduationCap,
  Flame,
  Sparkles,
  Menu,
  X,
  Trophy,
} from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
  streakDays?: number;
  totalXp?: number;
}

const NAV_ITEMS = [
  {
    href: "/",
    label: "Tổng quan",
    sub: "Dashboard",
    icon: LayoutDashboard,
    badge: null,
  },
  {
    href: "/knowledge",
    label: "AI Knowledge Engine",
    sub: "Module 1 · Nhập & Săn tài liệu",
    icon: BookOpen,
    badge: "Live",
  },
  {
    href: "/skill-tree",
    label: "Cây Kỹ Năng",
    sub: "Module 2 · Định vị & Level",
    icon: GitBranch,
    badge: "Live",
  },
  {
    href: "/practice",
    label: "Ghi nhớ & Gia sư AI",
    sub: "Module 3 · SM-2 & Feynman",
    icon: BrainCircuit,
    badge: "Live",
  },
  {
    href: "/exam",
    label: "Phòng thi & Lộ trình",
    sub: "Module 4 · Daily Quests",
    icon: Timer,
    badge: "Live",
  },
  {
    href: "/viva",
    label: "Bảo vệ Đồ án",
    sub: "Module 5 · Phản biện AI",
    icon: GraduationCap,
    badge: "Live",
  },
];

export function AppShell({ children, streakDays = 7, totalXp = 1420 }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#0d1322] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white">
                AdaptLearn AI
              </div>
              <div className="text-[11px] text-slate-400">
                Ôn tập Cá nhân hóa
              </div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Không gian học tập
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive
                    ? "bg-indigo-500/15 text-white border border-indigo-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                <div
                  className={`p-2 rounded-lg transition-colors ${
                    isActive
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-800/80 text-slate-400 group-hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                          item.badge === "Live"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {item.sub}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom status card */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-gradient-to-br from-slate-800/80 to-slate-900 border border-slate-700/60 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">
                Lộ trình hệ thống
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Hoàn thiện 4/4
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Toàn bộ 5 Module (Knowledge Engine, Skill Tree, SM-2 &amp; Feynman, Exam Simulator &amp; Viva Prep) đã sẵn sàng!
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-800/80 bg-[#090d16]/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>SQLite Local Database · Đang hoạt động</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-300 text-xs font-semibold">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>{streakDays} ngày liên tục</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>{totalXp.toLocaleString("vi-VN")} XP</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
