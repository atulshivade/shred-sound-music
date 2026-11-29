import {
  pgTable,
  text,
  timestamp,
  uuid,
  pgEnum,
  integer,
  boolean,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import type { AdapterAccountType } from "next-auth/adapters";

/* ------------------------------------------------------------------ */
/* Enums                                                              */
/* ------------------------------------------------------------------ */

// In the music portal, ADMIN is the Teacher persona — kept as ADMIN in the
// enum so role checks in `proxy.ts` / Auth.js stay stable; the UI labels it
// as "Teacher".
export const userRoleEnum = pgEnum("user_role", ["ADMIN", "STUDENT"]);

export const challengeStatusEnum = pgEnum("challenge_status", [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "CLOSED",
  "ARCHIVED",
]);

/*
 * The teacher-portal vocabularies below are stored as text and validated in
 * `validators.ts`, so adding a house or lesson category later never needs an
 * enum migration.
 */
export const HOUSE_VALUES = ["MELODY", "RHYTHM", "HARMONY", "TEMPO"] as const;
export type House = (typeof HOUSE_VALUES)[number];

/** SHOWCASE is the hidden challenge that holds teacher-uploaded student videos. */
export const CHALLENGE_TYPE_VALUES = [
  "PERFORMANCE",
  "VIDEO",
  "RECOGNITION",
  "AUDIO",
  "SHOWCASE",
] as const;
export type ChallengeType = (typeof CHALLENGE_TYPE_VALUES)[number];

export const CHALLENGE_TARGET_VALUES = ["ALL", "INSTRUMENT", "SELECTED"] as const;
export type ChallengeTarget = (typeof CHALLENGE_TARGET_VALUES)[number];

export const LESSON_CATEGORY_VALUES = [
  "PIANO",
  "GUITAR",
  "MUSIC_THEORY",
  "QUIZ",
  "EXTRA_KNOWLEDGE",
] as const;
export type LessonCategory = (typeof LESSON_CATEGORY_VALUES)[number];

export const LESSON_LEVEL_VALUES = [
  "BEGINNER",
  "BEGINNER_2",
  "INTERMEDIATE_1",
  "INTERMEDIATE_2",
  "ADVANCED_1",
  "ADVANCED_2",
] as const;
export type LessonLevel = (typeof LESSON_LEVEL_VALUES)[number];

export const SONG_CATEGORY_VALUES = ["KIDS", "BOLLYWOOD", "ENGLISH", "REGIONAL"] as const;
export type SongCategory = (typeof SONG_CATEGORY_VALUES)[number];

export const LESSON_ACCESS_VALUES = ["FREE", "PAID"] as const;
export type LessonAccess = (typeof LESSON_ACCESS_VALUES)[number];

export const instrumentEnum = pgEnum("instrument", [
  "ACOUSTIC_GUITAR",
  "ELECTRIC_GUITAR",
  "BASS_GUITAR",
  "KEYBOARD",
  "PIANO",
  "SYNTHESIZER",
  "DRUMS",
  "VOCALS",
  "VIOLIN",
  "FLUTE",
  "SAXOPHONE",
  "OTHER",
]);

export const skillLevelEnum = pgEnum("skill_level", [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "PRO",
]);

export const videoProviderEnum = pgEnum("video_provider", [
  "LOCAL",      // file in our own storage (dev)
  "BUNNY",      // Bunny.net Stream
  "VIMEO",      // Vimeo
  "CLOUDINARY", // Cloudinary — managed video pipeline w/ adaptive streaming
  "EMBED",      // generic external embed (YouTube, etc.)
]);

export const performanceStatusEnum = pgEnum("performance_status", [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
]);

export const testRunKindEnum = pgEnum("test_run_kind", [
  "SMOKE",
  "FULL_E2E",
  "RETEST",
]);

export const testRunStatusEnum = pgEnum("test_run_status", [
  "QUEUED",
  "RUNNING",
  "PASSED",
  "FAILED",
  "TIMED_OUT",
]);

export const testCaseStatusEnum = pgEnum("test_case_status", [
  "PENDING",
  "RUNNING",
  "PASSED",
  "FAILED",
  "SKIPPED",
]);

export const serviceNoticeAudienceEnum = pgEnum("service_notice_audience", [
  "ALL",
  "STUDENT",
  "ADMIN",
]);

/* ------------------------------------------------------------------ */
/* Auth.js core tables                                                */
/* (Required by @auth/drizzle-adapter — names matched to its defaults) */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "user",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name"),
    email: text("email").notNull(),
    emailVerified: timestamp("emailVerified", { mode: "date" }),
    image: text("image"),
    passwordHash: text("password_hash"),
    role: userRoleEnum("role").notNull().default("STUDENT"),
    // Music profile
    primaryInstrument: instrumentEnum("primary_instrument"),
    skillLevel: skillLevelEnum("skill_level"),
    bio: text("bio"),
    // Gamification
    points: integer("points").notNull().default(0),
    house: text("house").$type<House>(),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex("user_email_unique").on(t.email)],
);

