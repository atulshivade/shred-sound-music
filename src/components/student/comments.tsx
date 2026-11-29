"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Loader2, MessageSquare, Send, Trash2, X } from "lucide-react";
import {
  addCommentAction,
  deleteCommentAction,
  listCommentsAction,
  type CommentView,
} from "@/lib/comment-actions";
import { timeAgo } from "@/components/teacher/format";
import { cn } from "@/lib/utils";

/**
 * Comment control for a video. `variant="rail"` is the round glass button used
 * on shorts; the sheet itself is portalled to <body> so a transformed card
 * ancestor can never trap its fixed positioning.
 */
export function CommentButton({
  performanceId,
  initialCount,
  variant = "rail",
}: {
  performanceId: string;
  initialCount: number;
  variant?: "rail" | "feed" | "pill";
}) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(initialCount);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Comments (${count})`}
        className={
          variant === "pill"
            ? "inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-sm font-extrabold"
            : variant === "feed"
              ? "flex flex-col items-center gap-0.5 text-[11px] font-bold leading-none text-white"
              : "flex flex-col items-center gap-1 text-xs font-extrabold text-white drop-shadow"
        }
      >
        {variant === "feed" ? (
          <MessageSquare aria-hidden className="h-[22px] w-[22px]" />
        ) : (
          <span
            aria-hidden
            className={cn(
              variant === "rail" && "grid h-11 w-11 place-items-center rounded-full bg-black/35 text-xl backdrop-blur",
            )}
          >
            💬
          </span>
        )}
        {count}
      </button>
      {open && (
        <CommentsSheet performanceId={performanceId} onClose={() => setOpen(false)} onCount={setCount} />
      )}
    </>
  );
}

function CommentsSheet({
  performanceId,
  onClose,
  onCount,
}: {
  performanceId: string;
  onClose: () => void;
  onCount: (n: number) => void;
}) {
  const [comments, setComments] = useState<CommentView[] | null>(null);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const listEnd = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let live = true;
    listCommentsAction(performanceId).then((res) => {
      if (!live) return;
      if (res.ok) {
        setComments(res.comments);
        onCount(res.comments.length);
      } else {
        toast.error(res.error);
        setComments([]);
      }
    });
    return () => {
      live = false;
    };
  }, [performanceId, onCount]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [comments?.length]);

  function post(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || pending) return;
    startTransition(async () => {
      const res = await addCommentAction(performanceId, body);
      if (!res.ok) return void toast.error(res.error);
      setComments((c) => [...(c ?? []), res.comment]);
      onCount(res.count);
      setText("");
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteCommentAction(id);
      if (!res.ok) return void toast.error(res.error);
      setComments((c) => (c ?? []).filter((x) => x.id !== id));
      onCount(res.count);
    });
  }

  return createPortal(
    <div className="student-app fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Comments"
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-pop-in flex max-h-[80dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-[#17171f] text-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <h2 className="text-lg font-black">Comments {comments ? `(${comments.length})` : ""}</h2>
          <button type="button" aria-label="Close comments" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-32 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {comments === null ? (
            <p className="flex items-center justify-center gap-2 py-6 text-sm text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </p>
          ) : comments.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-400">No comments yet — be the first to cheer them on! 🎉</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} data-testid="comment" className="flex items-start gap-3">
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-600/40 text-sm font-black">
                  {c.author.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-zinc-400">
                    {c.author} · <span suppressHydrationWarning>{timeAgo(c.at)}</span>
                  </p>
                  <p className="break-words text-sm">{c.body}</p>
                </div>
                {c.canDelete && (
                  <button
                    type="button"
                    aria-label="Delete comment"
                    disabled={pending}
                    onClick={() => remove(c.id)}
                    className="shrink-0 text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))
          )}
          <div ref={listEnd} />
        </div>
        <form onSubmit={post} className="flex items-center gap-2 border-t border-white/5 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <input
            aria-label="Add a comment"
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a kind comment…"
            className="min-w-0 flex-1 rounded-full border border-white/10 bg-[#23232f] px-4 py-2.5 text-sm outline-none focus:border-violet-400"
          />
          <button
            type="submit"
            aria-label="Post comment"
            disabled={pending || !text.trim()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-600 disabled:opacity-40"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
