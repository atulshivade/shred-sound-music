"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  challengeTargets,
  challenges,
  feedback,
  homeworkAssignments,
  lessons,
  performances,
  studentFeedback,
  users,
  type House,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { classifyActionFailure } from "@/lib/action-errors";
import { CACHE_TAGS } from "@/lib/queries";
import { awardXp } from "@/lib/xp";
import {
  assignHomeworkSchema,
  awardPointsSchema,
  createChallengeSchema,
  createLessonSchema,
  homeworkStatusSchema,
  reviewPerformanceSchema,
  setChallengeStatusSchema,
  studentFeedbackSchema,
  teacherUploadSchema,
  updateStudentSchema,
} from "@/lib/validators";

/**
 * Server actions behind the teacher portal. Every action re-checks the
 * teacher role itself: the admin layout guard only protects page renders,
 * while actions are reachable by any POST.
 */

export type TeacherActionResult = { ok: true; message?: string } | { ok: false; error: string };

const YEAR_MS = 365 * 86_400_000;

function fail(err: unknown, context: string): { ok: false; error: string } {
  if (err instanceof Error && err.message.startsWith("Forbidden")) {
    return { ok: false, error: "Only teachers can do that" };
  }
  console.error(`[teacher-action:${context}] failed`, err);
  return classifyActionFailure(err);
}

function invalid(issues: { message: string }[]): { ok: false; error: string } {
  return { ok: false, error: issues.map((i) => i.message).join("; ") };
}

function refreshTeacher() {
  revalidatePath("/admin", "layout");
}

async function requireStudent(studentId: string) {
  const [row] = await db
    .select({ id: users.id, skillLevel: users.skillLevel, name: users.name })
    .from(users)
    .where(and(eq(users.id, studentId), eq(users.role, "STUDENT")))
    .limit(1);
  return row ?? null;
}

/* ------------------------------ Challenges ------------------------------ */

export async function createChallengeAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = createChallengeSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const d = parsed.data;

    let targetIds: string[] = [];
    if (d.targetMode === "SELECTED") {
      const found = await db
        .select({ id: users.id })
        .from(users)
        .where(and(inArray(users.id, d.targetStudentIds), eq(users.role, "STUDENT")));
      targetIds = found.map((f) => f.id);
      if (targetIds.length === 0) return { ok: false, error: "Select at least one student" };
    }

    const startsAt = d.startsAt && d.startsAt.getTime() > Date.now() ? d.startsAt : null;
    const deadline = d.deadline ?? new Date((startsAt ?? new Date()).getTime() + YEAR_MS);

    const [created] = await db
      .insert(challenges)
      .values({
        title: d.title,
        description: d.description,
        deadline,
        startsAt,
        points: d.points,
        coverImageUrl: d.coverImageUrl || null,
        instrumentFocus: d.instrumentFocus ?? null,
        skillLevelTarget: d.skillLevelTarget ?? null,
        challengeType: d.challengeType,
        targetMode: d.targetMode,
        createdById: session.user.id,
        status: d.status,
      })
      .returning({ id: challenges.id });

    if (targetIds.length > 0) {
      await db
        .insert(challengeTargets)
        .values(targetIds.map((studentId) => ({ challengeId: created.id, studentId })));
    }

    updateTag(CACHE_TAGS.challenges);
    revalidatePath("/challenges");
    revalidatePath("/feed");
    refreshTeacher();
    return {
      ok: true,
      message: d.status === "DRAFT" ? "Draft saved" : "Challenge published",
    };
  } catch (err) {
    return fail(err, "createChallenge");
  }
}

export async function setChallengeStatusAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    const parsed = setChallengeStatusSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const updated = await db
      .update(challenges)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(challenges.id, parsed.data.challengeId))
      .returning({ id: challenges.id });
    if (updated.length === 0) return { ok: false, error: "Challenge not found" };

    updateTag(CACHE_TAGS.challenges);
    revalidatePath("/challenges");
    revalidatePath("/feed");
    refreshTeacher();
    const verb = { ACTIVE: "is live", PAUSED: "paused", CLOSED: "ended" }[parsed.data.status];
    return { ok: true, message: `Challenge ${verb}` };
  } catch (err) {
    return fail(err, "setChallengeStatus");
  }
}

/**
 * Deleting a challenge would cascade-delete every student video submitted to
 * it, so a challenge with submissions is archived instead.
 */