export const accounts = pgTable(
  "account",
  {
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: uuid("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/* ------------------------------------------------------------------ */
/* Domain tables                                                       */
/* ------------------------------------------------------------------ */

/**
 * A challenge is a brief posted by a teacher: e.g. "Cover the riff in
 * Sweet Child O' Mine — under 90 seconds." Students submit performances
 * against it.
 */
export const challenges = pgTable(
  "challenge",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    coverImageUrl: text("cover_image_url"),
    deadline: timestamp("deadline", { mode: "date" }).notNull(),
    status: challengeStatusEnum("status").notNull().default("ACTIVE"),
    points: integer("points").notNull().default(100),
    // Optional brief constraints — UI uses these as filters / hints.
    instrumentFocus: instrumentEnum("instrument_focus"),
    skillLevelTarget: skillLevelEnum("skill_level_target"),
    challengeType: text("challenge_type")
      .$type<ChallengeType>()
      .notNull()
      .default("PERFORMANCE"),
    // Null = open as soon as it is ACTIVE.
    startsAt: timestamp("starts_at", { mode: "date" }),
    targetMode: text("target_mode")
      .$type<ChallengeTarget>()
      .notNull()
      .default("ALL"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("challenge_status_idx").on(t.status),
    index("challenge_deadline_idx").on(t.deadline),
    index("challenge_instrument_idx").on(t.instrumentFocus),
  ],
);

/** Students a SELECTED-mode challenge is addressed to. */
export const challengeTargets = pgTable(
  "challenge_target",
  {
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.challengeId, t.studentId] }),
    index("challenge_target_student_idx").on(t.studentId),
  ],
);

/**
 * A performance is a student's video submission for a challenge.
 * Always video-centric — `videoUrl` is the playable URL, while
 * `videoProvider` + `videoExternalId` let us swap delivery backends
 * (Bunny.net, Vimeo) without losing the row's identity.
 */
export const performances = pgTable(
  "performance",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    title: text("title"),
    caption: text("caption"),

    // Music tagging
    instrument: instrumentEnum("instrument").notNull(),
    skillLevel: skillLevelEnum("skill_level").notNull(),

    // Video delivery
    videoProvider: videoProviderEnum("video_provider").notNull().default("LOCAL"),
    videoUrl: text("video_url").notNull(), // playback URL (HLS/MP4/embed src)
    videoExternalId: text("video_external_id"), // provider-specific id (Bunny GUID, Vimeo id)
    videoDurationSeconds: integer("video_duration_seconds"),
    thumbnailUrl: text("thumbnail_url"),

    // Moderation + curation
    status: performanceStatusEnum("status").notNull().default("PENDING"),
    isVerified: boolean("is_verified").notNull().default(false), // teacher's quality stamp
    isBestPerformer: boolean("is_best_performer").notNull().default(false),

    likesCount: integer("likes_count").notNull().default(0),
    submittedAt: timestamp("submitted_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("performance_challenge_idx").on(t.challengeId),
    index("performance_student_idx").on(t.studentId),
    index("performance_instrument_idx").on(t.instrument),
    index("performance_skill_idx").on(t.skillLevel),
    index("performance_status_idx").on(t.status),
    index("performance_best_idx").on(t.isBestPerformer),
  ],
);

/**
 * Teacher feedback on a performance. Notes can be timestamped to a
 * specific moment in the video ("watch your wrist at 0:42"). Multi-axis
 * scoring captures the music-pedagogy criteria explicitly.
 */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    performanceId: uuid("performance_id")
      .notNull()
      .references(() => performances.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    note: text("note").notNull(),
    timestampSec: integer("timestamp_sec"), // null = general note, set = timestamped
    rhythmScore: integer("rhythm_score"), // 0-10
    techniqueScore: integer("technique_score"), // 0-10
    musicalityScore: integer("musicality_score"), // 0-10
    isPrivate: boolean("is_private").notNull().default(true), // private = teacher-only
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("feedback_performance_idx").on(t.performanceId),
    index("feedback_teacher_idx").on(t.teacherId),
  ],
);

