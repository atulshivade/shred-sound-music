import Link from "next/link";
import { ChevronDown, ChevronRight, Play, Video } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { LESSON_CATEGORY_OPTIONS, LESSON_LEVEL_OPTIONS, SONG_CATEGORY_OPTIONS } from "@/lib/validators";
import { CATEGORY_ORDER, getLibrary, minutesLabel, pickOne, type LibraryLesson } from "@/lib/learn-library";
import { unit } from "@/lib/learn-units";
import { LESSON_CATEGORY_LABELS, LESSON_LEVEL_LABELS } from "@/components/teacher/format";
import { OpenUploadButton } from "@/components/student/upload-sheet";
import { AccessBadge, Duration, LessonThumb, type Unit } from "@/components/student/learn-ui";
import { cn } from "@/lib/utils";
import { LEGACY_TABS, LegacyLearn } from "./legacy";

export const dynamic = "force-dynamic";

/** Sizes below are measured on the reference design (panel widths 437 / 275 / 243). */
const MAIN_W = 437;
const THEORY_W = 275;
const QUIZ_W = 243;

const HERO: Record<string, { title: string; text: string }> = {
  PIANO: { title: "Piano Learning", text: "Step by step. Play your favourite songs!" },
  GUITAR: { title: "Guitar Learning", text: "Chords, strumming and songs, one level at a time." },
};

const SONG_TILES: Record<string, { name: string; icon: string; bg: string }> = {
  KIDS: { name: "Kids Songs", icon: "/learn/song-kids.png", bg: "#f88bbd" },
  BOLLYWOOD: { name: "Bollywood Songs", icon: "/learn/song-bollywood.png", bg: "#feae66" },
  ENGLISH: { name: "English Songs", icon: "/learn/song-english.png", bg: "#8acef8" },
  REGIONAL: { name: "Regional Songs", icon: "/learn/song-regional.png", bg: "#92edac" },
};

const TAB_ICON: Record<string, string> = {
  PIANO: "/learn/tab-piano.png",
  GUITAR: "/learn/tab-guitar.png",
  MUSIC_THEORY: "/learn/tab-theory.png",
  QUIZ: "/learn/tab-quiz.png",
  EXTRA_KNOWLEDGE: "/learn/tab-extra.png",
};

/** Blends a cut-out picture into the colour around it. */
const FEATHER = { maskImage: "radial-gradient(closest-side, #000 78%, transparent 100%)", WebkitMaskImage: "radial-gradient(closest-side, #000 78%, transparent 100%)" } as const;

