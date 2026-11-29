import Link from "next/link";
import { Clock, Crown, FileText, Play } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getLessons } from "@/lib/teacher-data";
import { LESSON_CATEGORY_OPTIONS, LESSON_LEVEL_OPTIONS, SONG_CATEGORY_OPTIONS } from "@/lib/validators";
import { cn } from "@/lib/utils";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { EmptyState, SectionHeader } from "@/components/teacher/ui";
import { DeleteLessonButton, UploadLessonLauncher } from "@/components/teacher/upload-lesson";
import { LESSON_CATEGORY_LABELS, LESSON_LEVEL_LABELS, SONG_CATEGORY_LABELS, shortDate } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

type Category = (typeof LESSON_CATEGORY_OPTIONS)[number];
type Level = (typeof LESSON_LEVEL_OPTIONS)[number];
type Song = (typeof SONG_CATEGORY_OPTIONS)[number];

const HERO: Record<Category, { title: string; text: string }> = {
  PIANO: { title: "Piano Learning", text: "Step by step. Play your favourite songs!" },
  GUITAR: { title: "Guitar Learning", text: "Chords, strumming and songs — one level at a time." },
  MUSIC_THEORY: { title: "Music Theory", text: "Understand music. Play better!" },
  QUIZ: { title: "Quiz Videos", text: "Test your knowledge with fun video quizzes." },
  EXTRA_KNOWLEDGE: { title: "Extra Knowledge", text: "Fun facts about composers, instruments and more." },
};

function pick<T extends string>(value: string | undefined, options: readonly T[]): T | undefined {
  return options.find((o) => o === value);
}

