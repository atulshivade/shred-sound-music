"use client";

import { Loader2, Shuffle } from "lucide-react";
import { assignHousesAction } from "@/lib/teacher-actions";
import { useTeacherAction } from "@/components/teacher/dialog";

export function AssignHousesButton({ unassigned }: { unassigned: number }) {
  const { pending, run } = useTeacherAction();
  if (unassigned === 0) return null;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(() => assignHousesAction())}
      className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/20 px-3 py-1.5 text-xs font-black text-fuchsia-100 ring-1 ring-fuchsia-400/40 hover:bg-fuchsia-500/30 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Shuffle className="h-3.5 w-3.5" />}
      Assign {unassigned} to houses
    </button>
  );
}