const BAR_COLORS = {
  free: ["bg-cyan-400", "bg-emerald-400", "bg-lime-400"],
  premium: ["bg-amber-300", "bg-orange-400", "bg-yellow-400"],
};

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; category?: string }>;
}) {
  const [sp, { user }] = await Promise.all([searchParams, requireUser()]);
  if (LEGACY_TABS.some((t) => t.id === sp.tab)) return <LegacyLearn tabParam={sp.tab} />;

  const category = pickOne(sp.category, LESSON_CATEGORY_OPTIONS) ?? "PIANO";
  const library = await getLibrary();
  const inCategory = library.filter((l) => l.category === category);
  const hasLevels = category === "PIANO" || category === "GUITAR";
  const listHref = (extra = "") => `/learn/list?category=${category}${extra}`;

  const u = unit(MAIN_W);
  const uploadClass =
    "inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-violet-600 to-purple-500 font-bold text-white shadow-lg shadow-violet-900/40";
  const uploadStyle = { height: u(30), padding: `0 ${u(11)}`, gap: u(5), fontSize: u(10.3) };
  const uploadInner = (
    <>
      <Video aria-hidden style={{ width: u(14), height: u(14) }} /> Upload Learn Video{" "}
      <ChevronDown aria-hidden style={{ width: u(12), height: u(12) }} />
    </>
  );

  return (
    <div style={{ containerType: "inline-size" }} className="pb-3">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#0b0b10]/90 backdrop-blur" style={{ height: u(58), padding: `0 ${u(10)}` }}>
        <h1 className="flex items-center font-extrabold leading-none" style={{ gap: u(9), fontSize: u(22.5) }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- cut-out artwork */}
          <img src="/learn/books.png" alt="" style={{ height: u(34), width: "auto" }} /> Learn
        </h1>
        {user.role === "ADMIN" ? (
          <Link href="/admin/learn?upload=1" className={uploadClass} style={uploadStyle}>{uploadInner}</Link>
        ) : (
          <OpenUploadButton className={uploadClass} style={uploadStyle}>{uploadInner}</OpenUploadButton>
        )}
      </header>

      <nav aria-label="Learn categories" className="no-scrollbar flex overflow-x-auto" style={{ gap: u(3), padding: `${u(1)} ${u(10)} 0` }}>
        {CATEGORY_ORDER.map((c) => {
          const active = c === category;
          return (
            <Link
              key={c}
              href={`/learn?category=${c}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-bold transition-colors",
                active
                  ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-900/40"
                  : "bg-[#262432] text-zinc-100 hover:bg-[#2f2c3f]",
              )}
              style={{ height: u(31), padding: `0 ${u(11)} 0 ${u(8)}`, gap: u(5), fontSize: u(9.5) }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- cut-out artwork */}
              <img src={TAB_ICON[c]} alt="" style={{ height: u(19), width: "auto", ...FEATHER }} />
              {LESSON_CATEGORY_LABELS[c].name}
            </Link>
          );
        })}
      </nav>

      {hasLevels ? (
        <div style={{ padding: `${u(12)} ${u(9)} 0` }}>
          <section
            className="relative overflow-hidden bg-gradient-to-r from-[#3b1a8f] via-[#5a22c9] to-[#7b2ff0] shadow-xl shadow-violet-950/40"
            style={{ height: u(68), borderRadius: u(12) }}
          >
            {category === "PIANO" ? (
              // eslint-disable-next-line @next/next/no-img-element -- cut-out artwork
              <img src="/learn/piano-art.png" alt="" className="absolute" style={{ left: 0, top: u(-2), height: u(72), width: "auto", WebkitMaskImage: "linear-gradient(to right, #000 82%, transparent 100%)", maskImage: "linear-gradient(to right, #000 82%, transparent 100%)" }} />
            ) : (
              <span aria-hidden className="absolute grid place-items-center" style={{ left: u(8), top: u(4), width: u(100), height: u(60), fontSize: u(48) }}>🎸</span>
            )}
            <div className="absolute" style={{ left: u(127), top: 0, bottom: 0, right: u(98) }}>
              <div className="flex h-full flex-col justify-center">
                <h2 className="font-extrabold leading-tight" style={{ fontSize: u(15.5) }}>{HERO[category].title}</h2>
                <p className="leading-snug text-violet-100/85" style={{ fontSize: u(9.6), marginTop: u(4) }}>{HERO[category].text}</p>
              </div>
            </div>
            <Link
              href={listHref()}
              className="absolute inline-flex items-center justify-center whitespace-nowrap rounded-full bg-violet-100 font-extrabold text-violet-700"
              style={{ right: u(12), top: u(23), height: u(23), width: u(84), fontSize: u(8.8), gap: u(3) }}
            >
              Explore Levels <span aria-hidden>→</span>
            </Link>
          </section>

          <section style={{ marginTop: u(11) }}>
            <h2 className="font-extrabold" style={{ fontSize: u(12.6), lineHeight: u(17), marginBottom: u(7) }}>Choose Your Level</h2>
            <ul className="grid grid-cols-6" style={{ gap: u(5) }}>
              {LESSON_LEVEL_OPTIONS.map((l, i) => {
                const meta = LESSON_LEVEL_LABELS[l];
                const featured = i === 2;
                const [first, ...rest] = meta.name.split(" ");
                return (
                  <li key={l}>
                    <Link
                      href={listHref(`&level=${l}`)}
                      className={cn(
                        "flex flex-col items-center text-center transition-colors hover:bg-white/10",
                        featured
                          ? "border border-amber-500/60 bg-gradient-to-b from-amber-900/50 to-amber-950/30"
                          : "border border-white/10 bg-white/[0.05]",
                      )}
                      style={{ height: u(98), borderRadius: u(10), paddingTop: u(11), paddingBottom: u(7) }}
                    >
                      <span aria-hidden className="flex items-end" style={{ gap: u(2), height: u(15) }}>
                        {(meta.premium ? BAR_COLORS.premium : BAR_COLORS.free).map((c, b) => (
                          <span
                            key={b}
                            className={cn("rounded-sm", c)}
                            style={{ width: u(5), height: u(b === 0 ? 8 : b === 1 ? 11 : 15) }}
                          />
                        ))}
                      </span>
                      <span className="font-extrabold" style={{ fontSize: u(9.4), lineHeight: u(13), marginTop: u(8) }}>
                        {first}
                        {rest.length > 0 && (
                          <>
                            <br />
                            {rest.join(" ")}
                          </>
                        )}
                      </span>
                      <span className="text-zinc-400" style={{ fontSize: u(7.2), lineHeight: u(9), marginTop: u(3) }}>({meta.range})</span>
                      <span className="mt-auto"><AccessBadge access={meta.premium ? "PAID" : "FREE"} u={u} height={13} font={8} /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section style={{ marginTop: u(10) }}>
            <div className="flex items-center justify-between" style={{ marginBottom: u(3), height: u(15) }}>
              <h2 className="font-extrabold" style={{ fontSize: u(12.6) }}>Song Categories</h2>
              <Link href={listHref()} className="font-bold text-violet-300" style={{ fontSize: u(8.6) }}>View All →</Link>
            </div>
            <ul className="grid grid-cols-4" style={{ gap: u(6) }}>
              {SONG_CATEGORY_OPTIONS.map((s) => {
                const tile = SONG_TILES[s];
                const n = inCategory.filter((x) => x.songCategory === s).length;
                return (
                  <li key={s}>
                    <Link
                      href={listHref(`&song=${s}`)}
                      className="flex flex-col items-center text-center text-zinc-900 shadow-md transition-transform hover:-translate-y-0.5"
                      style={{ background: tile.bg, height: u(61), borderRadius: u(12), paddingTop: u(5) }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- cut-out artwork */}
                      <img src={tile.icon} alt="" style={{ height: u(30), width: "auto", ...FEATHER }} />
                      <span className="font-extrabold" style={{ fontSize: u(9.3), lineHeight: u(12), marginTop: u(3) }}>{tile.name}</span>
                      <span className="font-semibold opacity-75" style={{ fontSize: u(8), lineHeight: u(10) }}>{n} Song{n === 1 ? "" : "s"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <Link
            href="/learn?tab=homework"
            className="flex items-center justify-between border border-white/10 bg-white/[0.05] font-bold text-zinc-200 hover:bg-white/10"
            style={{ marginTop: u(12), padding: `0 ${u(14)}`, height: u(40), borderRadius: u(10), fontSize: u(12) }}
          >
            <span>📝 My Homework &amp; Daily Quiz</span>
            <ChevronRight aria-hidden className="text-zinc-400" style={{ width: u(15), height: u(15) }} />
          </Link>
        </div>
      ) : category === "MUSIC_THEORY" ? (
        <div style={{ padding: `${u(12)} ${u(10)} 0` }}>
          <TheoryPanel lessons={inCategory.slice(0, 3)} viewAll={listHref()} />
        </div>
      ) : category === "QUIZ" ? (
        <div style={{ padding: `${u(12)} ${u(10)} 0`, display: "grid", gap: u(9) }}>
          <QuizPanel quiz={inCategory[0] ?? null} />
          <ExtraPanel lessons={library.filter((l) => l.category === "EXTRA_KNOWLEDGE").slice(0, 1)} viewAll="/learn?category=EXTRA_KNOWLEDGE" />
        </div>
      ) : (
        <div style={{ padding: `${u(12)} ${u(10)} 0` }}>
          <ExtraPanel lessons={inCategory.slice(0, 3)} viewAll={listHref()} />
        </div>
      )}
    </div>
  );
}

function PanelHead({
  u,
  icon,
  title,
  subtitle,
  viewAll,
  height,
  titleSize = 13.5,
  subSize = 8.5,
}: {
  u: Unit;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  viewAll: string;
  height: number;
  titleSize?: number;
  subSize?: number;
}) {
  return (
    <div className="flex items-start" style={{ height: u(height), gap: u(11) }}>
      <span className="grid shrink-0 place-items-center" style={{ width: u(24), height: u(36), marginLeft: u(3) }}>{icon}</span>
      <div className="min-w-0 flex-1" style={{ paddingTop: u(5) }}>
        <h2 className="font-extrabold leading-none" style={{ fontSize: u(titleSize) }}>{title}</h2>
        <p className="text-zinc-400" style={{ fontSize: u(subSize), marginTop: u(4) }}>{subtitle}</p>
      </div>
      <Link href={viewAll} className="shrink-0 font-bold text-violet-300" style={{ fontSize: u(8.6), paddingTop: u(7) }}>View All →</Link>
    </div>
  );
}

function TheoryPanel({ lessons, viewAll }: { lessons: LibraryLesson[]; viewAll: string }) {
  const u = unit(THEORY_W);
  return (
    <div style={{ containerType: "inline-size" }}>
      <section
        className="border border-white/10 bg-white/[0.04]"
        style={{ borderRadius: u(12), padding: `${u(8)} ${u(13)} ${u(10)}` }}
      >
        <PanelHead
          u={u}
          icon={<span className="font-black text-violet-400" style={{ fontSize: u(34), lineHeight: 1 }}>𝄞</span>}
          title="Music Theory"
          subtitle="Understand Music. Play Better!"
          viewAll={viewAll}
          height={49}
        />
        {lessons.length === 0 ? (
          <Empty u={u} />
        ) : (
          <ul style={{ display: "grid", gap: u(8) }}>
            {lessons.map((l, i) => {
              const big = i === 0;
              const mins = minutesLabel(l.videoDurationSeconds);
              return (
                <li key={l.id} style={big ? { marginBottom: u(5) } : undefined}>
                  <Link href={`/learn/lesson/${l.id}`} className="flex" style={{ gap: u(13), alignItems: big ? "stretch" : "center" }}>
                    <LessonThumb lesson={l} width={u(big ? 112 : 35)} height={u(big ? 57 : 33)} radius={u(big ? 7 : 5)}>
                      {big && (
                        <span className="relative grid place-items-center rounded-full bg-black/50 ring-1 ring-white/60" style={{ width: u(22), height: u(22) }}>
                          <Play aria-hidden className="fill-white text-white" style={{ width: u(10), height: u(10), marginLeft: u(1) }} />
                        </span>
                      )}
                    </LessonThumb>
                    <span className="relative min-w-0 flex-1" style={big ? undefined : { alignSelf: "stretch" }}>
                      <span className="block font-extrabold" style={{ fontSize: u(big ? 8.8 : 9), lineHeight: u(11), paddingTop: u(big ? 4 : 5), maxWidth: big ? u(70) : undefined }}>{l.title}</span>
                      {mins && (
                        <span className="block text-zinc-400" style={{ marginTop: u(big ? 12 : 5) }}>
                          <Duration label={mins} u={u} font={8} />
                        </span>
                      )}
                      <span
                        className="absolute"
                        style={big ? { right: 0, bottom: u(7) } : { right: 0, top: "50%", transform: "translateY(-50%)" }}
                      >
                        <AccessBadge access={l.access} u={u} height={16} font={7.3} />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function QuizPanel({ quiz }: { quiz: LibraryLesson | null }) {
  const u = unit(QUIZ_W);
  return (
    <div style={{ containerType: "inline-size" }}>
      <section className="border border-white/10 bg-white/[0.04]" style={{ borderRadius: u(10), padding: `${u(8)} ${u(10)} ${u(10)}` }}>
        <PanelHead
          u={u}
          icon={
            <span aria-hidden className="grid place-items-center rounded-full bg-violet-500 font-black text-white" style={{ width: u(23), height: u(23), fontSize: u(14) }}>?</span>
          }
          title="Quiz"
          subtitle="Test Your Knowledge!"
          viewAll="/learn?tab=quizzes"
          height={40} subSize={7.7}
        />
        <div className="relative flex items-center overflow-hidden bg-white/[0.06]" style={{ height: u(55), borderRadius: u(8), gap: u(12) }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- cut-out artwork */}
          <img src="/learn/quiz-trophy.jpg" alt="" style={{ height: "100%", width: u(75), objectFit: "cover" }} />
          <span className="min-w-0 flex-1" style={{ marginTop: u(-8) }}>
            <span className="block font-extrabold" style={{ fontSize: u(9.5), lineHeight: u(13) }}>{quiz?.title ?? "Daily Music Quiz"}</span>
            <span className="block text-zinc-400" style={{ fontSize: u(7.2), marginTop: u(4) }}>▦ {quiz ? "10 Questions" : "1 Question"}</span>
          </span>
          <Link
            href={quiz ? `/learn/lesson/${quiz.id}` : "/learn?tab=quizzes"}
            className="absolute inline-flex items-center justify-center whitespace-nowrap bg-gradient-to-r from-violet-600 to-purple-500 font-extrabold text-white"
            style={{ right: u(8), bottom: u(4), height: u(23), width: u(63), borderRadius: u(7), fontSize: u(9.5) }}
          >
            Start Quiz
          </Link>
        </div>
      </section>
    </div>
  );
}

function ExtraPanel({ lessons, viewAll }: { lessons: LibraryLesson[]; viewAll: string }) {
  const u = unit(QUIZ_W);
  return (
    <div style={{ containerType: "inline-size" }}>
      <section className="border border-white/10 bg-white/[0.04]" style={{ borderRadius: u(10), padding: `${u(3)} ${u(10)} ${u(7)}` }}>
        <PanelHead
          u={u}
          icon={<span style={{ fontSize: u(22) }}>💡</span>}
          title="Extra Knowledge"
          subtitle="Fun Facts & More!"
          viewAll={viewAll}
          height={35} titleSize={10} subSize={8}
        />
        {lessons.length === 0 ? (
          <Empty u={u} />
        ) : (
          <ul style={{ display: "grid", gap: u(6) }}>
            {lessons.map((l) => {
              const mins = minutesLabel(l.videoDurationSeconds);
              return (
                <li key={l.id}>
                  <Link href={`/learn/lesson/${l.id}`} className="flex items-stretch" style={{ gap: u(19) }}>
                    <LessonThumb lesson={l} width={u(74)} height={u(50)} radius={u(7)} />
                    <span className="relative min-w-0 flex-1">
                      <span className="block font-extrabold" style={{ fontSize: u(9), lineHeight: u(12), paddingTop: u(3), maxWidth: u(112), textWrap: "balance" }}>{l.title}</span>
                      {mins && (
                        <span className="absolute left-0 text-zinc-400" style={{ bottom: u(1) }}>
                          <Duration label={mins} u={u} font={8.5} />
                        </span>
                      )}
                      <span className="absolute" style={{ right: 0, bottom: u(1) }}>
                        <AccessBadge access={l.access} u={u} height={13} font={7.2} />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Empty({ u }: { u: Unit }) {
  return (
    <p className="rounded-xl border border-dashed border-white/10 text-center text-zinc-400" style={{ padding: `${u(24)} ${u(12)}`, fontSize: u(11) }}>
      Lessons will appear here soon.
    </p>
  );
}
