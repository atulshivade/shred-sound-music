/**
 * Idempotent schema-bootstrap statements.
 *
 * Every statement in this list is safe to run on a fresh DB AND on a DB
 * that's already had earlier versions of itself applied:
 *   - `CREATE TYPE … IF NOT EXISTS`     → wrapped in DO/EXCEPTION blocks
 *   - `CREATE TABLE IF NOT EXISTS …`
 *   - `ALTER TYPE … ADD VALUE IF NOT EXISTS …` (Postgres 12+, PGlite 16)
 *   - `ALTER TABLE … ADD CONSTRAINT …`  → wrapped in DO/EXCEPTION blocks
 *   - `CREATE INDEX IF NOT EXISTS …`
 *
 * These statements are the canonical source for:
 *   1. `src/app/api/admin/dbinit/route.ts` — the one-shot admin endpoint
 *      operators hit to bring a fresh managed Postgres (Neon / Supabase /
 *      RDS / self-hosted) up to spec.
 *   2. `src/instrumentation.ts` — auto-heals on cold start so adding a new
 *      enum value or column to the live deploy never requires manual SQL.
 *
 * If you add a new enum value or column, append the corresponding
 * `ALTER TYPE … ADD VALUE IF NOT EXISTS` / `ALTER TABLE … ADD COLUMN
 * IF NOT EXISTS` line below — the next deploy will pick it up
 * transparently without any operator action.
 */
import { sql } from "drizzle-orm";

