"use client";

import { Loader2, Pause, Play, Rocket, Square, Trash2 } from "lucide-react";
import { deleteChallengeAction, setChallengeStatusAction } from "@/lib/teacher-actions";
import { useTeacherAction } from "@/components/teacher/dialog";
import { cn } from "@/lib/utils";

const pill =
  "inline-flex min-w-[6.5rem] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-black transition-colors disabled:opacity-50";
const neutral = "border-white/15 bg-white/[0.06] text-white hover:bg-white/10";
const danger = "border-rose-500/50 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20";

export function ChallengeCardActions({
  id,
  title,
  status,
  past,
  submissions,
}: {
  id: string;
  title: string;
  status: string;
  past: boolean;
  submissions: number;
}) {
  const { pending, run } = useTeacherAction();
  const setStatus = (s: "ACTIVE" | "PAUSED" | "CLOSED") =>
    run(() => setChallengeStatusAction({ challengeId: id, status: s }));
  const remove = () => {
    const warning =
      submissions > 0
        ? `"${title}" has ${submissions} student video${submissions === 1 ? "" : "s"}. It will be archived so the videos are kept. Continue?`
        : `Delete "${title}"? This cannot be undone.`;
    if (window.confirm(warning)) run(() => deleteChallengeAction(id));
  };

  return (
    <div className="flex shrink-0 flex-col items-stretch gap-2">
      {!past && status === "ACTIVE" && (
        <button type="button" disabled={pending} onClick={() => setStatus("PAUSED")} className={cn(pill, neutral)}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4 fill-current" />} Pause
        </button>
      )}
      {!past && status === "PAUSED" && (
        <button type="button" disabled={pending} onClick={() => setStatus("ACTIVE")} className={cn(pill, neutral)}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />} Resume
        </button>
      )}
      {!past && status === "DRAFT" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => setStatus("ACTIVE")}
          className={cn(pill, "border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-100 hover:bg-fuchsia-500/30")}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />} Publish
        </button>
      )}
      {!past && status !== "DRAFT" && (
        <button type="button" disabled={pending} onClick={() => setStatus("CLOSED")} className={cn(pill, neutral)}>
          <Square className="h-3.5 w-3.5 fill-current" /> End now
        </button>
      )}
      {status !== "ARCHIVED" && (
        <button type="button" disabled={pending} onClick={remove} className={cn(pill, danger)}>
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      )}
    </div>
  );
}
