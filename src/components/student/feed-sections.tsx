import Link from "next/link";
import { Gamepad2, GraduationCap, Play } from "lucide-react";
import { HOUSES } from "@/lib/journey";
import type { HouseBoard } from "@/lib/house-board";
import { OpenUploadButton } from "@/components/student/upload-sheet";
import { cn } from "@/lib/utils";

/**
 * Sizes below are the pixel values measured on the 472px-wide reference
 * design, converted to container-query units of the feed column (452px wide
 * there), so the cards keep the reference proportions on any screen width.
 */
const u = (px: number) => `${(px * 0.2212).toFixed(3)}cqw`;

/** Soft edge so a cropped artwork blends into the card gradient behind it. */
const FEATHER_LEFT: React.CSSProperties = {
  WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 34%)",
  maskImage: "linear-gradient(to right, transparent 0%, #000 34%)",
};
const FEATHER_RADIAL: React.CSSProperties = {
  WebkitMaskImage: "radial-gradient(closest-side, #000 74%, transparent 100%)",
  maskImage: "radial-gradient(closest-side, #000 74%, transparent 100%)",
};

/* Static artwork shipped in /public/feed — plain <img> keeps these tiny assets simple. */
function Art({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden decoding="async" className={className} style={style} />;
}

const PILL_BG: Record<string, string> = {
  MELODY: "bg-emerald-500",
  RHYTHM: "bg-sky-500",
  HARMONY: "bg-orange-500",
  TEMPO: "bg-red-500",
};

/** House Championship: four ringed house shields, then Student of the Year / Month medals. */
export function HouseBanner({ board }: { board: HouseBoard }) {
  return (
    <section
      aria-label="House Championship"
      className="animate-pop-in border border-violet-300/20 bg-gradient-to-br from-[#2b1f63] via-[#1e1850] to-[#171338]"
      style={{ borderRadius: u(16), padding: `${u(9)} ${u(17)} ${u(7)}` }}
    >
      <div className="flex items-center justify-between" style={{ height: u(24), paddingLeft: u(5) }}>
        <h2 className="flex items-center font-extrabold text-white" style={{ fontSize: u(16), gap: u(9) }}>
          <span aria-hidden style={{ fontSize: u(24), lineHeight: 1 }}>🏆</span> House Championship
        </h2>
        <Link href="/houses" className="font-extrabold text-violet-300 hover:text-violet-200" style={{ fontSize: u(14) }}>
          View All →
        </Link>
      </div>

      <div className="flex items-start" style={{ marginTop: u(9) }}>
        <ul className="grid flex-1 grid-cols-4" style={{ paddingTop: u(3) }}>
          {board.houses.map((h) => {
            const meta = HOUSES[h.house];
            return (
              <li key={h.house} data-testid="house-chip" className="flex flex-col items-center">
                <span
                  className={cn("relative z-10 rounded-full font-extrabold text-white shadow", PILL_BG[h.house])}
                  style={{ fontSize: u(10), lineHeight: u(15), padding: `0 ${u(8)}`, marginBottom: `-${u(3)}` }}
                >
                  {h.pct}%
                </span>
                <Art
                  src={`/feed/house-${h.house.toLowerCase()}.png`}
                  className="rounded-full object-cover"
                  style={{ width: u(62), height: u(62) }}
                />
                <span className="font-bold leading-none text-white" style={{ fontSize: u(12), marginTop: u(7) }}>
                  {meta.name}
                </span>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="w-px shrink-0 bg-white/20" style={{ height: u(96), margin: `${u(12)} ${u(9)} 0` }} />
        <div className="flex shrink-0" style={{ gap: u(7) }}>
          <Medal src="/feed/medal-year.png" lines={["Student", "of the Year", board.yearLabel]} />
          <Medal src="/feed/medal-month.png" lines={["Student", "of the Month", board.monthLabel]} />
        </div>
      </div>
    </section>
  );
}

function Medal({ src, lines }: { src: string; lines: string[] }) {
  return (
    <div data-testid="medal" className="flex flex-col items-center" style={{ width: u(62) }}>
      <Art src={src} className="w-auto" style={{ ...FEATHER_RADIAL, height: u(76) }} />
      <p className="text-center font-semibold text-zinc-100" style={{ fontSize: u(10), lineHeight: u(11.5), marginTop: u(2) }}>
        {lines.map((l) => (
          <span key={l} className="block">
            {l}
          </span>
        ))}
      </p>
    </div>
  );
}

function Chip({ icon, children, style }: { icon: React.ReactNode; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <span
      className="inline-flex items-center rounded-full bg-black/30 font-semibold text-white backdrop-blur"
      style={{ height: u(22), fontSize: u(12), gap: u(6), paddingLeft: u(3), paddingRight: u(12), ...style }}
    >
      <span aria-hidden className="grid place-items-center" style={{ width: u(18), height: u(18) }}>
        {icon}
      </span>
      {children}
    </span>
  );
}

/** Purple quiz promo — taps through to the Learn → Quizzes tab where the quiz is played. */
export function QuizPromo({ reward, ago, played }: { reward: number; ago: string; played: boolean }) {
  return (
    <section
      className="animate-pop-in relative overflow-hidden bg-gradient-to-br from-[#6a2bd6] via-[#7b3df0] to-[#5428b8] text-white"
      style={{ borderRadius: u(14), height: u(136), paddingTop: u(13), paddingLeft: u(33) }}
    >
      <Art src="/feed/quiz-vinyl.png" className="absolute right-0 top-0 h-full w-auto max-w-[62%] object-cover object-left" style={FEATHER_LEFT} />
      <div className="relative">
        <Chip
          style={{ marginLeft: `-${u(19)}` }}
          icon={
            <span className="grid place-items-center rounded-md bg-violet-200/90 text-violet-700" style={{ width: u(18), height: u(18) }}>
              <Gamepad2 style={{ width: u(14), height: u(14) }} />
            </span>
          }
        >
          Quiz • {ago}
        </Chip>
        <h2 className="font-extrabold" style={{ fontSize: u(21), lineHeight: 1.1, marginTop: u(9) }}>
          Guess the Song? 🎵
        </h2>
        <p className="font-semibold text-white/90" style={{ fontSize: u(14), marginTop: u(3) }}>
          Listen &amp; Pick the Correct Song
        </p>
        <Link
          href="/learn?tab=quizzes"
          className="inline-flex items-center rounded-full bg-white text-zinc-900 shadow-lg shadow-black/20"
          style={{ marginTop: u(8), height: u(33), width: u(193), paddingLeft: u(16), gap: u(10) }}
        >
          <Play aria-hidden className="fill-violet-600 text-violet-600" style={{ width: u(15), height: u(15) }} />
          <span className="font-extrabold" style={{ fontSize: u(15) }}>{played ? "View Quiz" : "Play Quiz"}</span>
          {!played && (
            <span className="font-bold text-zinc-500" style={{ fontSize: u(12) }}>
              +{reward} pts
            </span>
          )}
        </Link>
      </div>
    </section>
  );
}

/** Amber challenge promo with a calendar page showing progress through the challenge. */
export function ChallengePromo({
  challengeId,
  title,
  ago,
  day,
}: {
  challengeId: string;
  title: string;
  ago: string;
  day: { current: number; total: number } | null;
}) {
  return (
    <section
      className="animate-pop-in relative overflow-hidden text-white"
      style={{
        borderRadius: u(14),
        height: u(142),
        paddingTop: u(13),
        paddingLeft: u(30),
        background: "linear-gradient(100deg,#8c3b1d 0%,#c0601a 30%,#f0881a 60%,#fbb52a 100%)",
      }}
    >
      {["left-[47%] top-[14%] text-lg", "left-[41%] top-[56%] text-sm", "right-[30%] top-[6%] text-xs", "right-[3%] top-[44%] text-base"].map((c) => (
        <span key={c} aria-hidden className={cn("absolute text-amber-100/50", c)}>
          ★
        </span>
      ))}
      <Art src="/feed/challenge-guitar.png" className="absolute right-0 top-0 h-full w-auto" style={FEATHER_LEFT} />
      <Calendar day={day} />
      <div className="relative">
        <Chip style={{ marginLeft: `-${u(12)}` }} icon={<span style={{ fontSize: u(13) }}>🏆</span>}>
          Challenge • {ago}
        </Chip>
        <h2 className="line-clamp-3 font-extrabold" style={{ fontSize: u(18), lineHeight: u(21), marginTop: u(6), maxWidth: u(135), textWrap: "balance" }}>
          {title}
        </h2>
        <div className="flex items-center" style={{ marginTop: u(1), gap: u(26) }}>
          <span className="whitespace-nowrap font-semibold" style={{ fontSize: u(14) }}>Are you in? 🏆</span>
          <OpenUploadButton
            options={{ challengeId }}
            className="whitespace-nowrap rounded-full bg-white font-extrabold text-zinc-900 shadow-lg shadow-black/20"
            style={{ height: u(30), width: u(93), fontSize: u(14) }}
          >
            Join Now
          </OpenUploadButton>
        </div>
      </div>
    </section>
  );
}

function Calendar({ day }: { day: { current: number; total: number } | null }) {
  return (
    <div aria-hidden className="absolute -rotate-3" style={{ right: u(67), top: u(14), width: u(125) }}>
      <span className="absolute left-0 top-0 h-full w-full rounded-md bg-[#4c1d95]" style={{ transform: `translate(-${u(10)}, ${u(5)})` }} />
      <div className="absolute z-10 flex justify-between" style={{ top: `-${u(7)}`, left: u(14), right: u(14) }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className="rounded-full bg-gradient-to-b from-amber-100 to-amber-400 ring-1 ring-amber-700/40"
            style={{ width: u(7), height: u(20) }}
          />
        ))}
      </div>
      <div className="relative overflow-hidden rounded-md bg-gradient-to-b from-[#ede9fe] to-[#c4b5fd] text-center shadow-xl shadow-black/30" style={{ paddingBottom: u(12) }}>
        <div className="bg-[#5b21b6]" style={{ height: u(30) }} />
        <p className="font-black tracking-wide text-[#4c1d95]" style={{ fontSize: u(17), marginTop: u(6) }}>{day ? "DAY" : "NEW"}</p>
        <p className="font-black italic leading-none text-[#4c1d95]" style={{ fontSize: u(36) }}>
          {day ? `${day.current}/${day.total}` : "🎯"}
        </p>
      </div>
    </div>
  );
}

/** Latest teacher lesson as a photo-backed promo. */
export function LearnPromo({
  title,
  ago,
  thumbnail,
}: {
  title: string;
  ago: string;
  thumbnail: string | null;
}) {
  return (
    <section
      className="animate-pop-in relative overflow-hidden bg-[#26242f] text-white"
      style={{ borderRadius: u(14), height: u(123), paddingTop: u(7), paddingLeft: u(18) }}
    >
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Art src="/feed/learn-guitar.jpg" className="absolute right-0 top-0 h-full w-auto max-w-[80%] object-cover object-left" style={FEATHER_LEFT} />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#1c1a24]/85 via-[#1c1a24]/35 to-transparent" />
      <div className="relative">
        <Chip style={{ marginLeft: `-${u(6)}` }} icon={<GraduationCap style={{ width: u(16), height: u(16) }} />}>
          Learn • {ago}
        </Chip>
        <h2 className="line-clamp-2 font-extrabold" style={{ fontSize: u(17), lineHeight: u(20), marginTop: u(1), maxWidth: u(150) }}>
          {title}
        </h2>
        <p className="font-semibold text-white/90" style={{ fontSize: u(12), marginTop: u(0) }}>Step by Step Guide</p>
        <Link
          href="/learn?tab=videos"
          className="inline-flex items-center justify-center rounded-full bg-white font-extrabold text-zinc-900 shadow-lg shadow-black/20"
          style={{ marginTop: u(2), height: u(24), width: u(128), fontSize: u(12), gap: u(6) }}
        >
          Watch Now <Play aria-hidden className="fill-violet-600 text-violet-600" style={{ width: u(10), height: u(10) }} />
        </Link>
      </div>
    </section>
  );
}