export async function deleteChallengeAction(challengeId: string): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    if (typeof challengeId !== "string" || challengeId.length < 8) {
      return { ok: false, error: "Invalid challenge" };
    }
    const [{ submissions }] = await db
      .select({ submissions: count() })
      .from(performances)
      .where(eq(performances.challengeId, challengeId));

    let message: string;
    if (Number(submissions) > 0) {
      await db
        .update(challenges)
        .set({ status: "ARCHIVED", updatedAt: new Date() })
        .where(eq(challenges.id, challengeId));
      message = `Archived — kept the ${submissions} student video${Number(submissions) === 1 ? "" : "s"}`;
    } else {
      await db.delete(challenges).where(eq(challenges.id, challengeId));
      message = "Challenge deleted";
    }

    updateTag(CACHE_TAGS.challenges);
    revalidatePath("/challenges");
    revalidatePath("/feed");
    refreshTeacher();
    return { ok: true, message };
  } catch (err) {
    return fail(err, "deleteChallenge");
  }
}

/* ------------------------------ Students ------------------------------ */

export async function awardPointsAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    const parsed = awardPointsSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const student = await requireStudent(parsed.data.studentId);
    if (!student) return { ok: false, error: "Student not found" };

    await awardXp(
      student.id,
      `teacher-award:${randomUUID()}`,
      parsed.data.amount,
      parsed.data.reason || "Teacher award",
    );
    revalidatePath("/profile");
    refreshTeacher();
    return { ok: true, message: `+${parsed.data.amount} points for ${student.name ?? "the student"}` };
  } catch (err) {
    return fail(err, "awardPoints");
  }
}

export async function giveStudentFeedbackAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = studentFeedbackSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const student = await requireStudent(parsed.data.studentId);
    if (!student) return { ok: false, error: "Student not found" };

    const [row] = await db
      .insert(studentFeedback)
      .values({
        studentId: student.id,
        teacherId: session.user.id,
        note: parsed.data.note,
        points: parsed.data.points,
      })
      .returning({ id: studentFeedback.id });
    if (parsed.data.points > 0) {
      await awardXp(student.id, `feedback:${row.id}`, parsed.data.points, "Teacher feedback");
    }
    revalidatePath("/feed");
    revalidatePath("/profile");
    refreshTeacher();
    return { ok: true, message: "Feedback sent" };
  } catch (err) {
    return fail(err, "giveStudentFeedback");
  }
}

export async function assignHomeworkAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = assignHomeworkSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const student = await requireStudent(parsed.data.studentId);
    if (!student) return { ok: false, error: "Student not found" };

    await db.insert(homeworkAssignments).values({
      studentId: student.id,
      teacherId: session.user.id,
      title: parsed.data.title,
      instructions: parsed.data.instructions || null,
      dueAt: parsed.data.dueAt ?? null,
    });
    revalidatePath("/learn");
    refreshTeacher();
    return { ok: true, message: "Homework assigned" };
  } catch (err) {
    return fail(err, "assignHomework");
  }
}

export async function setHomeworkStatusAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    const parsed = homeworkStatusSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const updated = await db
      .update(homeworkAssignments)
      .set({ completedAt: parsed.data.completed ? new Date() : null })
      .where(eq(homeworkAssignments.id, parsed.data.homeworkId))
      .returning({ id: homeworkAssignments.id });
    if (updated.length === 0) return { ok: false, error: "Homework not found" };
    revalidatePath("/learn");
    refreshTeacher();
    return { ok: true, message: parsed.data.completed ? "Marked as done" : "Marked as not done" };
  } catch (err) {
    return fail(err, "setHomeworkStatus");
  }
}

export async function updateStudentAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    const parsed = updateStudentSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const updated = await db
      .update(users)
      .set({
        name: parsed.data.name,
        primaryInstrument: parsed.data.primaryInstrument,
        skillLevel: parsed.data.skillLevel,
        house: parsed.data.house,
      })
      .where(and(eq(users.id, parsed.data.studentId), eq(users.role, "STUDENT")))
      .returning({ id: users.id });
    if (updated.length === 0) return { ok: false, error: "Student not found" };
    refreshTeacher();
    return { ok: true, message: "Student details saved" };
  } catch (err) {
    return fail(err, "updateStudent");
  }
}

/** Spreads students without a house across the four houses, smallest house first. */
export async function assignHousesAction(): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    const houses: House[] = ["MELODY", "RHYTHM", "HARMONY", "TEMPO"];
    const students = await db
      .select({ id: users.id, house: users.house })
      .from(users)
      .where(eq(users.role, "STUDENT"));
    const sizes = new Map<House, number>(houses.map((h) => [h, 0]));
    for (const s of students) if (s.house) sizes.set(s.house, (sizes.get(s.house) ?? 0) + 1);

    const unassigned = students.filter((s) => !s.house);
    for (const s of unassigned) {
      const smallest = houses.reduce((a, b) => ((sizes.get(b) ?? 0) < (sizes.get(a) ?? 0) ? b : a));
      sizes.set(smallest, (sizes.get(smallest) ?? 0) + 1);
      await db
        .update(users)
        .set({ house: smallest })
        .where(and(eq(users.id, s.id), isNull(users.house)));
    }
    refreshTeacher();
    return { ok: true, message: `Placed ${unassigned.length} student${unassigned.length === 1 ? "" : "s"} in houses` };
  } catch (err) {
    return fail(err, "assignHouses");
  }
}

