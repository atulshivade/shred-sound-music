import Link from "next/link";
import { StudentAvatar } from "@/components/student/avatar";
import { firstName } from "@/components/student/visuals";
import { shortDate } from "@/components/teacher/format";
import type { FeedbackHistoryItem } from "@/lib/teacher-data";

export function FeedbackHistoryList({ items, showStudent = true }: { items: FeedbackHistoryItem[]; showStudent?: boolean }) {
  if (items.length === 0) {
    return (
      <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">
        No feedback yet — use “Give Feedback” on a student profile.
      </p>
    );
  }
  return (
    <ul className="t-card divide-y divide-white/5">
      {items.map((f) => (
        <li key={f.id} className="flex items-start gap-3 px-4 py-3">
          {showStudent && <StudentAvatar id={f.studentId} name={f.studentName} size="md" />}
          <div className="min-w-0 flex-1">
            {showStudent && (
              <Link href={`/admin/students/${f.studentId}`} className="text-sm font-black hover:underline">
                {firstName(f.studentName)}
              </Link>
            )}
            <p className="whitespace-pre-wrap break-words text-sm text-violet-50">{f.note}</p>
            <p className="mt-0.5 text-[11px] text-violet-200/60">
              {shortDate(f.at)}
              {f.context ? ` · on “${f.context}”` : ""}
            </p>
          </div>
          {f.points > 0 && (
            <span className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1 text-xs font-black">
              + {f.points} pts
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
