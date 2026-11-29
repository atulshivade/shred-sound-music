import { unstable_cache } from "next/cache";
import { and, desc, eq, gt, gte, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, xpEvents, type House } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/queries";
import { HOUSES } from "@/lib/journey";

/**
 * Data behind the feed's House Championship banner: points per house plus the
 * student who earned the most this month / this year. Same for every viewer,
 * so it is cached like the other shared feed read models.
 */

const ORDER: House[] = ["MELODY", "RHYTHM", "HARMONY", "TEMPO"];

type Leader = { id: string; name: string; points: number } | null;

async function leaderSince(since: Date): Promise<Leader> {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      points: sql<number>`sum(${xpEvents.amount})::int`,
    })
    .from(xpEvents)
    .innerJoin(users, eq(users.id, xpEvents.userId))
    .where(and(eq(users.role, "STUDENT"), gte(xpEvents.createdAt, since), gt(xpEvents.amount, 0)))
    .groupBy(users.id, users.name)
    .orderBy(desc(sql`sum(${xpEvents.amount})`))
    .limit(1);
  return row ? { id: row.id, name: row.name ?? "Student", points: Number(row.points) } : null;
}

export const getHouseBoard = unstable_cache(
  async () => {
    const now = new Date();
    const [rows, month, year] = await Promise.all([
      db
        .select({
          house: users.house,
          points: sql<number>`coalesce(sum(${users.points}), 0)::int`,
          members: sql<number>`count(*)::int`,
        })
        .from(users)
        .where(and(eq(users.role, "STUDENT"), isNotNull(users.house)))
        .groupBy(users.house),
      leaderSince(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))),
      leaderSince(new Date(Date.UTC(now.getUTCFullYear(), 0, 1))),
    ]);
    const byHouse = new Map(rows.map((r) => [r.house, r]));
    const totals = ORDER.map((house) => ({
      house,
      name: HOUSES[house].name,
      points: Number(byHouse.get(house)?.points ?? 0),
      members: Number(byHouse.get(house)?.members ?? 0),
    }));
    const top = Math.max(0, ...totals.map((t) => t.points));
    return {
      houses: totals.map((t) => ({ ...t, pct: top === 0 ? 0 : Math.round((t.points / top) * 100) })),
      month,
      year,
      monthLabel: now.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
      yearLabel: String(now.getUTCFullYear()),
    };
  },
  ["house-board"],
  { tags: [CACHE_TAGS.performances], revalidate: 60 },
);

export type HouseBoard = Awaited<ReturnType<typeof getHouseBoard>>;

/** Top three students per house, for the "View All" page. */
export async function getHouseRosters() {
  const rows = await db
    .select({ id: users.id, name: users.name, house: users.house, points: users.points })
    .from(users)
    .where(and(eq(users.role, "STUDENT"), isNotNull(users.house)))
    .orderBy(desc(users.points));
  const out: Record<string, { id: string; name: string; points: number }[]> = {};
  for (const r of rows) {
    if (!r.house) continue;
    const list = (out[r.house] ??= []);
    if (list.length < 3) list.push({ id: r.id, name: r.name ?? "Student", points: r.points });
  }
  return out;
}

export async function getMyHouse(userId: string): Promise<House | null> {
  const [row] = await db.select({ house: users.house }).from(users).where(eq(users.id, userId)).limit(1);
  return row?.house ?? null;
}