/**
 * Curated "Best Performer" picks. Backed by a join table so we keep an
 * audit trail (who selected, when, why) and can run multiple selections
 * across periods (week / month / all-time).
 */
export const topPerformers = pgTable(
  "top_performer",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    performanceId: uuid("performance_id")
      .notNull()
      .references(() => performances.id, { onDelete: "cascade" }),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    selectedById: uuid("selected_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    reason: text("reason"),
    period: text("period").notNull().default("CHALLENGE"), // CHALLENGE | WEEK | MONTH | ALLTIME
    selectedAt: timestamp("selected_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    uniqueIndex("top_performer_performance_unique").on(t.performanceId),
    index("top_performer_challenge_idx").on(t.challengeId),
  ],
);

export const performanceLikes = pgTable(
  "performance_like",
  {
    performanceId: uuid("performance_id")
      .notNull()
      .references(() => performances.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [primaryKey({ columns: [t.performanceId, t.userId] })],
);

/**
 * Clap and Shred reactions. Hearts stay in `performance_like` because the
 * denormalised `likesCount` and existing rows depend on it.
 */
export const reactionKindEnum = pgEnum("reaction_kind", ["CLAP", "SHRED"]);

export const performanceReactions = pgTable(
  "performance_reaction",
  {
    performanceId: uuid("performance_id")
      .notNull()
      .references(() => performances.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: reactionKindEnum("kind").notNull(),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    primaryKey({ columns: [t.performanceId, t.userId, t.kind] }),
    index("performance_reaction_performance_idx").on(t.performanceId),
  ],
);

/** Short public comments on a published performance (first names only in the UI). */
export const performanceComments = pgTable(
  "performance_comment",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    performanceId: uuid("performance_id")
      .notNull()
      .references(() => performances.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("performance_comment_performance_idx").on(t.performanceId, t.createdAt),
    index("performance_comment_user_idx").on(t.userId, t.createdAt),
  ],
);

/**
 * Ledger of XP awards. `sourceKey` identifies what earned the XP (for
 * example `quiz:guess-1:2026-10-04`), and the unique index makes every award
 * claimable once, so replaying a request cannot inflate `users.points`.
 */
export const xpEvents = pgTable(
  "xp_event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceKey: text("source_key").notNull(),
    amount: integer("amount").notNull(),
    // Free-text reason for teacher-awarded points ("Great rhythm today").
    reason: text("reason"),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    uniqueIndex("xp_event_user_source_unique").on(t.userId, t.sourceKey),
    index("xp_event_user_idx").on(t.userId),
  ],
);

/**
 * General teacher feedback addressed to a student rather than to one video
 * (per-video notes stay in `feedback`). `points` > 0 is mirrored as an
 * `xp_event` keyed `feedback:<id>`.
 */
export const studentFeedback = pgTable(
  "student_feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    note: text("note").notNull(),
    points: integer("points").notNull().default(0),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("student_feedback_student_idx").on(t.studentId),
    index("student_feedback_created_idx").on(t.createdAt),
  ],
);

export const homeworkAssignments = pgTable(
  "homework_assignment",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    instructions: text("instructions"),
    dueAt: timestamp("due_at", { mode: "date" }),
    completedAt: timestamp("completed_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index("homework_assignment_student_idx").on(t.studentId)],
);

/** Teacher-uploaded lesson videos for the Learn hub. */
export const lessons = pgTable(
  "lesson",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").$type<LessonCategory>().notNull(),
    level: text("level").$type<LessonLevel>().notNull().default("BEGINNER"),
    songCategory: text("song_category").$type<SongCategory>(),
    access: text("access").$type<LessonAccess>().notNull().default("FREE"),
    videoProvider: videoProviderEnum("video_provider").notNull(),
    videoUrl: text("video_url").notNull(),
    videoExternalId: text("video_external_id"),
    videoDurationSeconds: integer("video_duration_seconds"),
    thumbnailUrl: text("thumbnail_url"),
    notesUrl: text("notes_url"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index("lesson_category_level_idx").on(t.category, t.level)],
);

/**
 * Persisted executions from the admin Test Agent. SMOKE runs execute safe
 * in-process diagnostics; FULL_E2E/RETEST runs are delegated to CI.
 */
export const testRuns = pgTable(
  "test_run",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: testRunKindEnum("kind").notNull(),
    status: testRunStatusEnum("status").notNull().default("QUEUED"),
    triggeredById: uuid("triggered_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    parentRunId: uuid("parent_run_id"),
    baseUrl: text("base_url").notNull(),
    githubRunUrl: text("github_run_url"),
    passedCount: integer("passed_count").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { mode: "date" }),
    finishedAt: timestamp("finished_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index("test_run_status_created_idx").on(t.status, t.createdAt),
    index("test_run_triggered_by_idx").on(t.triggeredById),
  ],
);

export const testCaseResults = pgTable(
  "test_case_result",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => testRuns.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    status: testCaseStatusEnum("status").notNull().default("PENDING"),
    projectName: text("project_name"),
    durationMs: integer("duration_ms"),
    publicSummary: text("public_summary"),
    adminDetail: text("admin_detail"),
    finishedAt: timestamp("finished_at", { mode: "date" }),
  },
  (t) => [
    index("test_case_result_run_idx").on(t.runId),
    index("test_case_result_status_idx").on(t.status),
  ],
);

export const serviceNotices = pgTable(
  "service_notice",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id").references(() => testRuns.id, {
      onDelete: "set null",
    }),
    audience: serviceNoticeAudienceEnum("audience").notNull().default("ALL"),
    publicMessage: text("public_message").notNull(),
    adminDetail: text("admin_detail"),
    isActive: boolean("is_active").notNull().default(true),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    endsAt: timestamp("ends_at", { mode: "date" }),
  },
  (t) => [index("service_notice_active_idx").on(t.isActive, t.audience)],
);

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  challengesCreated: many(challenges),
  performances: many(performances),
  feedback: many(feedback),
  likes: many(performanceLikes),
}));

