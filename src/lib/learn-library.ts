import { asc } from "drizzle-orm";
import { db } from "@/db";
import { lessons, type LessonCategory, type LessonLevel } from "@/db/schema";
import { lessonThumbnail } from "@/lib/learn-format";

/** Read model + helpers behind the student Learn library (levels, song lists, lesson player). */

export type LibraryLesson = typeof lessons.$inferSelect;

export const CATEGORY_ORDER: readonly LessonCategory[] = ["PIANO", "GUITAR", "MUSIC_THEORY", "QUIZ", "EXTRA_KNOWLEDGE"];

/** Every lesson in the order the teacher added them (1. first, 2. next …). */
export async function getLibrary(): Promise<LibraryLesson[]> {
  return db.select().from(lessons).orderBy(asc(lessons.createdAt), asc(lessons.id));
}

export function pickOne<T extends string>(value: string | undefined, options: readonly T[]): T | undefined {
  return options.find((o) => o === value);
}

export { lessonThumbnail };

/** "2 min" for the song lists. */
export function minutesLabel(seconds: number | null): string | null {
  if (!seconds) return null;
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

/** "04:12" for the player badge. */
export function clockLabel(seconds: number | null): string | null {
  if (!seconds) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function difficulty(level: LessonLevel): "Easy" | "Medium" | "Hard" {
  if (level.startsWith("INTERMEDIATE")) return "Medium";
  if (level.startsWith("ADVANCED")) return "Hard";
  return "Easy";
}

/** "Beginner Level", while "Intermediate Level 1" is already a full name. */
export function levelTitle(name: string): string {
  return /level|phase/i.test(name) ? name : `${name} Level`;
}

/** Page numbers with gaps collapsed: 1 2 3 … 7. */
export function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 4) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "gap")[] = [];
  const add = (n: number) => out.push(n);
  const start = Math.max(1, Math.min(current - 1, total - 2));
  for (let n = start; n < start + 3; n++) add(n);
  if (start + 2 < total) out.push("gap");
  return out;
}

export const LESSON_TIPS: Record<LessonCategory, string[]> = {
  PIANO: [
    "Sit tall with relaxed shoulders and curved fingers.",
    "Start slowly with one hand, then put both hands together.",
    "Count out loud — steady beats matter more than speed.",
    "Practise 10 focused minutes every day.",
  ],
  GUITAR: [
    "Keep your thumb behind the neck and press close to the fret.",
    "Change chords slowly first — speed comes with repetition.",
    "Use a metronome and strum in steady down-up patterns.",
    "Practise 10 focused minutes every day.",
  ],
  MUSIC_THEORY: [
    "Pause the video and sing or play each example back.",
    "Write the new words down in your own notebook.",
    "Look for the idea in songs you already know.",
  ],
  QUIZ: ["Listen twice before you answer.", "Wrong answers teach the most — try again tomorrow."],
  EXTRA_KNOWLEDGE: ["Share one fun fact with a friend today.", "Look up the composer's most famous piece and listen."],
};
