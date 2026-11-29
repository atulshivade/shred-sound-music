"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, GraduationCap, Home, Trophy, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Home", icon: Home, match: (p: string) => p === "/admin" },
  {
    href: "/admin/students",
    label: "Students",
    icon: Users,
    match: (p: string) => p.startsWith("/admin/students") || p.startsWith("/admin/levels"),
  },
  {
    href: "/admin/challenges",
    label: "Challenges",
    icon: Trophy,
    match: (p: string) => p.startsWith("/admin/challenges") || p.startsWith("/admin/evaluate"),
  },
  { href: "/admin/learn", label: "Learn", icon: GraduationCap, match: (p: string) => p.startsWith("/admin/learn") },
  { href: "/admin/insights", label: "Insights", icon: BarChart3, match: (p: string) => p.startsWith("/admin/insights") },
] as const;

export function TeacherNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Teacher"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-violet-400/10 bg-[#120d26]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition-colors",
                  active ? "text-fuchsia-300" : "text-violet-200/50 hover:text-violet-100",
                )}
              >
                {active && (
                  <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />
                )}
                <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_8px_rgb(217_70_239/0.7)]")} />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
