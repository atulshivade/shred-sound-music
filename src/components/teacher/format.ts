import type { Instrument, SkillLevel } from "@/db/schema";

/** Display helpers shared by teacher server and client components. */

export function timeAgo(at: Date | string, now: Date = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - new Date(at).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function shortDate(at: Date | string): string {
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function compactNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

const INSTRUMENT_NAMES: Record<Instrument, string> = {
  ACOUSTIC_GUITAR: "Guitar",
  ELECTRIC_GUITAR: "Electric Guitar",
  BASS_GUITAR: "Bass",
  KEYBOARD: "Keyboard",
  PIANO: "Piano",
  SYNTHESIZER: "Synth",
  DRUMS: "Drums",
  VOCALS: "Vocals",
  VIOLIN: "Violin",
  FLUTE: "Flute",
  SAXOPHONE: "Saxophone",
  OTHER: "Other",
};

export function instrumentName(i: Instrument | null | undefined): string {
  return i ? INSTRUMENT_NAMES[i] : "No instrument";
}

const SKILL_NAMES: Record<SkillLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  PRO: "Pro",
};

export function skillName(s: SkillLevel | null | undefined): string {
  return s ? SKILL_NAMES[s] : "Level not set";
}

export const LESSON_LEVEL_LABELS: Record<string, { name: string; range: string; premium: boolean }> = {
  BEGINNER: { name: "Beginner", range: "1–10 Songs", premium: false },
  BEGINNER_2: { name: "Beginner Phase 2", range: "11–20 Songs", premium: false },
  INTERMEDIATE_1: { name: "Intermediate Level 1", range: "21–30 Songs", premium: true },
  INTERMEDIATE_2: { name: "Intermediate Level 2", range: "31–40 Songs", premium: true },
  ADVANCED_1: { name: "Advance Level 1", range: "41–50 Songs", premium: true },
  ADVANCED_2: { name: "Advance Level 2", range: "51+ Songs", premium: true },
};

export const LESSON_CATEGORY_LABELS: Record<string, { name: string; emoji: string }> = {
  PIANO: { name: "Piano", emoji: "🎹" },
  GUITAR: { name: "Guitar", emoji: "🎸" },
  MUSIC_THEORY: { name: "Music Theory", emoji: "🎼" },
  QUIZ: { name: "Quiz", emoji: "❓" },
  EXTRA_KNOWLEDGE: { name: "Extra Knowledge", emoji: "💡" },
};

export const SONG_CATEGORY_LABELS: Record<string, { name: string; emoji: string; tone: string }> = {
  KIDS: { name: "Kids Songs", emoji: "🧒", tone: "from-pink-300 to-rose-400 text-rose-950" },
  BOLLYWOOD: { name: "Bollywood Songs", emoji: "🎬", tone: "from-amber-300 to-orange-400 text-orange-950" },
  ENGLISH: { name: "English Songs", emoji: "🌍", tone: "from-sky-300 to-blue-400 text-blue-950" },
  REGIONAL: { name: "Regional Songs", emoji: "📍", tone: "from-lime-300 to-green-400 text-green-950" },
};