export const challengesRelations = relations(challenges, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [challenges.createdById],
    references: [users.id],
  }),
  performances: many(performances),
  topPerformers: many(topPerformers),
}));

export const performancesRelations = relations(performances, ({ one, many }) => ({
  challenge: one(challenges, {
    fields: [performances.challengeId],
    references: [challenges.id],
  }),
  student: one(users, {
    fields: [performances.studentId],
    references: [users.id],
  }),
  feedback: many(feedback),
  likes: many(performanceLikes),
  topPerformer: one(topPerformers, {
    fields: [performances.id],
    references: [topPerformers.performanceId],
  }),
}));

export const feedbackRelations = relations(feedback, ({ one }) => ({
  performance: one(performances, {
    fields: [feedback.performanceId],
    references: [performances.id],
  }),
  teacher: one(users, {
    fields: [feedback.teacherId],
    references: [users.id],
  }),
}));

export const topPerformersRelations = relations(topPerformers, ({ one }) => ({
  performance: one(performances, {
    fields: [topPerformers.performanceId],
    references: [performances.id],
  }),
  challenge: one(challenges, {
    fields: [topPerformers.challengeId],
    references: [challenges.id],
  }),
  selectedBy: one(users, {
    fields: [topPerformers.selectedById],
    references: [users.id],
  }),
}));

export const performanceLikesRelations = relations(performanceLikes, ({ one }) => ({
  performance: one(performances, {
    fields: [performanceLikes.performanceId],
    references: [performances.id],
  }),
  user: one(users, {
    fields: [performanceLikes.userId],
    references: [users.id],
  }),
}));

/* ------------------------------------------------------------------ */
/* Inferred types — use these everywhere downstream                   */
/* ------------------------------------------------------------------ */

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Challenge = typeof challenges.$inferSelect;
export type NewChallenge = typeof challenges.$inferInsert;
export type Performance = typeof performances.$inferSelect;
export type NewPerformance = typeof performances.$inferInsert;
export type Feedback = typeof feedback.$inferSelect;
export type NewFeedback = typeof feedback.$inferInsert;
export type TopPerformer = typeof topPerformers.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type HomeworkAssignment = typeof homeworkAssignments.$inferSelect;
export type StudentFeedback = typeof studentFeedback.$inferSelect;
export type TestRun = typeof testRuns.$inferSelect;
export type TestCaseResult = typeof testCaseResults.$inferSelect;

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type ChallengeStatus = (typeof challengeStatusEnum.enumValues)[number];
export type Instrument = (typeof instrumentEnum.enumValues)[number];
export type SkillLevel = (typeof skillLevelEnum.enumValues)[number];
export type VideoProvider = (typeof videoProviderEnum.enumValues)[number];
export type PerformanceStatus = (typeof performanceStatusEnum.enumValues)[number];
export type ReactionKind = (typeof reactionKindEnum.enumValues)[number];
