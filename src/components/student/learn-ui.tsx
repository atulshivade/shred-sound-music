import Link from "next/link";
import { ArrowLeft, Clock, Crown, Lock } from "lucide-react";
import { lessonThumbnail } from "@/lib/learn-format";
import type { LibraryLesson } from "@/lib/learn-library";
import { LESSON_CATEGORY_LABELS } from "@/components/teacher/format";
import { cn } from "@/lib/utils";

/** Presentational pieces shared by the Learn home, song lists and lesson player. */

export type Unit = (px: number) => string;

/** Lesson still, or an emoji tile when the video has none. */
export function LessonThumb({
  lesson,
  width,
  height,
  radius,
  src,
  children,
}: {
  lesson: Pick<LibraryLesson, "thumbnailUrl" | "videoUrl" | "category">;
  width: string;
  height: string;
  radius: string;
  /** Override the picture (e.g. a larger player still). */
  src?: string | null;
  children?: React.ReactNode;
}) {
  const image = src ?? lessonThumbnail(lesson);
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-violet-700/60 to-indigo-900/60"
      style={{ width, height, borderRadius: radius }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- thumbnail hosts vary per provider
        <img src={image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span aria-hidden style={{ fontSize: `calc(${height} * 0.5)` }}>{LESSON_CATEGORY_LABELS[lesson.category]?.emoji ?? "🎵"}</span>
      )}
      {children}
    </span>
  );
}

export function AccessBadge({
  access,
  u,
  height = 16,
  font = 8.5,
  className,
}: {
  access: "FREE" | "PAID";
  u: Unit;
  height?: number;
  font?: number;
  className?: string;
}) {
  const style = { height: u(height), fontSize: u(font), padding: `0 ${u(height * 0.5)}`, gap: u(3), borderRadius: u(height * 0.5) };
  return access === "FREE" ? (
    <span
      className={cn("inline-flex shrink-0 items-center whitespace-nowrap bg-emerald-600/45 font-extrabold text-emerald-100 ring-1 ring-emerald-400/25", className)}
      style={style}
    >
      <Lock aria-hidden fill="currentColor" style={{ width: u(font), height: u(font) }} /> Free
    </span>
  ) : (
    <span
      className={cn("inline-flex shrink-0 items-center whitespace-nowrap bg-amber-500/20 font-extrabold text-amber-200 ring-1 ring-amber-400/20", className)}
      style={style}
    >
      <Crown aria-hidden className="fill-amber-300 text-amber-300" style={{ width: u(font + 1.5), height: u(font + 1.5) }} /> Premium
    </span>
  );
}

export function Duration({ label, u, font = 9, className }: { label: string; u: Unit; font?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)} style={{ fontSize: u(font), gap: u(3) }}>
      <Clock aria-hidden style={{ width: u(font + 1), height: u(font + 1) }} /> {label}
    </span>
  );
}

/** Sticky top bar with a back arrow and a title (song list, lesson player). */
export function BackHeader({
  title,
  href,
  right,
  u,
  align = "left",
}: {
  title: React.ReactNode;
  href: string;
  right?: React.ReactNode;
  u: Unit;
  align?: "left" | "center";
}) {
  return (
    <header className="sticky top-0 z-30 bg-[#0b0b10]/90 backdrop-blur">
      <div
        className="mx-auto flex items-center"
        style={{ height: u(40), padding: `0 ${u(13)} 0 ${u(16)}` }}
      >
        <Link href={href} aria-label="Back" className="grid shrink-0 place-items-center text-white" style={{ width: u(15), height: u(24) }}>
          <ArrowLeft style={{ width: u(15), height: u(15) }} />
        </Link>
        <h1 className={cn("min-w-0 flex-1 truncate font-bold", align === "center" && "text-center")} style={{ fontSize: u(11.8), marginLeft: u(21) }}>
          {title}
        </h1>
        <span className="shrink-0">{right}</span>
      </div>
    </header>
  );
}
