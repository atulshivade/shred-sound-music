import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, xpEvents } from "@/db/schema";

/**
 * Record an XP event once per `sourceKey`. Returns false when the event was
 * already recorded, so repeated clicks can never award XP twice.
 *
 * Lives outside the server-action modules on purpose: exporting it from a
 * `"use server"` file would make it callable from any browser.
 */
export async function awardXp(
  userId: string,
  sourceKey: string,
  amount: number,
  reason: string | null = null,
) {
  const inserted = await db
    .insert(xpEvents)
    .values({ userId, sourceKey, amount, reason })
    .onConflictDoNothing()
    .returning({ id: xpEvents.id });
  if (inserted.length === 0) return false;
  if (amount !== 0) {
    await db
      .update(users)
      .set({ points: sql`GREATEST(${users.points} + ${amount}, 0)` })
      .where(eq(users.id, userId));
  }
  return true;
}
