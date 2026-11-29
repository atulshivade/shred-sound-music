"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { StudentAvatar } from "@/components/student/avatar";
import { ProgressBar, StatusPill } from "@/components/teacher/ui";
import { cn } from "@/lib/utils";
import type { StudentStatus } from "@/lib/journey";

export type StudentRow = {
  id: string;
  name: string;
  subtitle: string;
  level: number;
  progress: number;
  status: StudentStatus;
  pendingCount: number;
  houseEmoji: string | null;
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "attention", label: "Needs Attention" },
] as const;

type Filter = (typeof FILTERS)[number]["id"];

export function StudentList({ rows, initialFilter = "all" }: { rows: StudentRow[]; initialFilter?: Filter }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "active" && r.status !== "ACTIVE") return false;
      if (filter === "attention" && r.status !== "NEEDS_ATTENTION") return false;
      return !q || r.name.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q);
    });
  }, [rows, query, filter]);

  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Search students</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-200/60" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students…"
          className="t-field rounded-full pl-11"
        />
      </label>
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-black transition-colors",
              filter === f.id ? "bg-violet-600 text-white" : "bg-white/[0.06] text-violet-200/80 hover:bg-white/10",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="t-card px-5 py-8 text-center text-sm text-violet-200/70">No students match.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((r) => {
            const pct = Math.round(r.progress * 100);
            return (
              <li key={r.id}>
                <Link
                  href={`/admin/students/${r.id}`}
                  data-testid="student-row"
                  className="t-card flex items-center gap-3 p-3 transition-colors hover:border-fuchsia-400/50"
                >
                  <span className="relative">
                    <StudentAvatar id={r.id} name={r.name} size="lg" />
                    {r.houseEmoji && (
                      <span aria-hidden className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-[#1a1433] text-sm ring-2 ring-[#1a1433]">
                        {r.houseEmoji}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-black">{r.name}</span>
                      {r.pendingCount > 0 && (
                        <span className="shrink-0 rounded-full bg-fuchsia-500/25 px-2 py-0.5 text-[10px] font-black text-fuchsia-200">
                          {r.pendingCount} to review
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-violet-200/75">
                      {r.subtitle} · Level {r.level}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <ProgressBar value={r.progress} className="flex-1" label={`${r.name} level progress`} />
                      <span className="w-9 text-right text-xs font-bold text-violet-100">{pct}%</span>
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-2">
                    <StatusPill status={r.status} />
                    <ChevronRight className="h-4 w-4 text-violet-300/60" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