export const SCHEMA_STATEMENTS: readonly string[] = [
  // Enums
  `DO $$ BEGIN
     CREATE TYPE "public"."challenge_status" AS ENUM('DRAFT','ACTIVE','CLOSED','ARCHIVED');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."instrument" AS ENUM('ACOUSTIC_GUITAR','ELECTRIC_GUITAR','BASS_GUITAR','KEYBOARD','PIANO','SYNTHESIZER','DRUMS','VOCALS','VIOLIN','FLUTE','SAXOPHONE','OTHER');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."performance_status" AS ENUM('PENDING','PUBLISHED','REJECTED');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."skill_level" AS ENUM('BEGINNER','INTERMEDIATE','ADVANCED','PRO');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."user_role" AS ENUM('ADMIN','STUDENT');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."video_provider" AS ENUM('LOCAL','BUNNY','VIMEO','CLOUDINARY','EMBED');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."test_run_kind" AS ENUM('SMOKE','FULL_E2E','RETEST');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."test_run_status" AS ENUM('QUEUED','RUNNING','PASSED','FAILED','TIMED_OUT');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."test_case_status" AS ENUM('PENDING','RUNNING','PASSED','FAILED','SKIPPED');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     CREATE TYPE "public"."service_notice_audience" AS ENUM('ALL','STUDENT','ADMIN');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  // For DBs initialised before CLOUDINARY was added, top up the enum.
  // ADD VALUE IF NOT EXISTS is idempotent (Postgres 12+, PGlite 16).
  `ALTER TYPE "public"."video_provider" ADD VALUE IF NOT EXISTS 'CLOUDINARY' BEFORE 'EMBED'`,

  // Tables
  `CREATE TABLE IF NOT EXISTS "user" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "name" text,
     "email" text NOT NULL,
     "emailVerified" timestamp,
     "image" text,
     "password_hash" text,
     "role" "user_role" DEFAULT 'STUDENT' NOT NULL,
     "primary_instrument" "instrument",
     "skill_level" "skill_level",
     "bio" text,
     "points" integer DEFAULT 0 NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "account" (
     "userId" uuid NOT NULL,
     "type" text NOT NULL,
     "provider" text NOT NULL,
     "providerAccountId" text NOT NULL,
     "refresh_token" text,
     "access_token" text,
     "expires_at" integer,
     "token_type" text,
     "scope" text,
     "id_token" text,
     "session_state" text,
     CONSTRAINT "account_provider_providerAccountId_pk" PRIMARY KEY("provider","providerAccountId")
   )`,
  `CREATE TABLE IF NOT EXISTS "session" (
     "sessionToken" text PRIMARY KEY NOT NULL,
     "userId" uuid NOT NULL,
     "expires" timestamp NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "verificationToken" (
     "identifier" text NOT NULL,
     "token" text NOT NULL,
     "expires" timestamp NOT NULL,
     CONSTRAINT "verificationToken_identifier_token_pk" PRIMARY KEY("identifier","token")
   )`,
  `CREATE TABLE IF NOT EXISTS "challenge" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "title" text NOT NULL,
     "description" text NOT NULL,
     "cover_image_url" text,
     "deadline" timestamp NOT NULL,
     "status" "challenge_status" DEFAULT 'ACTIVE' NOT NULL,
     "points" integer DEFAULT 100 NOT NULL,
     "instrument_focus" "instrument",
     "skill_level_target" "skill_level",
     "created_by_id" uuid NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     "updated_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "performance" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "challenge_id" uuid NOT NULL,
     "student_id" uuid NOT NULL,
     "title" text,
     "caption" text,
     "instrument" "instrument" NOT NULL,
     "skill_level" "skill_level" NOT NULL,
     "video_provider" "video_provider" DEFAULT 'LOCAL' NOT NULL,
     "video_url" text NOT NULL,
     "video_external_id" text,
     "video_duration_seconds" integer,
     "thumbnail_url" text,
     "status" "performance_status" DEFAULT 'PENDING' NOT NULL,
     "is_verified" boolean DEFAULT false NOT NULL,
     "is_best_performer" boolean DEFAULT false NOT NULL,
     "likes_count" integer DEFAULT 0 NOT NULL,
     "submitted_at" timestamp DEFAULT now() NOT NULL
   )`,
  // Existing databases keep their rows unchanged; only future submissions
  // inherit the approval-first default.
  `DO $$ BEGIN
     ALTER TABLE "performance" ALTER COLUMN "status" SET DEFAULT 'PENDING';
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE TABLE IF NOT EXISTS "feedback" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "performance_id" uuid NOT NULL,
     "teacher_id" uuid NOT NULL,
     "note" text NOT NULL,
     "timestamp_sec" integer,
     "rhythm_score" integer,
     "technique_score" integer,
     "musicality_score" integer,
     "is_private" boolean DEFAULT true NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "performance_like" (
     "performance_id" uuid NOT NULL,
     "user_id" uuid NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     CONSTRAINT "performance_like_performance_id_user_id_pk" PRIMARY KEY("performance_id","user_id")
   )`,
  `CREATE TABLE IF NOT EXISTS "top_performer" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "performance_id" uuid NOT NULL,
     "challenge_id" uuid NOT NULL,
     "selected_by_id" uuid NOT NULL,
     "reason" text,
     "period" text DEFAULT 'CHALLENGE' NOT NULL,
     "selected_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "test_run" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "kind" "test_run_kind" NOT NULL,
     "status" "test_run_status" DEFAULT 'QUEUED' NOT NULL,
     "triggered_by_id" uuid NOT NULL,
     "parent_run_id" uuid,
     "base_url" text NOT NULL,
     "github_run_url" text,
     "passed_count" integer DEFAULT 0 NOT NULL,
     "failed_count" integer DEFAULT 0 NOT NULL,
     "skipped_count" integer DEFAULT 0 NOT NULL,
     "error_message" text,
     "started_at" timestamp,
     "finished_at" timestamp,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "test_case_result" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "run_id" uuid NOT NULL,
     "slug" text NOT NULL,
     "title" text NOT NULL,
     "status" "test_case_status" DEFAULT 'PENDING' NOT NULL,
     "project_name" text,
     "duration_ms" integer,
     "public_summary" text,
     "admin_detail" text,
     "finished_at" timestamp
   )`,
  `CREATE TABLE IF NOT EXISTS "service_notice" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "run_id" uuid,
     "audience" "service_notice_audience" DEFAULT 'ALL' NOT NULL,
     "public_message" text NOT NULL,
     "admin_detail" text,
     "is_active" boolean DEFAULT true NOT NULL,
     "created_by_id" uuid NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     "ends_at" timestamp
   )`,

  // Foreign keys (idempotent — wrap each in DO with EXCEPTION on duplicate_object)
  `DO $$ BEGIN
     ALTER TABLE "account" ADD CONSTRAINT "account_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "session" ADD CONSTRAINT "session_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "challenge" ADD CONSTRAINT "challenge_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance" ADD CONSTRAINT "performance_challenge_id_challenge_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenge"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance" ADD CONSTRAINT "performance_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "feedback" ADD CONSTRAINT "feedback_performance_id_performance_id_fk" FOREIGN KEY ("performance_id") REFERENCES "public"."performance"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "feedback" ADD CONSTRAINT "feedback_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance_like" ADD CONSTRAINT "performance_like_performance_id_performance_id_fk" FOREIGN KEY ("performance_id") REFERENCES "public"."performance"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance_like" ADD CONSTRAINT "performance_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "top_performer" ADD CONSTRAINT "top_performer_performance_id_performance_id_fk" FOREIGN KEY ("performance_id") REFERENCES "public"."performance"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "top_performer" ADD CONSTRAINT "top_performer_challenge_id_challenge_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenge"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "top_performer" ADD CONSTRAINT "top_performer_selected_by_id_user_id_fk" FOREIGN KEY ("selected_by_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "test_run" ADD CONSTRAINT "test_run_triggered_by_id_user_id_fk" FOREIGN KEY ("triggered_by_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "test_case_result" ADD CONSTRAINT "test_case_result_run_id_test_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."test_run"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "service_notice" ADD CONSTRAINT "service_notice_run_id_test_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."test_run"("id") ON DELETE set null;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "service_notice" ADD CONSTRAINT "service_notice_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  // Indexes
  `CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique" ON "user" USING btree ("email")`,
  `CREATE INDEX IF NOT EXISTS "challenge_status_idx" ON "challenge" USING btree ("status")`,
  `CREATE INDEX IF NOT EXISTS "challenge_deadline_idx" ON "challenge" USING btree ("deadline")`,
  `CREATE INDEX IF NOT EXISTS "challenge_instrument_idx" ON "challenge" USING btree ("instrument_focus")`,
  `CREATE INDEX IF NOT EXISTS "performance_challenge_idx" ON "performance" USING btree ("challenge_id")`,
  `CREATE INDEX IF NOT EXISTS "performance_student_idx" ON "performance" USING btree ("student_id")`,
  `CREATE INDEX IF NOT EXISTS "performance_instrument_idx" ON "performance" USING btree ("instrument")`,
  `CREATE INDEX IF NOT EXISTS "performance_skill_idx" ON "performance" USING btree ("skill_level")`,
  `CREATE INDEX IF NOT EXISTS "performance_status_idx" ON "performance" USING btree ("status")`,
  `CREATE INDEX IF NOT EXISTS "performance_best_idx" ON "performance" USING btree ("is_best_performer")`,
  `CREATE INDEX IF NOT EXISTS "feedback_performance_idx" ON "feedback" USING btree ("performance_id")`,
  `CREATE INDEX IF NOT EXISTS "feedback_teacher_idx" ON "feedback" USING btree ("teacher_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "top_performer_performance_unique" ON "top_performer" USING btree ("performance_id")`,
  `CREATE INDEX IF NOT EXISTS "top_performer_challenge_idx" ON "top_performer" USING btree ("challenge_id")`,
  `CREATE INDEX IF NOT EXISTS "test_run_status_created_idx" ON "test_run" USING btree ("status","created_at")`,
  `CREATE INDEX IF NOT EXISTS "test_run_triggered_by_idx" ON "test_run" USING btree ("triggered_by_id")`,
  `CREATE INDEX IF NOT EXISTS "test_case_result_run_idx" ON "test_case_result" USING btree ("run_id")`,
  `CREATE INDEX IF NOT EXISTS "test_case_result_status_idx" ON "test_case_result" USING btree ("status")`,
  `CREATE INDEX IF NOT EXISTS "service_notice_active_idx" ON "service_notice" USING btree ("is_active","audience")`,

  // Reactions and the XP ledger (migration 0003_gamification).
  `DO $$ BEGIN
     CREATE TYPE "public"."reaction_kind" AS ENUM('CLAP','SHRED');
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE TABLE IF NOT EXISTS "performance_reaction" (
     "performance_id" uuid NOT NULL,
     "user_id" uuid NOT NULL,
     "kind" "reaction_kind" NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     CONSTRAINT "performance_reaction_performance_id_user_id_kind_pk" PRIMARY KEY("performance_id","user_id","kind")
   )`,
  `CREATE TABLE IF NOT EXISTS "xp_event" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "user_id" uuid NOT NULL,
     "source_key" text NOT NULL,
     "amount" integer NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `DO $$ BEGIN
     ALTER TABLE "performance_reaction" ADD CONSTRAINT "performance_reaction_performance_id_performance_id_fk" FOREIGN KEY ("performance_id") REFERENCES "public"."performance"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance_reaction" ADD CONSTRAINT "performance_reaction_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "xp_event" ADD CONSTRAINT "xp_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE INDEX IF NOT EXISTS "performance_reaction_performance_idx" ON "performance_reaction" USING btree ("performance_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "xp_event_user_source_unique" ON "xp_event" USING btree ("user_id","source_key")`,
  `CREATE INDEX IF NOT EXISTS "xp_event_user_idx" ON "xp_event" USING btree ("user_id")`,

  // Teacher portal (migration 0004_teacher_portal).
  `ALTER TYPE "public"."challenge_status" ADD VALUE IF NOT EXISTS 'PAUSED' BEFORE 'CLOSED'`,
  `ALTER TABLE "challenge" ADD COLUMN IF NOT EXISTS "challenge_type" text DEFAULT 'PERFORMANCE' NOT NULL`,
  `ALTER TABLE "challenge" ADD COLUMN IF NOT EXISTS "starts_at" timestamp`,
  `ALTER TABLE "challenge" ADD COLUMN IF NOT EXISTS "target_mode" text DEFAULT 'ALL' NOT NULL`,
  `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "house" text`,
  `ALTER TABLE "xp_event" ADD COLUMN IF NOT EXISTS "reason" text`,
  `CREATE TABLE IF NOT EXISTS "challenge_target" (
     "challenge_id" uuid NOT NULL,
     "student_id" uuid NOT NULL,
     CONSTRAINT "challenge_target_challenge_id_student_id_pk" PRIMARY KEY("challenge_id","student_id")
   )`,
  `CREATE TABLE IF NOT EXISTS "homework_assignment" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "student_id" uuid NOT NULL,
     "teacher_id" uuid NOT NULL,
     "title" text NOT NULL,
     "instructions" text,
     "due_at" timestamp,
     "completed_at" timestamp,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "lesson" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "title" text NOT NULL,
     "description" text,
     "category" text NOT NULL,
     "level" text DEFAULT 'BEGINNER' NOT NULL,
     "song_category" text,
     "access" text DEFAULT 'FREE' NOT NULL,
     "video_provider" "video_provider" NOT NULL,
     "video_url" text NOT NULL,
     "video_external_id" text,
     "video_duration_seconds" integer,
     "thumbnail_url" text,
     "notes_url" text,
     "created_by_id" uuid NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "student_feedback" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "student_id" uuid NOT NULL,
     "teacher_id" uuid NOT NULL,
     "note" text NOT NULL,
     "points" integer DEFAULT 0 NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `DO $$ BEGIN
     ALTER TABLE "challenge_target" ADD CONSTRAINT "challenge_target_challenge_id_challenge_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenge"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "challenge_target" ADD CONSTRAINT "challenge_target_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "homework_assignment" ADD CONSTRAINT "homework_assignment_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "homework_assignment" ADD CONSTRAINT "homework_assignment_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "lesson" ADD CONSTRAINT "lesson_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "student_feedback" ADD CONSTRAINT "student_feedback_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "student_feedback" ADD CONSTRAINT "student_feedback_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE restrict;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE INDEX IF NOT EXISTS "challenge_target_student_idx" ON "challenge_target" USING btree ("student_id")`,
  `CREATE INDEX IF NOT EXISTS "homework_assignment_student_idx" ON "homework_assignment" USING btree ("student_id")`,
  `CREATE INDEX IF NOT EXISTS "lesson_category_level_idx" ON "lesson" USING btree ("category","level")`,
  `CREATE INDEX IF NOT EXISTS "student_feedback_student_idx" ON "student_feedback" USING btree ("student_id")`,
  `CREATE INDEX IF NOT EXISTS "student_feedback_created_idx" ON "student_feedback" USING btree ("created_at")`,

  // Video comments (migration 0005_comments).
  `CREATE TABLE IF NOT EXISTS "performance_comment" (
     "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     "performance_id" uuid NOT NULL,
     "user_id" uuid NOT NULL,
     "body" text NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,
  `DO $$ BEGIN
     ALTER TABLE "performance_comment" ADD CONSTRAINT "performance_comment_performance_id_performance_id_fk" FOREIGN KEY ("performance_id") REFERENCES "public"."performance"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
     ALTER TABLE "performance_comment" ADD CONSTRAINT "performance_comment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade;
   EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE INDEX IF NOT EXISTS "performance_comment_performance_idx" ON "performance_comment" USING btree ("performance_id","created_at")`,
  `CREATE INDEX IF NOT EXISTS "performance_comment_user_idx" ON "performance_comment" USING btree ("user_id","created_at")`,

  // Bookkeeping table for the cold-start fast path. See `applySchemaBootstrap`.
  `CREATE TABLE IF NOT EXISTS "schema_state" (
     "key" text PRIMARY KEY NOT NULL,
     "value" text NOT NULL,
     "applied_at" timestamp DEFAULT now() NOT NULL
   )`,
];

/** Minimal shape required for execution — keeps this module free of a hard
 * dependency on the concrete Drizzle client type so it can be reused by
 * the dbinit route, the instrumentation hook, and the tests. Both the
 * `postgres-js` and the `pglite` Drizzle adapters satisfy this. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExecCapable = { execute: (query: any) => any };

const FINGERPRINT_KEY = "schema_fingerprint";

/**
 * Stable fingerprint of `SCHEMA_STATEMENTS`. Changing, adding or removing any
 * statement changes the digest, which is what makes the cold-start fast path
 * safe: a deploy that alters the schema will not match the value stored in
 * the database and therefore re-applies the full statement list.
 *
 * FNV-1a over the joined statements — we need a cheap, dependency-free,
 * deterministic digest, not a cryptographic one.
 */
export const SCHEMA_FINGERPRINT: string = (() => {
  const source = SCHEMA_STATEMENTS.join("\u0000");
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${SCHEMA_STATEMENTS.length}-${hash.toString(16).padStart(8, "0")}`;
})();

