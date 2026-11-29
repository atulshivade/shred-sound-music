"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircle2, Info, Play, XCircle } from "lucide-react";
import { VideoPlayer } from "@/components/video-player";
import { StudentAvatar } from "@/components/student/avatar";
import {
  CharCount,
  FieldLabel,
  PillChoice,
  TeacherDialog,
  primaryBtn,
  secondaryBtn,
  useTeacherAction,
} from "@/components/teacher/dialog";
import { CATEGORY_OPTIONS, categoryOf, instrumentFor, type VideoCategory } from "@/components/teacher/video-category";
import { instrumentName, timeAgo } from "@/components/teacher/format";
import { reviewPerformanceAction } from "@/lib/teacher-actions";
import type { PendingReview } from "@/lib/teacher-data";

type Item = Omit<PendingReview, "submittedAt"> & { submittedAt: string };

/** "Waiting for approval" cards; `?review=<id>` deep-links straight into the modal. */
export function ReviewQueue({ items, deepLinked }: { items: Item[]; deepLinked?: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [openId, setOpenId] = useState<string | null>(null);
  const activeId = openId ?? (deepLinked && items.some((i) => i.id === deepLinked) ? deepLinked : null);
  const active = items.find((i) => i.id === activeId) ?? null;

  function close() {
    setOpenId(null);
    if (deepLinked) router.replace(pathname, { scroll: false });
  }

  return (
    <>
      {items.length === 0 ? (
        <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">
          ✅ No videos waiting — every student upload has been reviewed.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                data-testid="review-card"
                className="t-card group flex w-full items-center gap-3 p-3 text-left transition-colors hover:border-fuchsia-400/50"
              >
                <span className="relative grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-black/40">
                  {p.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail hosts vary per provider
                    <img src={p.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span aria-hidden className="text-2xl">🎬</span>
                  )}
                  <span className="relative grid h-7 w-7 place-items-center rounded-full bg-black/60">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-black">{p.title ?? "Untitled performance"}</span>
                  <span className="block truncate text-xs text-violet-200/75">
                    {p.studentName} · {instrumentName(p.instrument)}
                  </span>
                  <span suppressHydrationWarning className="block truncate text-[11px] text-violet-200/50">
                    {p.challengeTitle} · {timeAgo(p.submittedAt)}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-fuchsia-500/20 px-2.5 py-1 text-[11px] font-black text-fuchsia-200">
                  Review
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {active && <ReviewDialog key={active.id} item={active} onClose={close} />}
    </>
  );
}

function ReviewDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const [title, setTitle] = useState((item.title ?? "").slice(0, 60));
  const [caption, setCaption] = useState((item.caption ?? "").slice(0, 300));
  const [category, setCategory] = useState<VideoCategory>(categoryOf(item.instrument));
  const [note, setNote] = useState("");
  const [approve, setApprove] = useState(true);
  const { pending, run } = useTeacherAction();

  function submit(decision: "APPROVE" | "REJECT") {
    run(
      () =>
        reviewPerformanceAction({
          performanceId: item.id,
          decision,
          title: title.trim() || "Untitled performance",
          caption: caption.trim() || undefined,
          instrument: instrumentFor(category, item.instrument),
          note: note.trim() || undefined,
        }),
      onClose,
    );
  }

  return (
    <TeacherDialog
      open
      onOpenChange={(o) => !o && !pending && onClose()}
      icon="🎬"
      title="Review Student Video"
      subtitle="Please review and approve the video before it appears in feed."
      wide
    >
      <div className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-violet-400/25 bg-black">
            <VideoPlayer
              provider={item.videoProvider}
              url={item.videoUrl}
              poster={item.thumbnailUrl}
              className="aspect-video w-full bg-black"
            />
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3">
            <StudentAvatar id={item.studentId} name={item.studentName} size="md" />
            <div className="min-w-0 text-sm">
              <p className="truncate font-black">{item.studentName}</p>
              <p className="truncate text-xs text-violet-200/70">
                {item.challengeTitle} · submitted {timeAgo(item.submittedAt)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <FieldLabel htmlFor="review-title" required>Title</FieldLabel>
            <input
              id="review-title"
              className="t-field"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <CharCount value={title} max={60} />
          </div>
          <div>
            <FieldLabel htmlFor="review-caption">Description</FieldLabel>
            <textarea
              id="review-caption"
              className="t-field"
              rows={2}
              maxLength={300}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <CharCount value={caption} max={300} />
          </div>
          <div>
            <FieldLabel>Category</FieldLabel>
            <PillChoice name="Category" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />
          </div>
          <div>
            <FieldLabel htmlFor="review-note" hint="(shared with the student)">Note to student</FieldLabel>
            <textarea
              id="review-note"
              className="t-field"
              rows={2}
              maxLength={1000}
              placeholder="e.g. Lovely dynamics! Try a steadier tempo in the second half."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <p className="flex items-start gap-2 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-3 py-2.5 text-xs text-sky-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Your approval will make this video visible in the student&apos;s profile and feed.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/5 pt-4 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={approve}
            onChange={(e) => setApprove(e.target.checked)}
            className="h-5 w-5 accent-fuchsia-500"
          />
          Approve this video for publication
        </label>
        <div className="flex gap-2">
          <button type="button" disabled={pending} onClick={() => submit("REJECT")} className={secondaryBtn}>
            <XCircle className="h-4 w-4" /> Reject
          </button>
          <button
            type="button"
            disabled={pending || !approve}
            onClick={() => submit("APPROVE")}
            className={primaryBtn}
          >
            <CheckCircle2 className="h-4 w-4" /> {pending ? "Saving…" : "Approve & Publish"}
          </button>
        </div>
      </div>
    </TeacherDialog>
  );
}
