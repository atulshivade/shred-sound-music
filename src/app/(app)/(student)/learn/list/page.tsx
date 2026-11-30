import Link from "next/link";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { LESSON_CATEGORY_OPTIONS, LESSON_LEVEL_OPTIONS, SONG_CATEGORY_OPTIONS } from "@/lib/validators";
import { difficulty, getLibrary, levelTitle, minutesLabel, pageWindow, pickOne } from "@/lib/learn-library";
import { unit } from "@/lib/learn-units";
import { LESSON_CATEGORY_LABELS, LESSON_LEVEL_LABELS, SONG_CATEGORY_LABELS } from "@/components/teacher/format";
import { AccessBadge, BackHeader, Duration, LessonThumb, type Unit } from "@/components/student/learn-ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 5;
/** Sizes are measured on a 294px-wide reference panel. */
const LIST_W = 294;

const FILTER_NAMES: Record<string, string> = { KIDS: "Kids", BOLLYWOOD: "Bollywood", ENGLISH: "English", REGIONAL: "Regional" };

/** Song list for a category / level / song-category (`/learn/list`). */
export default async function LearnListPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; level?: string; song?: string; page?: string }>;
}) {
  const [sp] = await Promise.all([searchParams, requireUser()]);
  const category = pickOne(sp.category, LESSON_CATEGORY_OPTIONS) ?? "PIANO";
  const level = pickOne(sp.level, LESSON_LEVEL_OPTIONS);
  const song = pickOne(sp.song, SONG_CATEGORY_OPTIONS);
  const hasSongs = category === "PIANO" || category === "GUITAR";

  const library = await getLibrary();
  const matches = library.filter(
    (l) => l.category === category && (!level || l.level === level) && (!song || l.songCategory === song),
  );
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1));
  const start = (page - 1) * PAGE_SIZE;
  const shown = matches.slice(start, start + PAGE_SIZE);

  const href = (next: { song?: string; page?: number }) => {
    const p = new URLSearchParams({ category });
    if (level) p.set("level", level);
    if (next.song) p.set("song", next.song);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    return `/learn/list?${p.toString()}`;
  };

  const u = unit(LIST_W);
  const catName = LESSON_CATEGORY_LABELS[category].name;
  const title = level ? `${catName} - ${levelTitle(LESSON_LEVEL_LABELS[level].name)}` : `${catName} Songs`;
  const blurb = !level
    ? "Pick a lesson and start playing!"
    : level === "BEGINNER" || level === "BEGINNER_2"
      ? "Learn the basics and play beautiful melodies!"
      : level.startsWith("INTERMEDIATE")
        ? "Level up your playing with new songs and techniques!"
        : "Master advanced pieces like a pro!";

  return (
    <div style={{ containerType: "inline-size" }} className="pb-4">
      <BackHeader title={title} href={`/learn?category=${category}`} u={u} />
      <div style={{ padding: `${u(1)} ${u(10)} 0` }}>
        <section
          className="relative flex items-center overflow-hidden bg-gradient-to-r from-[#3b1a8f] via-[#5a22c9] to-[#7b2ff0]"
          style={{ height: u(54), borderRadius: u(10), padding: `0 ${u(12)} 0 ${u(11)}`, gap: u(9) }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- cut-out artwork */}
          <img src="/learn/star.png" alt="" style={{ width: u(28), height: u(28), WebkitMaskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)", maskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)" }} />
          <p className="min-w-0 font-bold" style={{ fontSize: u(11.2), lineHeight: u(14), maxWidth: u(150) }}>{blurb}</p>
          {category === "PIANO" ? (
            // eslint-disable-next-line @next/next/no-img-element -- cut-out artwork
            <img src="/learn/piano-art-small.png" alt="" className="absolute bottom-0 right-0" style={{ height: u(50), width: "auto", WebkitMaskImage: "linear-gradient(to left, #000 80%, transparent 100%)", maskImage: "linear-gradient(to left, #000 80%, transparent 100%)" }} />
          ) : (
            <span aria-hidden className="absolute right-3" style={{ fontSize: u(36) }}>{LESSON_CATEGORY_LABELS[category].emoji}</span>
          )}
        </section>

        {hasSongs && (
          <nav aria-label="Song categories" className="no-scrollbar flex overflow-x-auto" style={{ marginTop: u(13), gap: u(3.5) }}>
            {[undefined, ...SONG_CATEGORY_OPTIONS].map((s) => {
              const active = s === song;
              return (
                <Link
                  key={s ?? "all"}
                  href={href({ song: s })}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-bold transition-colors",
                    active
                      ? "bg-[#7b1ffb] text-white shadow-lg shadow-violet-700/50"
                      : "bg-white/[0.06] text-zinc-100 hover:bg-white/10",
                  )}
                  style={{ height: u(26), padding: `0 ${u(11)}`, fontSize: u(8.8) }}
                >
                  {s ? (FILTER_NAMES[s] ?? SONG_CATEGORY_LABELS[s].name) : "All Songs"}
                </Link>
              );
            })}
          </nav>
        )}

        {shown.length === 0 ? (
          <div className="grid place-items-center border border-dashed border-white/10 text-center" style={{ marginTop: u(14), padding: `${u(40)} ${u(20)}`, borderRadius: u(12) }}>
            <span aria-hidden style={{ fontSize: u(40) }}>🎶</span>
            <p className="font-extrabold" style={{ marginTop: u(8), fontSize: u(13) }}>No lessons here yet</p>
            <p className="text-zinc-400" style={{ marginTop: u(3), fontSize: u(11) }}>New lessons from your teacher show up here.</p>
          </div>
        ) : (
          <ol style={{ marginTop: u(12), display: "grid", gap: u(3.5) }}>
            {shown.map((l, i) => {
              const mins = minutesLabel(l.videoDurationSeconds);
              return (
                <li key={l.id} data-testid="learn-song">
                  <div className="flex items-center bg-white/[0.06]" style={{ padding: u(1.5), paddingRight: u(4), borderRadius: u(8), gap: u(3) }}>
                    <Link href={`/learn/lesson/${l.id}`} className="flex min-w-0 flex-1 items-center" style={{ gap: u(10) }}>
                      <LessonThumb lesson={l} width={u(65)} height={u(46)} radius={u(7)} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-extrabold" style={{ fontSize: u(9.3), lineHeight: u(12.5), maxWidth: u(100) }}>
                          {start + i + 1}. {l.title}
                        </span>
                        <span className="flex items-center text-zinc-400" style={{ marginTop: u(4), gap: u(6), fontSize: u(8.3) }}>
                          {mins && <Duration label={mins} u={u} font={8.3} />}
                          <span>· ♫ {difficulty(l.level)}</span>
                        </span>
                      </span>
                    </Link>
                    <AccessBadge access={l.access} u={u} height={15} font={6.8} />
                    <Link
                      href={`/learn/lesson/${l.id}`}
                      aria-label={`Play ${l.title}`}
                      className="grid shrink-0 place-items-center rounded-full text-white hover:bg-violet-500/20"
                      style={{ width: u(23), height: u(23), border: `${u(1)} solid rgba(167,139,250,.75)` }}
                    >
                      <Play aria-hidden className="fill-white" style={{ width: u(10), height: u(10), marginLeft: u(1) }} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {matches.length > 0 && (
          <div className="flex items-center justify-between text-zinc-300" style={{ marginTop: u(10), fontSize: u(10) }}>
            <span>
              {start + 1}-{start + shown.length} of {matches.length}
            </span>
            <nav aria-label="Pages" className="flex items-center" style={{ gap: u(5) }}>
              <PageArrow u={u} href={href({ song, page: page - 1 })} disabled={page <= 1} label="Previous page">
                <ChevronLeft style={{ width: u(13), height: u(13) }} />
              </PageArrow>
              {pageWindow(page, pages).map((n, i) =>
                n === "gap" ? (
                  <span key={`g${i}`} className="text-zinc-400" style={{ padding: `0 ${u(3)}` }}>…</span>
                ) : (
                  <Link
                    key={n}
                    href={href({ song, page: n })}
                    scroll={false}
                    aria-current={n === page ? "page" : undefined}
                    className={cn(
                      "grid place-items-center font-bold",
                      n === page ? "bg-violet-600 text-white" : "border border-white/10 bg-white/[0.04] text-zinc-200",
                    )}
                    style={{ width: u(26), height: u(26), borderRadius: u(7), fontSize: u(11) }}
                  >
                    {n}
                  </Link>
                ),
              )}
              <PageArrow u={u} href={href({ song, page: page + 1 })} disabled={page >= pages} label="Next page">
                <ChevronRight style={{ width: u(13), height: u(13) }} />
              </PageArrow>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}

function PageArrow({
  u,
  href,
  disabled,
  label,
  children,
}: {
  u: Unit;
  href: string;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const cls = "grid place-items-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-200";
  const style = { width: u(26), height: u(26) };
  return disabled ? (
    <span aria-label={label} aria-disabled className={cn(cls, "opacity-40")} style={style}>{children}</span>
  ) : (
    <Link href={href} scroll={false} aria-label={label} className={cls} style={style}>{children}</Link>
  );
}
