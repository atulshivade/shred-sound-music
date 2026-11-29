import { z } from "zod";

/* Mirrors enums in src/db/schema.ts. Kept as const arrays so we can reuse
 * for select-option rendering without importing the DB layer into the client. */
export const INSTRUMENT_VALUES = [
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
] as const;

export const SKILL_LEVEL_VALUES = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "PRO",
] as const;

/**
 * IMPORTANT: must include EVERY value present in the `video_provider` pgEnum
 * in `src/db/schema.ts`. Forgetting a value here makes the server action
 * silently reject otherwise-valid submissions with a Zod error — the DB
 * column accepts it but the validator doesn't.
 *
 * Kept as a plain readonly tuple (instead of `videoProviderEnum.enumValues`
 * via a direct import) because validators run on the client too, and the
 * Drizzle schema module pulls in Node-only dependencies.
 */
export const VIDEO_PROVIDER_VALUES = [
  "LOCAL",
  "BUNNY",
  "VIMEO",
  "CLOUDINARY",
  "EMBED",
] as const;

/* ---------------- Auth ---------------- */

export const signInSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    name: z.string().min(2, "Name is too short").max(80),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string(),
    role: z.enum(["STUDENT", "ADMIN"]).default("STUDENT"),
    primaryInstrument: z.enum(INSTRUMENT_VALUES).optional(),
    skillLevel: z.enum(SKILL_LEVEL_VALUES).optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type SignUpInput = z.infer<typeof signUpSchema>;

/* Teacher-portal vocabularies. Mirrors the `*_VALUES` tuples in schema.ts;
 * repeated here because the schema module cannot be imported client-side. */
export const HOUSE_OPTIONS = ["MELODY", "RHYTHM", "HARMONY", "TEMPO"] as const;
export const CHALLENGE_TYPE_OPTIONS = ["PERFORMANCE", "VIDEO", "RECOGNITION", "AUDIO"] as const;
export const CHALLENGE_TARGET_OPTIONS = ["ALL", "INSTRUMENT", "SELECTED"] as const;
export const LESSON_CATEGORY_OPTIONS = [
  "PIANO",
  "GUITAR",
  "MUSIC_THEORY",
  "QUIZ",
  "EXTRA_KNOWLEDGE",
] as const;
export const LESSON_LEVEL_OPTIONS = [
  "BEGINNER",
  "BEGINNER_2",
  "INTERMEDIATE_1",
  "INTERMEDIATE_2",
  "ADVANCED_1",
  "ADVANCED_2",
] as const;
export const SONG_CATEGORY_OPTIONS = ["KIDS", "BOLLYWOOD", "ENGLISH", "REGIONAL"] as const;

/* -------------- Challenges -------------- */

const uuid = z.string().uuid();

export const createChallengeSchema = z
  .object({
    title: z.string().trim().min(3, "Title is too short").max(120),
    description: z.string().trim().min(10, "Add a meaningful brief").max(4000),
    // Optional: an open-ended challenge runs for a year.
    deadline: z.coerce.date().optional(),
    startsAt: z.coerce.date().optional(),
    points: z.coerce.number().int().min(1).max(10000).default(100),
    coverImageUrl: z.string().url().optional().or(z.literal("")),
    instrumentFocus: z.enum(INSTRUMENT_VALUES).optional(),
    skillLevelTarget: z.enum(SKILL_LEVEL_VALUES).optional(),
    challengeType: z.enum(CHALLENGE_TYPE_OPTIONS).default("PERFORMANCE"),
    targetMode: z.enum(CHALLENGE_TARGET_OPTIONS).default("ALL"),
    targetStudentIds: z.array(uuid).max(500).default([]),
    status: z.enum(["ACTIVE", "DRAFT"]).default("ACTIVE"),
  })
  .refine((d) => !d.deadline || d.deadline.getTime() > Date.now(), {
    path: ["deadline"],
    message: "Deadline must be in the future",
  })
  .refine((d) => !d.deadline || !d.startsAt || d.deadline > d.startsAt, {
    path: ["deadline"],
    message: "End date must be after the start date",
  })
  .refine((d) => d.targetMode !== "INSTRUMENT" || !!d.instrumentFocus, {
    path: ["instrumentFocus"],
    message: "Pick the instrument this challenge is for",
  })
  .refine((d) => d.targetMode !== "SELECTED" || d.targetStudentIds.length > 0, {
    path: ["targetStudentIds"],
    message: "Select at least one student",
  });
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;

export const setChallengeStatusSchema = z.object({
  challengeId: uuid,
  status: z.enum(["ACTIVE", "PAUSED", "CLOSED"]),
});

/* -------------- Teacher: students -------------- */

export const awardPointsSchema = z.object({
  studentId: uuid,
  amount: z.coerce.number().int().min(1, "Award at least 1 point").max(1000),
  reason: z.string().trim().max(200).optional(),
});

