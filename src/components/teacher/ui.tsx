import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StudentStatus } from "@/lib/journey";

/** Presentational building blocks for teacher screens (server-safe). */

export function StatTile({
  icon,
  value,
  label,
  className,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("t-tile flex flex-col items-center gap-0.5 px-2 py-3 text-center", className)}>
      <span aria-hidden className="text-2xl leading-none">{icon}</span>
      <span className="mt-1 text-2xl font-black leading-none">{value}</span>
      <span className="text-xs font-semibold text-violet-100/80">{label}</span>
    </div>
  );
}

export function ProgressBar({
  value,
  className,
  tone = "green",
  label,
}: {
  value: number;
  className?: string;
  tone?: "green" | "violet" | "gold";
  label?: string;
}) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-2 overflow-hidden rounded-full bg-white/10", className)}
    >
      <div
        className={cn(
          "h-full rounded-full",
          tone === "green" && "bg-gradient-to-r from-green-400 to-emerald-500",
          tone === "violet" && "bg-gradient-to-r from-violet-500 to-fuchsia-500",
          tone === "gold" && "bg-gradient-to-r from-amber-300 to-orange-500",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function SectionHeader({
  icon,
  title,
  href,
  linkLabel = "View All",
  right,
}: {
  icon?: React.ReactNode;
  title: string;
  href?: string;
  linkLabel?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {icon && <span aria-hidden className="text-lg">{icon}</span>}
      <h2 className="flex-1 text-lg font-black">{title}</h2>
      {right}
      {href && (
        <Link href={href} className="flex items-center gap-1 text-sm font-bold text-fuchsia-300 hover:text-fuchsia-200">
          {linkLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

const STATUS_STYLE: Record<StudentStatus, { label: string; cls: string }> = {
  ACTIVE: { label: "Active", cls: "bg-green-500/15 text-green-300 ring-green-500/40" },
  NEEDS_ATTENTION: { label: "⭐ Needs Attention", cls: "bg-amber-500/15 text-amber-300 ring-amber-500/40" },
  NEW: { label: "New", cls: "bg-sky-500/15 text-sky-300 ring-sky-500/40" },
};

export function StatusPill({ status }: { status: StudentStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black ring-1", s.cls)}>
      {status === "ACTIVE" && <span className="h-1.5 w-1.5 rounded-full bg-green-400" />}
      {s.label}
    </span>
  );
}

export function EmptyState({ emoji, title, children }: { emoji: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="t-card grid place-items-center px-6 py-10 text-center">
      <span aria-hidden className="text-4xl">{emoji}</span>
      <p className="mt-2 font-black">{title}</p>
      {children && <div className="mt-1 text-sm text-violet-200/70">{children}</div>}
    </div>
  );
}

/** Lightweight SVG line chart for 0–100% series (no chart library). */
export function PercentLineChart({ points }: { points: { label: string; value: number }[] }) {
  const w = 320;
  const h = 140;
  const padL = 34;
  const padB = 22;
  const padT = 12;
  const innerW = w - padL - 10;
  const innerH = h - padB - padT;
  const step = points.length > 1 ? innerW / (points.length - 1) : 0;
  const xy = points.map((p, i) => ({
    x: padL + (points.length > 1 ? i * step : innerW / 2),
    y: padT + innerH * (1 - Math.max(0, Math.min(100, p.value)) / 100),
    ...p,
  }));
  const line = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area =
    xy.length > 0
      ? `${line} L${xy[xy.length - 1].x.toFixed(1)},${padT + innerH} L${xy[0].x.toFixed(1)},${padT + innerH} Z`
      : "";
  const lastPoint = xy[xy.length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Monthly active students">
      <defs>
        <linearGradient id="t-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((t) => {
        const y = padT + innerH * (1 - t / 100);
        return (
          <g key={t}>
            <line x1={padL} x2={w - 10} y1={y} y2={y} stroke="rgb(167 139 250 / 0.15)" strokeDasharray="3 4" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="rgb(221 214 254 / 0.6)">
              {t}%
            </text>
          </g>
        );
      })}
      {area && <path d={area} fill="url(#t-area)" />}
      {line && <path d={line} fill="none" stroke="#c084fc" strokeWidth="2.5" strokeLinejoin="round" />}
      {xy.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="4" fill="#1a1433" stroke="#e9d5ff" strokeWidth="2" />
          <text x={p.x} y={h - 6} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgb(237 233 254 / 0.85)">
            {p.label}
          </text>
        </g>
      ))}
      {lastPoint && (
        <g>
          <rect x={lastPoint.x - 20} y={Math.max(0, lastPoint.y - 26)} width="40" height="18" rx="9" fill="#a21caf" />
          <text x={lastPoint.x} y={Math.max(0, lastPoint.y - 26) + 13} textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">
            {lastPoint.value}%
          </text>
        </g>
      )}
    </svg>
  );
}
