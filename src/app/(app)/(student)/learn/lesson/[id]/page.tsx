import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Crown } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { LESSON_TIPS, clockLabel, getLibrary, minutesLabel } from "@/lib/learn-library";
import { playerPoster } from "@/lib/learn-format";
import { PLAYER_W, unit } from "@/lib/learn-units";
import { LESSON_LEVEL_LABELS } from "@/components/teacher/format";
import { BackHeader, LessonThumb } from "@/components/student/learn-ui";
import { BookmarkButton, LessonTabs } from "@/components/student/lesson-tabs";
import { LessonVideo } from "@/components/student/lesson-video";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lesson Player: the video, Video / Notes / Tips and the next lesson (`/learn/lesson/[id]`). */
export default async function LessonPlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }] = await Promise.all([params, requireUser()]);
  if (!UUID.test(id)) notFound();

  const library = await getLibrary();
  const lesson = library.find((l) => l.id === id);
  if (!lesson) notFound();

  const sameLevel = library.filter((l) => l.category === lesson.category && l.level === lesson.level);
  const at = sameLevel.findIndex((l) => l.id === lesson.id);
  const next = sameLevel[at + 1] ?? null;
  const nextNumber = at + 2;

  const u = unit(PLAYER_W);
  const level = LESSON_LEVEL_LABELS[lesson.level]?.name ?? lesson.level;
  const duration = clockLabel(lesson.videoDurationSeconds);
  const backHref = `/learn/list?category=${lesson.category}&level=${lesson.level}`;
  const poster = playerPoster(lesson);

  return (
    <div style={{ containerType: "inline-size" }} className="pb-4">
      <BackHeader title="Lesson Player" href={backHref} right={<BookmarkButton />} u={u} />
      <div style={{ padding: `${u(3)} ${u(8)} 0` }}>
        {lesson.access === "PAID" ? (
          <div data-testid="lesson-locked" className="relative w-full overflow-hidden bg-black" style={{ height: u(143), borderRadius: u(9) }}>
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element -- thumbnail hosts vary per provider
              <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 blur-[2px]" />
            )}
            <div className="absolute inset-0 grid place-content-center justify-items-center text-center" style={{ gap: u(6), padding: `0 ${u(20)}` }}>
              <span className="grid place-items-center rounded-full bg-amber-400/20 ring-1 ring-amber-300/50" style={{ width: u(38), height: u(38) }}>
                <Crown aria-hidden className="fill-amber-300 text-amber-300" style={{ width: u(19), height: u(19) }} />
              </span>
              <p className="font-extrabold" style={{ fontSize: u(13) }}>Premium lesson</p>
              <p className="text-zinc-300" style={{ fontSize: u(10) }}>Unlock with payment to watch this lesson.</p>
            </div>
          </div>
        ) : (
          <LessonVideo provider={lesson.videoProvider} url={lesson.videoUrl} poster={poster} duration={duration} />
        )}

        <LessonTabs
          title={lesson.title}
          access={lesson.access}
          levelName={level}
          minutes={minutesLabel(lesson.videoDurationSeconds)}
          description={lesson.description}
          notesUrl={lesson.access === "PAID" ? null : lesson.notesUrl}
          tips={LESSON_TIPS[lesson.category]}
          emoji="🎵"
        />

        {next && (
          <section style={{ marginTop: u(14) }}>
            <h2 className="font-extrabold" style={{ fontSize: u(12), marginBottom: u(6) }}>Next Up</h2>
            <Link
              href={`/learn/lesson/${next.id}`}
              data-testid="next-up"
              className="flex items-center border border-white/5 bg-white/[0.05] hover:bg-white/[0.09]"
              style={{ gap: u(9), padding: u(6), borderRadius: u(10) }}
            >
              <LessonThumb lesson={next} width={u(44)} height={u(32)} radius={u(6)} />
              <span className="min-w-0 flex-1 truncate font-extrabold" style={{ fontSize: u(11) }}>
                {nextNumber}. {next.title}
              </span>
              <span className="grid shrink-0 place-items-center rounded-full border border-white/15 text-white" style={{ width: u(22), height: u(22) }}>
                <ChevronRight aria-hidden style={{ width: u(12), height: u(12) }} />
              </span>
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