export const studentFeedbackSchema = z.object({
  studentId: uuid,
  note: z.string().trim().min(2, "Write some feedback").max(1000),
  points: z.coerce.number().int().min(0).max(500).default(0),
});

export const assignHomeworkSchema = z.object({
  studentId: uuid,
  title: z.string().trim().min(3, "Give the homework a title").max(120),
  instructions: z.string().trim().max(1000).optional(),
  dueAt: z.coerce.date().optional(),
});

export const homeworkStatusSchema = z.object({
  homeworkId: uuid,
  completed: z.boolean(),
});

export const updateStudentSchema = z.object({
  studentId: uuid,
  name: z.string().trim().min(2).max(80),
  primaryInstrument: z.enum(INSTRUMENT_VALUES).nullable(),
  skillLevel: z.enum(SKILL_LEVEL_VALUES).nullable(),
  house: z.enum(HOUSE_OPTIONS).nullable(),
});

/* -------------- Teacher: videos -------------- */

const videoFields = {
  videoProvider: z.enum(VIDEO_PROVIDER_VALUES),
  videoUrl: z.string().min(1, "Video is required"),
  videoExternalId: z.string().optional().nullable(),
  videoDurationSeconds: z.number().int().nonnegative().optional().nullable(),
  thumbnailUrl: z.string().optional().nullable(),
};

export const reviewPerformanceSchema = z.object({
  performanceId: uuid,
  decision: z.enum(["APPROVE", "REJECT"]),
  title: z.string().trim().min(1, "Add a title").max(60),
  caption: z.string().trim().max(300).optional(),
  instrument: z.enum(INSTRUMENT_VALUES),
  note: z.string().trim().max(1000).optional(),
});

export const teacherUploadSchema = z.object({
  studentId: uuid,
  title: z.string().trim().min(1, "Add a title").max(60),
  caption: z.string().trim().max(300).optional(),
  instrument: z.enum(INSTRUMENT_VALUES),
  consent: z.literal(true, { message: "Confirm you have consent to upload this video" }),
  ...videoFields,
});

/* -------------- Teacher: lessons -------------- */

export const createLessonSchema = z.object({
  title: z.string().trim().min(3, "Add a headline").max(80),
  description: z.string().trim().max(500).optional(),
  category: z.enum(LESSON_CATEGORY_OPTIONS),
  level: z.enum(LESSON_LEVEL_OPTIONS),
  songCategory: z.enum(SONG_CATEGORY_OPTIONS).optional().nullable(),
  access: z.enum(["FREE", "PAID"]),
  // Rendered as a download link for students, so only web or same-site URLs.
  notesUrl: z
    .string()
    .trim()
    .max(2000)
    .refine((u) => u === "" || /^https?:\/\//i.test(u) || (u.startsWith("/") && !u.startsWith("//")), {
      message: "Notes must be an http(s) link",
    })
    .optional()
    .nullable(),
  ...videoFields,
});

/* -------------- Performances -------------- */

export const createPerformanceSchema = z.object({
  challengeId: z.string().uuid(),
  title: z.string().max(120).optional(),
  caption: z.string().max(2000).optional(),
  instrument: z.enum(INSTRUMENT_VALUES),
  skillLevel: z.enum(SKILL_LEVEL_VALUES),
  videoProvider: z.enum(VIDEO_PROVIDER_VALUES),
  videoUrl: z.string().min(1, "Video is required"),
  videoExternalId: z.string().optional().nullable(),
  videoDurationSeconds: z.number().int().nonnegative().optional().nullable(),
  thumbnailUrl: z.string().optional().nullable(),
});
export type CreatePerformanceInput = z.infer<typeof createPerformanceSchema>;

/* -------------- Feedback (timestamped, multi-axis) -------------- */

export const createFeedbackSchema = z.object({
  performanceId: z.string().uuid(),
  note: z.string().min(2, "Add feedback").max(2000),
  timestampSec: z.coerce.number().int().min(0).max(60 * 60 * 4).optional(),
  rhythmScore: z.coerce.number().int().min(0).max(10).optional(),
  techniqueScore: z.coerce.number().int().min(0).max(10).optional(),
  musicalityScore: z.coerce.number().int().min(0).max(10).optional(),
  isPrivate: z.coerce.boolean().optional().default(true),
});
export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;

/* -------------- Verify / Crown / Status -------------- */

export const togglePerformanceFlagSchema = z.object({
  performanceId: z.string().uuid(),
  isVerified: z.boolean().optional(),
  isBestPerformer: z.boolean().optional(),
});
export type TogglePerformanceFlagInput = z.infer<
  typeof togglePerformanceFlagSchema
>;

export const setPerformanceStatusSchema = z.object({
  performanceId: z.string().uuid(),
  status: z.enum(["PENDING", "PUBLISHED", "REJECTED"]),
});
export type SetPerformanceStatusInput = z.infer<
  typeof setPerformanceStatusSchema
>;