/* ------------------------------ Videos ------------------------------ */

export async function reviewPerformanceAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = reviewPerformanceSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const d = parsed.data;

    const updated = await db
      .update(performances)
      .set({
        title: d.title,
        caption: d.caption || null,
        instrument: d.instrument,
        status: d.decision === "APPROVE" ? "PUBLISHED" : "REJECTED",
      })
      .where(eq(performances.id, d.performanceId))
      .returning({ challengeId: performances.challengeId });
    if (updated.length === 0) return { ok: false, error: "Video not found" };

    if (d.note) {
      // Review notes are written for the student, so they are not private.
      await db.insert(feedback).values({
        performanceId: d.performanceId,
        teacherId: session.user.id,
        note: d.note,
        isPrivate: false,
      });
    }

    updateTag(CACHE_TAGS.performances);
    revalidatePath("/feed");
    revalidatePath(`/challenges/${updated[0].challengeId}`);
    refreshTeacher();
    return {
      ok: true,
      message: d.decision === "APPROVE" ? "Approved — the video is now live" : "Video rejected",
    };
  } catch (err) {
    return fail(err, "reviewPerformance");
  }
}

/** The hidden, never-open challenge that holds teacher showcase uploads. */
async function showcaseChallengeId(teacherId: string): Promise<string> {
  const [existing] = await db
    .select({ id: challenges.id })
    .from(challenges)
    .where(eq(challenges.challengeType, "SHOWCASE"))
    .limit(1);
  if (existing) return existing.id;
  const [created] = await db
    .insert(challenges)
    .values({
      title: "Teacher Showcase",
      description: "Performances shared by your teacher.",
      deadline: new Date(Date.now() + 10 * YEAR_MS),
      status: "ARCHIVED",
      points: 0,
      challengeType: "SHOWCASE",
      createdById: teacherId,
    })
    .returning({ id: challenges.id });
  return created.id;
}

export async function teacherUploadVideoAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = teacherUploadSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const d = parsed.data;
    const student = await requireStudent(d.studentId);
    if (!student) return { ok: false, error: "Student not found" };

    await db.insert(performances).values({
      challengeId: await showcaseChallengeId(session.user.id),
      studentId: student.id,
      title: d.title,
      caption: d.caption || null,
      instrument: d.instrument,
      skillLevel: student.skillLevel ?? "BEGINNER",
      videoProvider: d.videoProvider,
      videoUrl: d.videoUrl,
      videoExternalId: d.videoExternalId || null,
      videoDurationSeconds: d.videoDurationSeconds ?? null,
      thumbnailUrl: d.thumbnailUrl || null,
      // Uploaded by the teacher, so it is already reviewed.
      status: "PUBLISHED",
      isVerified: true,
    });

    updateTag(CACHE_TAGS.performances);
    revalidatePath("/feed");
    revalidatePath("/shorts");
    refreshTeacher();
    return { ok: true, message: "Video published to the feed" };
  } catch (err) {
    return fail(err, "teacherUploadVideo");
  }
}

/* ------------------------------ Lessons ------------------------------ */

export async function createLessonAction(raw: unknown): Promise<TeacherActionResult> {
  try {
    const session = await requireAdmin();
    const parsed = createLessonSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error.issues);
    const d = parsed.data;
    await db.insert(lessons).values({
      title: d.title,
      description: d.description || null,
      category: d.category,
      level: d.level,
      songCategory: d.songCategory ?? null,
      access: d.access,
      videoProvider: d.videoProvider,
      videoUrl: d.videoUrl,
      videoExternalId: d.videoExternalId || null,
      videoDurationSeconds: d.videoDurationSeconds ?? null,
      thumbnailUrl: d.thumbnailUrl || null,
      notesUrl: d.notesUrl || null,
      createdById: session.user.id,
    });
    revalidatePath("/learn");
    refreshTeacher();
    return { ok: true, message: "Lesson uploaded" };
  } catch (err) {
    return fail(err, "createLesson");
  }
}

export async function deleteLessonAction(lessonId: string): Promise<TeacherActionResult> {
  try {
    await requireAdmin();
    if (typeof lessonId !== "string" || lessonId.length < 8) {
      return { ok: false, error: "Invalid lesson" };
    }
    await db.delete(lessons).where(eq(lessons.id, lessonId));
    revalidatePath("/learn");
    refreshTeacher();
    return { ok: true, message: "Lesson removed" };
  } catch (err) {
    return fail(err, "deleteLesson");
  }
}
