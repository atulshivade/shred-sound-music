import { eq } from "drizzle-orm";
import { db } from "@/db";
import { challengeTargets, users, type Instrument, type UserRole } from "@/db/schema";
import { isChallengeOpen } from "@/lib/gamification";

/**
 * Who a challenge is addressed to. Teachers can target everyone, one
 * instrument family, or a hand-picked list of students; the hidden SHOWCASE
 * challenge is never offered to anybody.
 */

export type ChallengeAudience = {
  instrument: Instrument | null;
  targetedChallengeIds: ReadonlySet<string>;
};

const FAMILIES: Partial<Record<Instrument, string>> = {
  ACOUSTIC_GUITAR: "guitar",
  ELECTRIC_GUITAR: "guitar",
  BASS_GUITAR: "guitar",
  PIANO: "keys",
  KEYBOARD: "keys",
  SYNTHESIZER: "keys",
};

function family(i: Instrument): string {
  return FAMILIES[i] ?? i;
}

export function canSeeChallenge(
  c: {
    id: string;
    challengeType: string;
    targetMode: string;
    instrumentFocus: Instrument | null;
  },
  audience: ChallengeAudience,
): boolean {
  if (c.challengeType === "SHOWCASE") return false;
  if (c.targetMode === "SELECTED") return audience.targetedChallengeIds.has(c.id);
  if (c.targetMode === "INSTRUMENT" && c.instrumentFocus) {
    return audience.instrument !== null && family(audience.instrument) === family(c.instrumentFocus);
  }
  return true;
}

export async function getChallengeAudience(userId: string): Promise<ChallengeAudience> {
  const [[profile], targets] = await Promise.all([
    db
      .select({ instrument: users.primaryInstrument })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1),
    db
      .select({ challengeId: challengeTargets.challengeId })
      .from(challengeTargets)
      .where(eq(challengeTargets.studentId, userId)),
  ]);
  return {
    instrument: profile?.instrument ?? null,
    targetedChallengeIds: new Set(targets.map((t) => t.challengeId)),
  };
}

type VisibleChallenge = Parameters<typeof canSeeChallenge>[0] & Parameters<typeof isChallengeOpen>[0];

/** Open challenges addressed to this viewer; teachers previewing the app see all of them. */
export async function openChallengesFor<T extends VisibleChallenge>(
  viewer: { id: string; role: UserRole },
  list: readonly T[],
): Promise<T[]> {
  const open = list.filter((c) => isChallengeOpen(c) && c.challengeType !== "SHOWCASE");
  if (viewer.role === "ADMIN" || open.length === 0) return open;
  const audience = await getChallengeAudience(viewer.id);
  return open.filter((c) => canSeeChallenge(c, audience));
}
