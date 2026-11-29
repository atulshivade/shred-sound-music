"use server";

import { and, asc, eq, gte, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { performanceComments, performances, users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/queries";

export type CommentView = {
  id: string;
  author: string;
  body: string;
  at: string;
  /** The viewer may remove it: their own, or any if they are a teacher. */
  canDelete: boolean;
};

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

const bodySchema = z.string().trim().min(1, "Write something first").max(200, "Keep it under 200 characters");
const MAX_PER_MINUTE = 5;

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] || "Student";
}

export async function listCommentsAction(performanceId: string): Promise<Result<{ comments: CommentView[] }>> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Sign in to see comments" };
    if (typeof performanceId !== "string" || performanceId.length < 8) return { ok: false, error: "Invalid video" };
    const rows = await db
      .select({
        id: performanceComments.id,
        body: performanceComments.body,
        createdAt: performanceComments.createdAt,
        userId: performanceComments.userId,
        name: users.name,
      })
      .from(performanceComments)
      .innerJoin(performances, eq(performances.id, performanceComments.performanceId))
      .innerJoin(users, eq(users.id, performanceComments.userId))
      .where(and(eq(performanceComments.performanceId, performanceId), eq(performances.status, "PUBLISHED")))
      .orderBy(asc(performanceComments.createdAt))
      .limit(200);
    const isTeacher = session.user.role === "ADMIN";
    return {
      ok: true,
      comments: rows.map((r) => ({
        id: r.id,
        author: firstName(r.name),
        body: r.body,
        at: r.createdAt.toISOString(),
        canDelete: isTeacher || r.userId === session.user.id,
      })),
    };
  } catch (err) {
    console.error("[comments] list failed", err);
    return { ok: false, error: "Could not load comments" };
  }
}

export async function addCommentAction(performanceId: string, body: string): Promise<Result<{ comment: CommentView; count: number }>> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Sign in to comment" };
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid comment" };
    if (typeof performanceId !== "string" || performanceId.length < 8) return { ok: false, error: "Invalid video" };

    const [perf] = await db
      .select({ status: performances.status })
      .from(performances)
      .where(eq(performances.id, performanceId))
      .limit(1);
    if (!perf) return { ok: false, error: "Video not found" };
    if (perf.status !== "PUBLISHED") return { ok: false, error: "Only approved videos can get comments" };

    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(performanceComments)
      .where(
        and(
          eq(performanceComments.userId, session.user.id),
          gte(performanceComments.createdAt, new Date(Date.now() - 60_000)),
        ),
      );
    if (Number(recent) >= MAX_PER_MINUTE) return { ok: false, error: "Slow down — try again in a minute" };

    const [row] = await db
      .insert(performanceComments)
      .values({ performanceId, userId: session.user.id, body: parsed.data })
      .returning();
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(performanceComments)
      .where(eq(performanceComments.performanceId, performanceId));
    updateTag(CACHE_TAGS.performances);
    return {
      ok: true,
      count: Number(count),
      comment: {
        id: row.id,
        author: firstName(session.user.name ?? null),
        body: row.body,
        at: row.createdAt.toISOString(),
        canDelete: true,
      },
    };
  } catch (err) {
    console.error("[comments] add failed", err);
    return { ok: false, error: "Could not post your comment" };
  }
}

export async function deleteCommentAction(commentId: string): Promise<Result<{ count: number }>> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Sign in first" };
    if (typeof commentId !== "string" || commentId.length < 8) return { ok: false, error: "Invalid comment" };
    const [row] = await db
      .select({ userId: performanceComments.userId, performanceId: performanceComments.performanceId })
      .from(performanceComments)
      .where(eq(performanceComments.id, commentId))
      .limit(1);
    if (!row) return { ok: false, error: "Comment not found" };
    if (row.userId !== session.user.id && session.user.role !== "ADMIN") {
      return { ok: false, error: "You can only delete your own comments" };
    }
    await db.delete(performanceComments).where(eq(performanceComments.id, commentId));
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(performanceComments)
      .where(eq(performanceComments.performanceId, row.performanceId));
    updateTag(CACHE_TAGS.performances);
    return { ok: true, count: Number(count) };
  } catch (err) {
    console.error("[comments] delete failed", err);
    return { ok: false, error: "Could not delete the comment" };
  }
}