/**
 * Applies every statement in `SCHEMA_STATEMENTS` to the given DB handle.
 *
 * Returns the count of statements run on success. Throws on the first SQL
 * error so the caller can decide how to surface it (the dbinit route
 * returns 500 + JSON; the instrumentation hook logs + suppresses).
 */
export async function applySchemaBootstrap(db: ExecCapable): Promise<number> {
  for (const stmt of SCHEMA_STATEMENTS) {
    await db.execute(sql.raw(stmt));
  }
  await db.execute(
    sql`INSERT INTO "schema_state" ("key", "value", "applied_at")
        VALUES (${FINGERPRINT_KEY}, ${SCHEMA_FINGERPRINT}, now())
        ON CONFLICT ("key") DO UPDATE
          SET "value" = EXCLUDED."value", "applied_at" = EXCLUDED."applied_at"`,
  );
  return SCHEMA_STATEMENTS.length;
}

/**
 * Cold-start entry point. Applying the full statement list costs one network
 * round trip *per statement*, which on a managed Postgres adds seconds to
 * every cold start even though the work is almost always a no-op. So we first
 * ask the database, in a single round trip, whether it already carries this
 * exact schema fingerprint and skip the rest when it does.
 *
 * The lookup deliberately tolerates any error — a missing `schema_state`
 * table (fresh database, or one bootstrapped before this table existed) just
 * means "not applied yet", which is the correct and safe conclusion.
 */
export async function ensureSchemaBootstrap(
  db: ExecCapable,
): Promise<{ applied: boolean; statements: number }> {
  try {
    const rows = await db.execute(
      sql`SELECT "value" FROM "schema_state" WHERE "key" = ${FINGERPRINT_KEY}`,
    );
    const value = readFingerprint(rows);
    if (value === SCHEMA_FINGERPRINT) return { applied: false, statements: 0 };
  } catch {
    // Fall through to the full bootstrap.
  }
  const statements = await applySchemaBootstrap(db);
  return { applied: true, statements };
}

/**
 * Normalises the result shape across drivers: `postgres-js` resolves to a
 * row array, `pglite` resolves to `{ rows: [...] }`.
 */
function readFingerprint(result: unknown): string | undefined {
  const rows = Array.isArray(result)
    ? result
    : (result as { rows?: unknown[] } | null)?.rows;
  const first = rows?.[0] as { value?: unknown } | undefined;
  return typeof first?.value === "string" ? first.value : undefined;
}
