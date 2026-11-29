"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/components/teacher/format";
import type { TeacherNotification } from "@/lib/teacher-data";

const SEEN_KEY = "ssm:teacher-notifications-seen";
const SEEN_EVENT = "ssm:teacher-notifications-seen-change";

const ICON: Record<TeacherNotification["kind"], string> = {
  APPROVAL: "🎬",
  ACHIEVEMENT: "⭐",
  REWARD: "🎁",
};

function subscribeSeen(onChange: () => void) {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSeen() {
  return window.localStorage.getItem(SEEN_KEY) ?? "";
}

/**
 * Approval requests stay unread until the teacher reviews them; achievement
 * and reward updates clear with "Mark all read".
 */
export function NotificationsPanel({ items }: { items: TeacherNotification[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const seen = useSyncExternalStore(subscribeSeen, readSeen, () => null);
  const unread =
    seen === null ? 0 : items.filter((n) => n.kind === "APPROVAL" || n.at > seen).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function markAllRead() {
    window.localStorage.setItem(SEEN_KEY, new Date().toISOString());
    window.dispatchEvent(new Event(SEEN_EVENT));
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread > 0 ? `Notifications (${unread} new)` : "Notifications"}
        aria-expanded={open}
        className="relative grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-violet-100 transition-colors hover:bg-white/15"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white ring-2 ring-[#0e0a1f]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="animate-pop-in absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-violet-400/25 bg-[#1c1538] shadow-2xl shadow-black/60"
        >
          <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-black">
              <Bell className="h-4 w-4" /> Notifications
            </p>
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs font-bold text-violet-300 hover:text-white"
            >
              Mark all read
            </button>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-violet-200/60">
              You&apos;re all caught up 🎶
            </p>
          ) : (
            <ul className="max-h-[26rem] overflow-y-auto p-2">
              {items.map((n) => {
                const fresh = n.kind === "APPROVAL" || (seen !== null && n.at > seen);
                return (
                  <li key={n.id}>
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-white/5",
                        fresh && n.kind === "APPROVAL" && "border border-fuchsia-500/50 bg-fuchsia-500/10",
                      )}
                    >
                      <span aria-hidden className="text-2xl">{ICON[n.kind]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-black text-white">{n.title}</span>
                        <span className="block text-xs text-violet-100/75">{n.text}</span>
                        <span className="block text-[11px] text-violet-200/50">{timeAgo(n.at)}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-violet-300/60" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
