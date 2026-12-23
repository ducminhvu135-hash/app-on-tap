import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { prisma } from "@/lib/prisma";
import { ensureSeedData } from "@/lib/seed";

export const metadata: Metadata = {
  title: "AdaptLearn AI — Nền tảng Học tập & Ôn tập Cá nhân hóa",
  description:
    "Web App tự học, ôn thi và đánh giá năng lực với AI Knowledge Engine, Skill Tree, SM-2 và Feynman Mode.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let streakDays = 7;
  let totalXp = 1420;

  try {
    await ensureSeedData();
    const stats = await prisma.userStats.findUnique({
      where: { id: "default" },
    });
    if (stats) {
      streakDays = stats.streakDays;
      totalXp = stats.totalXp;
    }
  } catch {
    // Allow static prerender (e.g. /_not-found) when DB is unreachable at build time
  }

  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell streakDays={streakDays} totalXp={totalXp}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