function duration(seconds: number | null) {
  if (!seconds) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min` : `${s}s`;
}

export default async function TeacherLearnPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; level?: string; song?: string; upload?: string }>;
}) {
  const [sp] = await Promise.all([searchParams, requireAdmin()]);
  const all = await getLessons();
  const category = pick(sp.category, LESSON_CATEGORY_OPTIONS) ?? "PIANO";
  const level = pick(sp.level, LESSON_LEVEL_OPTIONS);
  const song = pick(sp.song, SONG_CATEGORY_OPTIONS);
  const inCategory = all.filter((l) => l.category === category);
  const shown = inCategory.filter((l) => (!level || l.level === level) && (!song || l.songCategory === song));
  const hero = HERO[category];

  const href = (next: { category?: Category; level?: Level; song?: Song }) => {
    const p = new URLSearchParams();
    p.set("category", next.category ?? category);
    if (next.level) p.set("level", next.level);
    if (next.song) p.set("song", next.song);
    return `/admin/learn?${p.toString()}`;
  };

  return (
    <div className="space-y-5">
      <PageTitle
        title="Learn"
        subtitle={`${all.length} lesson${all.length === 1 ? "" : "s"} in the library`}
        right={
          <UploadLessonLauncher
            key={sp.upload ?? ""}
            initialOpen={sp.upload === "1"}
            defaultCategory={category}
            defaultLevel={level ?? "BEGINNER"}
          />
        }
      />

      <nav aria-label="Lesson categories" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {LESSON_CATEGORY_OPTIONS.map((c) => (
          <Link
            key={c}
            href={href({ category: c })}
            scroll={false}
            aria-current={c === category ? "page" : undefined}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-black transition-colors",
              c === category
                ? "border-fuchsia-400 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
                : "border-white/10 bg-white/[0.05] text-violet-100/85 hover:bg-white/10",
            )}
          >
            {LESSON_CATEGORY_LABELS[c].emoji} {LESSON_CATEGORY_LABELS[c].name}
          </Link>
        ))}
      </nav>

      <section className="grad-teacher-hero relative overflow-hidden rounded-3xl p-5 shadow-xl shadow-fuchsia-950/40">
        <span aria-hidden className="pointer-events-none absolute -right-2 -top-3 text-[6rem] opacity-30">
          {LESSON_CATEGORY_LABELS[category].emoji}
        </span>
        <h2 className="text-2xl font-black">{hero.title}</h2>
        <p className="text-sm text-fuchsia-100/90">{hero.text}</p>
        <p className="mt-2 text-xs font-bold text-fuchsia-100/80">
          {inCategory.length} lesson{inCategory.length === 1 ? "" : "s"} · {inCategory.filter((l) => l.access === "FREE").length} free
        </p>
      </section>

      <section>
        <SectionHeader title="Choose Your Level" right={level ? <Link href={href({ song })} className="text-xs font-bold text-fuchsia-300">Clear</Link> : undefined} />
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {LESSON_LEVEL_OPTIONS.map((l, i) => {
            const meta = LESSON_LEVEL_LABELS[l];
            const n = inCategory.filter((x) => x.level === l).length;
            return (
              <li key={l}>
                <Link
                  href={href({ level: l === level ? undefined : l, song })}
                  scroll={false}
                  aria-current={l === level ? "true" : undefined}
                  className={cn(
                    "t-tile flex h-full flex-col items-center gap-1 px-2 py-3 text-center transition-colors hover:bg-white/10",
                    l === level && "border-fuchsia-400 bg-fuchsia-500/15",
                    meta.premium && "bg-gradient-to-b from-amber-900/30 to-transparent",
                  )}
                >
                  <span aria-hidden className="flex items-end gap-0.5">
                    {[0, 1, 2].map((b) => (
                      <span
                        key={b}
                        className={cn(
                          "w-1.5 rounded-sm",
                          b === 0 ? "h-2" : b === 1 ? "h-3" : "h-4",
                          b <= Math.floor(i / 2) ? (meta.premium ? "bg-amber-400" : "bg-green-400") : "bg-white/20",
                        )}
                      />
                    ))}
                  </span>
                  <span className="text-xs font-black leading-tight">{meta.name}</span>
                  <span className="text-[10px] text-violet-200/70">({meta.range})</span>
                  <span className="text-[10px] font-bold text-violet-100/80">{n} lesson{n === 1 ? "" : "s"}</span>
                  <span className={cn("text-[10px] font-black", meta.premium ? "text-amber-300" : "text-green-300")}>
                    {meta.premium ? "👑 Premium" : "🔓 Free"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {(category === "PIANO" || category === "GUITAR") && (
        <section>
          <SectionHeader title="Song Categories" right={song ? <Link href={href({ level })} className="text-xs font-bold text-fuchsia-300">Clear</Link> : undefined} />
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SONG_CATEGORY_OPTIONS.map((s) => {
              const meta = SONG_CATEGORY_LABELS[s];
              const n = inCategory.filter((x) => x.songCategory === s).length;
              return (
                <li key={s}>
                  <Link
                    href={href({ song: s === song ? undefined : s, level })}
                    scroll={false}
                    aria-current={s === song ? "true" : undefined}
                    className={cn(
                      "flex flex-col items-center rounded-2xl bg-gradient-to-br px-3 py-3 text-center font-black shadow-md transition-transform hover:-translate-y-0.5",
                      meta.tone,
                      s === song && "ring-4 ring-white/70",
                    )}
                  >
                    <span aria-hidden className="text-2xl">{meta.emoji}</span>
                    <span className="text-sm">{meta.name}</span>
                    <span className="text-[11px] font-bold opacity-80">{n} Song{n === 1 ? "" : "s"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <SectionHeader
          icon="🎬"
          title={`${LESSON_CATEGORY_LABELS[category].name}${level ? ` – ${LESSON_LEVEL_LABELS[level].name}` : ""}${song ? ` · ${SONG_CATEGORY_LABELS[song].name}` : ""}`}
        />
        {shown.length === 0 ? (
          <EmptyState emoji="📚" title="No lessons here yet">
            Use <strong>Upload Learn Video</strong> to add the first one.
          </EmptyState>
        ) : (
          <ol className="t-card divide-y divide-white/5">
            {shown.map((l, i) => (
              <li key={l.id} data-testid="lesson-row" className="flex items-center gap-3 px-3 py-3">
                <span className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-black/40">
                  {l.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail hosts vary per provider
                    <img src={l.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span aria-hidden className="text-2xl">{LESSON_CATEGORY_LABELS[l.category]?.emoji ?? "🎵"}</span>
                  )}
                  <a
                    href={l.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Play ${l.title}`}
                    className="relative grid h-8 w-8 place-items-center rounded-full bg-black/50 ring-1 ring-white/50"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </a>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-black">
                    {i + 1}. {l.title}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-violet-200/70">
                    {duration(l.videoDurationSeconds) && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {duration(l.videoDurationSeconds)}
                      </span>
                    )}
                    <span>{LESSON_LEVEL_LABELS[l.level]?.name ?? l.level}</span>
                    {l.songCategory && <span>· {SONG_CATEGORY_LABELS[l.songCategory]?.name}</span>}
                    {l.notesUrl && (
                      <a href={l.notesUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-fuchsia-300">
                        <FileText className="h-3 w-3" /> Notes
                      </a>
                    )}
                    <span>· {shortDate(l.createdAt)}</span>
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black",
                    l.access === "FREE" ? "bg-green-500/20 text-green-300" : "bg-amber-500/20 text-amber-300",
                  )}
                >
                  {l.access === "FREE" ? "Free" : (
                    <span className="inline-flex items-center gap-0.5">
                      <Crown className="h-3 w-3" /> Premium
                    </span>
                  )}
                </span>
                <DeleteLessonButton id={l.id} title={l.title} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
