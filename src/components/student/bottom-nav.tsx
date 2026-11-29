"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, GraduationCap, Home, Trophy, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS: { href: string; Icon: LucideIcon; label: string; filled?: boolean }[] = [
  { href: "/feed", Icon: Home, label: "Home", filled: true },
  { href: "/shorts", Icon: Clapperboard, label: "Shorts" },
  { href: "/challenges", Icon: Trophy, label: "Challenges" },
  { href: "/learn", Icon: GraduationCap, label: "Learn" },
  { href: "/profile", Icon: User, label: "Profile" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#110d2b]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ href, Icon, label, filled }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 pb-1.5 pt-2.5 text-[11px] font-semibold transition-colors",
                  active ? "text-violet-400" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {active && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-violet-500" />}
                <Icon
                  aria-hidden
                  className={cn("h-[22px] w-[22px]", active && filled && "fill-violet-400")}
                />
                {label}
                <span className={cn("h-[3px] w-8 rounded-full", active ? "bg-violet-500" : "bg-transparent")} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
