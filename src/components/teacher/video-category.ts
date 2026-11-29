import type { Instrument } from "@/db/schema";

/** The three-way Piano / Guitar / Other picker used on teacher video forms. */
export type VideoCategory = "PIANO" | "GUITAR" | "OTHER";

const PIANOS = new Set<Instrument>(["PIANO", "KEYBOARD", "SYNTHESIZER"]);
const GUITARS = new Set<Instrument>(["ACOUSTIC_GUITAR", "ELECTRIC_GUITAR", "BASS_GUITAR"]);

export function categoryOf(i: Instrument): VideoCategory {
  if (PIANOS.has(i)) return "PIANO";
  if (GUITARS.has(i)) return "GUITAR";
  return "OTHER";
}

/** Keeps the precise instrument when it already fits the chosen category. */
export function instrumentFor(category: VideoCategory, original?: Instrument | null): Instrument {
  if (original && categoryOf(original) === category) return original;
  return category === "PIANO" ? "PIANO" : category === "GUITAR" ? "ACOUSTIC_GUITAR" : "OTHER";
}

export const CATEGORY_OPTIONS: { value: VideoCategory; label: string }[] = [
  { value: "PIANO", label: "🎹 Piano" },
  { value: "GUITAR", label: "🎸 Guitar" },
  { value: "OTHER", label: "🎵 Other" },
];
