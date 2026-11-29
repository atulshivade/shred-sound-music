import { Clapperboard } from "lucide-react";
import type { Performance } from "@/db/schema";
import { VideoTile } from "@/components/student/video-tile";
import { ReactionRail } from "@/components/student/reactions";
import { firstName, gradientFor, instrumentEmoji, instrumentShort } from "@/components/student/visuals";
import { timeAgo } from "@/components/teacher/format";

/**
 * A published Short on the home feed: wide thumbnail, "Shorts · 12h ago" chip, title +
 * hashtags bottom-left, and a glass action rail (love, clap, comment, WhatsApp, share, more)
 * on the right. The rail sits outside the pointer-events-none overlay so it stays tappable.
 */
export function FeedShortCard({
  performance: p,
  student,
  challengeTitle,
  counts,
  mine,
  commentCount,
}: {
  performance: Performance;
  student: { id: string; name: string | null };
  challengeTitle: string;
  counts?: { CLAP: number; SHRED: number };
  mine?: { liked: boolean; CLAP: boolean; SHRED: boolean };
  commentCount: number;
}) {
  const who = firstName(student.name);
  const emoji = instrumentEmoji(p.instrument);
  const tag = instrumentShort(p.instrument).toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    <article className="animate-pop-in relative overflow-hidden rounded-2xl border border-white/10 bg-[#17171f]" data-testid="feed-short">
      <VideoTile
        provider={p.videoProvider}
        url={p.videoUrl}
        poster={p.thumbnailUrl}
        gradient={gradientFor(p.id)}
        emoji={emoji}
        className="aspect-[4/3]"
        overlay={
          <>
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-xl bg-black/55 py-1 pl-1 pr-2.5 text-xs font-bold text-white backdrop-blur">
              <span aria-hidden className="grid h-6 w-6 place-items-center rounded-lg bg-white/15">
                <Clapperboard className="h-3.5 w-3.5" />
              </span>
              Shorts · {timeAgo(p.submittedAt)}
            </span>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 pr-16 pt-16 text-white">
              <p className="line-clamp-2 text-[17px] font-bold leading-tight">
                {p.title ?? `Watch ${who} play ${challengeTitle}`} {emoji}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-white/85">#shredsound #{tag}</p>
            </div>
          </>
        }
      />
      <div className="absolute bottom-3 right-2.5">
        <ReactionRail
          variant="feed"
          performanceId={p.id}
          initial={{
            likes: p.likesCount,
            liked: mine?.liked ?? false,
            clap: counts?.CLAP ?? 0,
            clapped: mine?.CLAP ?? false,
            shred: counts?.SHRED ?? 0,
            shredded: mine?.SHRED ?? false,
          }}
          commentCount={commentCount}
          shareUrl={`/shorts?v=${p.id}`}
          shareText={`Watch ${who} shred on Shred Sound Music! ${emoji}`}
        />
      </div>
    </article>
  );
}
