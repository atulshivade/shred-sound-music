/**
 * Seed script — creates a demo teacher, a couple of music students, sample
 * music challenges, and a few sample performances so the feed is non-empty
 * out of the box.
 *
 * Run with:  npm run db:seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, dbKind } from "../src/db";
import { applyMigrations } from "../src/db/migrate";
import {
  users,
  challenges,
  performances,
  lessons,
  homeworkAssignments,
  studentFeedback,
} from "../src/db/schema";
import type { House, Instrument, SkillLevel } from "../src/db/schema";

const DEMO_PASSWORD = "Password123";

async function upsertUser(args: {
  name: string;
  email: string;
  role: "ADMIN" | "STUDENT";
  primaryInstrument?: Instrument;
  skillLevel?: SkillLevel;
}) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, args.email))
    .limit(1);
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const [created] = await db
    .insert(users)
    .values({
      name: args.name,
      email: args.email,
      role: args.role,
      passwordHash,
      primaryInstrument: args.primaryInstrument ?? null,
      skillLevel: args.skillLevel ?? null,
    })
    .returning();
  return created!;
}

async function main() {
  console.log(`→ Database backend: ${dbKind}`);
  console.log("→ Applying migrations…");
  await applyMigrations();

  console.log("→ Seeding demo users…");
  const teacher = await upsertUser({
    name: "Ms. Maya Rao",
    email: "admin@portal.dev",
    role: "ADMIN",
  });
  const alex = await upsertUser({
    name: "Alex Singh",
    email: "alex@portal.dev",
    role: "STUDENT",
    primaryInstrument: "ACOUSTIC_GUITAR",
    skillLevel: "INTERMEDIATE",
  });
  const riya = await upsertUser({
    name: "Riya Patel",
    email: "riya@portal.dev",
    role: "STUDENT",
    primaryInstrument: "PIANO",
    skillLevel: "ADVANCED",
  });

  console.log("→ Seeding sample challenges…");
  const existing = await db.select({ id: challenges.id }).from(challenges);
  if (existing.length === 0) {
    const inserted = await db
      .insert(challenges)
      .values([
        {
          title: "Cover the riff: Sweet Child O' Mine (intro)",
          description:
            "Play the iconic opening riff. Focus on alternate picking and let each note ring. 30–60 seconds is enough.",
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          points: 200,
          instrumentFocus: "ELECTRIC_GUITAR",
          skillLevelTarget: "INTERMEDIATE",
          createdById: teacher.id,
          status: "ACTIVE",
        },
        {
          title: "Chopin Prelude in E minor — first 16 bars",
          description:
            "Bring out the melodic line over the descending chords. Watch the dynamics. 60–90 seconds.",
          deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          points: 250,
          instrumentFocus: "PIANO",
          skillLevelTarget: "ADVANCED",
          createdById: teacher.id,
          status: "ACTIVE",
        },
        {
          title: "Synth pad + lead — original 30-second loop",
          description:
            "Build a 30-second loop with one pad and one lead. Any synth, any DAW. Show your patch and play live on top.",
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          points: 150,
          instrumentFocus: "SYNTHESIZER",
          skillLevelTarget: "BEGINNER",
          createdById: teacher.id,
          status: "ACTIVE",
        },
      ])
      .returning();

    // A handful of sample performances so the feed isn't empty. We use
    // EMBED links to public Vimeo trailers / royalty-free demos so the seed
    // works without an actual video upload.
    const guitarChallenge = inserted[0]!;
    const pianoChallenge = inserted[1]!;
    await db.insert(performances).values([
      {
        challengeId: guitarChallenge.id,
        studentId: alex.id,
        title: "First take — opening riff",
        caption: "A bit nervous on the bend, would love feedback.",
        instrument: "ELECTRIC_GUITAR",
        skillLevel: "INTERMEDIATE",
        videoProvider: "EMBED",
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        status: "PUBLISHED",
      },
      {
        challengeId: pianoChallenge.id,
        studentId: riya.id,
        title: "Chopin — slow tempo",
        caption: "Working the dynamics. Take 3.",
        instrument: "PIANO",
        skillLevel: "ADVANCED",
        videoProvider: "EMBED",
        videoUrl: "https://player.vimeo.com/video/76979871",
        status: "PUBLISHED",
        isVerified: true,
        isBestPerformer: true, // featured on the Best Performer spotlight
      },
    ]);
  }

  await seedTeacherPortal(teacher.id, { alex: alex.id, riya: riya.id });

  console.log("\nDone.");
  console.log(`Login as teacher  → admin@portal.dev / ${DEMO_PASSWORD}`);
  console.log(`Login as student  → alex@portal.dev  / ${DEMO_PASSWORD}`);
  console.log(`Login as student  → riya@portal.dev  / ${DEMO_PASSWORD}`);
  process.exit(0);
}

/** Demo rows for the teacher portal; each block is skipped once it has data. */
async function seedTeacherPortal(teacherId: string, ids: { alex: string; riya: string }) {
  console.log("→ Seeding teacher-portal demo data…");
  const diya = await upsertUser({
    name: "Diya Sharma",
    email: "diya@portal.dev",
    role: "STUDENT",
    primaryInstrument: "PIANO",
    skillLevel: "BEGINNER",
  });
  const arjun = await upsertUser({
    name: "Arjun Mehta",
    email: "arjun@portal.dev",
    role: "STUDENT",
    primaryInstrument: "KEYBOARD",
    skillLevel: "BEGINNER",
  });

  const houses: [string, House][] = [
    [ids.alex, "RHYTHM"],
    [ids.riya, "MELODY"],
    [diya.id, "HARMONY"],
    [arjun.id, "TEMPO"],
  ];
  for (const [id, house] of houses) {
    await db.update(users).set({ house }).where(and(eq(users.id, id), isNull(users.house)));
  }

  const [pending] = await db
    .select({ id: performances.id })
    .from(performances)
    .where(eq(performances.status, "PENDING"))
    .limit(1);
  const [open] = await db
    .select({ id: challenges.id })
    .from(challenges)
    .where(and(eq(challenges.status, "ACTIVE"), eq(challenges.challengeType, "PERFORMANCE")))
    .limit(1);
  if (!pending && open) {
    await db.insert(performances).values({
      challengeId: open.id,
      studentId: diya.id,
      title: "Für Elise — first section",
      caption: "My first full run-through!",
      instrument: "PIANO",
      skillLevel: "BEGINNER",
      videoProvider: "EMBED",
      videoUrl: "https://player.vimeo.com/video/76979871",
      status: "PENDING",
    });
  }

  const [anyLesson] = await db.select({ id: lessons.id }).from(lessons).limit(1);
  if (!anyLesson) {
    await db.insert(lessons).values([
      {
        title: "Twinkle Twinkle Little Star",
        description: "A beautiful and easy song to start your piano journey.",
        category: "PIANO",
        level: "BEGINNER",
        songCategory: "KIDS",
        access: "FREE",
        videoProvider: "EMBED",
        videoUrl: "https://www.youtube.com/embed/yCjJyiqpAuU",
        videoDurationSeconds: 120,
        createdById: teacherId,
      },
      {
        title: "Happy Birthday",
        description: "Play it for the next birthday party!",
        category: "PIANO",
        level: "BEGINNER",
        songCategory: "ENGLISH",
        access: "FREE",
        videoProvider: "EMBED",
        videoUrl: "https://www.youtube.com/embed/90w2RegGf9w",
        videoDurationSeconds: 180,
        createdById: teacherId,
      },
      {
        title: "Notes & Scales Made Easy",
        description: "Understand the C major scale and how notes are named.",
        category: "MUSIC_THEORY",
        level: "BEGINNER",
        access: "FREE",
        videoProvider: "EMBED",
        videoUrl: "https://www.youtube.com/embed/rgaTLrZGlk0",
        videoDurationSeconds: 300,
        createdById: teacherId,
      },
      {
        title: "First Chords: G, C and D",
        description: "Three chords that unlock hundreds of songs.",
        category: "GUITAR",
        level: "BEGINNER_2",
        songCategory: "ENGLISH",
        access: "PAID",
        videoProvider: "EMBED",
        videoUrl: "https://www.youtube.com/embed/BBz-Jyr23M4",
        videoDurationSeconds: 420,
        createdById: teacherId,
      },
    ]);
  }

  const [anyHomework] = await db.select({ id: homeworkAssignments.id }).from(homeworkAssignments).limit(1);
  if (!anyHomework) {
    await db.insert(homeworkAssignments).values([
      {
        studentId: diya.id,
        teacherId,
        title: "Minuet in G — right hand, bars 1–8",
        instructions: "Practise slowly at 60 BPM, then record one clean take.",
        dueAt: new Date(Date.now() + 5 * 86_400_000),
      },
      {
        studentId: ids.alex,
        teacherId,
        title: "Alternate picking drill — 5 minutes a day",
        dueAt: new Date(Date.now() + 7 * 86_400_000),
      },
    ]);
  }

  const [anyNote] = await db.select({ id: studentFeedback.id }).from(studentFeedback).limit(1);
  if (!anyNote) {
    await db.insert(studentFeedback).values({
      studentId: ids.riya,
      teacherId,
      note: "Excellent performance, Riya! Keep practising the right hand fingering.",
      points: 10,
    });
  }

  // Home-feed demo content: the newest lesson and challenge feed the Learn and
  // Challenge cards, so add them after everything else.
  const guitarChords = "How to Play Chords on Guitar";
  const [haveChords] = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.title, guitarChords)).limit(1);
  if (!haveChords) {
    await db.insert(lessons).values({
      title: guitarChords,
      description: "A step by step guide to your first open chords.",
      category: "GUITAR",
      level: "BEGINNER",
      access: "FREE",
      videoProvider: "EMBED",
      videoUrl: "https://www.youtube.com/embed/BBz-Jyr23M4",
      videoDurationSeconds: 600,
      createdById: teacherId,
    });
  }

  // Learn library demo: enough songs to page through and every category filled.
  // Dated well before the guitar lesson above so the home feed still features that one.
  const V = {
    twinkle: "https://www.youtube.com/embed/yCjJyiqpAuU",
    birthday: "https://www.youtube.com/embed/90w2RegGf9w",
    theory: "https://www.youtube.com/embed/rgaTLrZGlk0",
    chords: "https://www.youtube.com/embed/BBz-Jyr23M4",
  };
  type Demo = {
    title: string;
    description?: string;
    category: "PIANO" | "GUITAR" | "MUSIC_THEORY" | "QUIZ" | "EXTRA_KNOWLEDGE";
    level?: "BEGINNER" | "BEGINNER_2";
    song?: "KIDS" | "BOLLYWOOD" | "ENGLISH" | "REGIONAL";
    access: "FREE" | "PAID";
    url: string;
    seconds: number;
    thumb?: string;
  };
  const demoLibrary: Demo[] = [
    { title: "Twinkle Twinkle Little Star", thumb: "/learn/twinkle.jpg", category: "PIANO", song: "KIDS", access: "FREE", url: V.twinkle, seconds: 120 },
    { title: "Happy Birthday", thumb: "/learn/birthday.jpg", category: "PIANO", song: "ENGLISH", access: "FREE", url: V.birthday, seconds: 180 },
    { title: "Let It Be", thumb: "/learn/letitbe.jpg", description: "Play the famous chords of this Beatles classic.", category: "PIANO", song: "ENGLISH", access: "PAID", url: V.twinkle, seconds: 240 },
    { title: "Bach's Minuet", thumb: "/learn/bach.jpg", description: "A gentle classical piece for growing hands.", category: "PIANO", song: "ENGLISH", access: "PAID", url: V.birthday, seconds: 300 },
    { title: "Ae Mere Watan Ke Logon", thumb: "/learn/aemere.jpg", description: "A beloved patriotic melody, one hand at a time.", category: "PIANO", song: "BOLLYWOOD", access: "FREE", url: V.twinkle, seconds: 240 },
    { title: "Jingle Bells", category: "PIANO", song: "KIDS", access: "FREE", url: V.birthday, seconds: 150 },
    { title: "Row Row Row Your Boat", category: "PIANO", song: "KIDS", access: "FREE", url: V.twinkle, seconds: 130 },
    { title: "Vande Mataram", category: "PIANO", song: "REGIONAL", access: "FREE", url: V.birthday, seconds: 210 },
    { title: "Notes & Scales Made Easy", thumb: "/learn/theory-featured.jpg", category: "MUSIC_THEORY", access: "FREE", url: V.theory, seconds: 300 },
    { title: "Time Signatures", thumb: "/learn/theory-time.jpg", description: "Why music counts in 3s and 4s.", category: "MUSIC_THEORY", access: "PAID", url: V.theory, seconds: 360 },
    { title: "Intervals", thumb: "/learn/theory-intervals.jpg", description: "Hear and name the distance between two notes.", category: "MUSIC_THEORY", access: "PAID", url: V.theory, seconds: 300 },
    { title: "First Chords: G, C and D", description: "Three chords that unlock hundreds of songs.", category: "GUITAR", level: "BEGINNER_2", song: "ENGLISH", access: "PAID", url: V.chords, seconds: 420 },
    { title: "Music Basics Quiz", thumb: "/learn/quiz-trophy.jpg", description: "Ten quick questions on notes, beats and scales.", category: "QUIZ", access: "FREE", url: V.theory, seconds: 240 },
    { title: "Interesting Facts About Great Composers", thumb: "/learn/extra-mozart.jpg", description: "Surprising stories behind the music.", category: "EXTRA_KNOWLEDGE", access: "FREE", url: V.theory, seconds: 180 },
  ];
  const libraryBase = Date.now() - 20 * 86_400_000;
  for (const [i, d] of demoLibrary.entries()) {
    const createdAt = new Date(libraryBase + i * 60_000);
    const [have] = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.title, d.title)).limit(1);
    if (have) {
      await db.update(lessons).set({ createdAt, thumbnailUrl: d.thumb ?? null }).where(eq(lessons.id, have.id));
    } else {
      await db.insert(lessons).values({
        title: d.title,
        description: d.description ?? null,
        category: d.category,
        level: d.level ?? "BEGINNER",
        songCategory: d.song ?? null,
        access: d.access,
        videoProvider: "EMBED",
        videoUrl: d.url,
        videoDurationSeconds: d.seconds,
        thumbnailUrl: d.thumb ?? null,
        createdById: teacherId,
        createdAt,
      });
    }
  }

  const thirtyDays = "30 Days Music Practice Challenge";
  const [haveThirty] = await db.select({ id: challenges.id }).from(challenges).where(eq(challenges.title, thirtyDays)).limit(1);
  if (!haveThirty) {
    await db.insert(challenges).values({
      title: thirtyDays,
      description: "Practise your instrument for at least 10 minutes every day for 30 days, then share your progress.",
      deadline: new Date(Date.now() + 30 * 86_400_000),
      startsAt: new Date(),
      points: 300,
      createdById: teacherId,
      status: "ACTIVE",
    });
  }

  // Home-feed demo ages ("Shorts • 12h ago", "Challenge • 1d ago", "Learn • 2d ago").
  await db.update(challenges).set({ createdAt: new Date(Date.now() - 86_400_000) }).where(eq(challenges.title, thirtyDays));
  await db.update(lessons).set({ createdAt: new Date(Date.now() - 2 * 86_400_000) }).where(eq(lessons.title, guitarChords));
  for (const c of await db.select({ id: challenges.id, title: challenges.title, at: challenges.createdAt }).from(challenges)) {
    // Keep the 30-day challenge the newest one, as in the design.
    if (c.title !== thirtyDays && c.at.getTime() > Date.now() - 2 * 86_400_000) {
      await db.update(challenges).set({ createdAt: new Date(Date.now() - 4 * 86_400_000) }).where(eq(challenges.id, c.id));
    }
  }
  await db
    .update(performances)
    .set({ submittedAt: new Date(Date.now() - 12 * 3_600_000) })
    .where(eq(performances.title, "First take — opening riff"));
  await db
    .update(performances)
    .set({ submittedAt: new Date(Date.now() - 30 * 3_600_000) })
    .where(eq(performances.title, "Chopin — slow tempo"));

  // House Championship demo standings (100 / 77 / 73 / 72 %) — only on a fresh database.
  const standings: [string, number][] = [
    [ids.riya, 1000], // Melody
    [ids.alex, 770], // Rhythm
    [diya.id, 730], // Harmony
    [arjun.id, 720], // Tempo
  ];
  const current = await db
    .select({ points: users.points })
    .from(users)
    .where(inArray(users.id, standings.map(([id]) => id)));
  if (current.filter((u) => u.points >= 500).length <= 1) {
    for (const [id, points] of standings) {
      await db.update(users).set({ points }).where(eq(users.id, id));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
