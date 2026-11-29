import type { House } from "@/db/schema";
import type { StudentStats } from "@/lib/gamification";

/**
 * The six-step "Level Up Your Music Journey" ladder the teacher portal tracks.
 * Pure functions over the same stats the student app derives, so a level is
 * always explainable from things the student actually did.
 */

export type JourneyStats = StudentStats & { homeworkCompleted: number };

type Metric = keyof JourneyStats;

export type JourneyTask = { id: string; label: string; metric: Metric; target: number };

export type JourneyLevel = {
  level: number;
  name: string;
  reward: string;
  rewardEmoji: string;
  tasks: readonly JourneyTask[];
};

function task(metric: Metric, target: number, label: string): JourneyTask {
  return { id: `${metric}-${target}`, metric, target, label };
}

export const JOURNEY_LEVELS: readonly JourneyLevel[] = [
  {
    level: 1,
    name: "Get Started",
    reward: "Certificate",
    rewardEmoji: "📜",
    tasks: [
      task("songsCount", 5, "Submit 5 songs"),
      task("practiceSessions", 2, "Complete 2 technical exercises"),
      task("quizzesCorrect", 1, "Pass 1 practice assessment"),
      task("publishedCount", 1, "Get 1 video approved"),
      task("xp", 100, "Earn 100 points"),
    ],
  },
  {
    level: 2,
    name: "Keep Going",
    reward: "Certificate",
    rewardEmoji: "📜",
    tasks: [
      task("songsCount", 10, "Submit 10 songs"),
      task("practiceSessions", 5, "Complete 5 technical exercises"),
      task("quizzesCorrect", 3, "Pass 3 practice assessments"),
      task("publishedCount", 3, "Get 3 videos approved"),
      task("xp", 300, "Earn 300 points"),
    ],
  },
  {
    level: 3,
    name: "Go Further",
    reward: "Bronze Medal",
    rewardEmoji: "🥉",
    tasks: [
      task("songsCount", 15, "Submit 15 songs"),
      task("practiceSessions", 10, "Complete 10 technical exercises"),
      task("challengesCompleted", 2, "Complete 2 challenges"),
      task("homeworkCompleted", 2, "Finish 2 homework assignments"),
      task("xp", 600, "Earn 600 points"),
    ],
  },
  {
    level: 4,
    name: "Music Star",
    reward: "Music Cup",
    rewardEmoji: "🏆",
    tasks: [
      task("songsCount", 20, "Submit 20 songs"),
      task("practiceSessions", 20, "Complete 20 technical exercises"),
      task("challengesCompleted", 3, "Complete 3 challenges"),
      task("homeworkCompleted", 4, "Finish 4 homework assignments"),
      task("xp", 1000, "Earn 1,000 points"),
    ],
  },
  {
    level: 5,
    name: "Performer",
    reward: "Shred Sound T-Shirt",
    rewardEmoji: "👕",
    tasks: [
      task("songsCount", 30, "Submit 30 songs"),
      task("practiceSessions", 30, "Complete 30 technical exercises"),
      task("bestPerformerCount", 1, "Be crowned Best Performer"),
      task("homeworkCompleted", 6, "Finish 6 homework assignments"),
      task("xp", 1500, "Earn 1,500 points"),
    ],
  },
  {
    level: 6,
    name: "Live Performer",
    reward: "Live Performance",
    rewardEmoji: "🎤",
    tasks: [
      task("songsCount", 40, "Submit 40 songs"),
      task("practiceSessions", 50, "Complete 50 technical exercises"),
      task("bestPerformerCount", 2, "Be crowned Best Performer twice"),
      task("homeworkCompleted", 10, "Finish 10 homework assignments"),
      task("xp", 2500, "Earn 2,500 points"),
    ],
  },
];

export type JourneyProgress = {
  /** Level the student is working on (the last one once everything is done). */
  current: JourneyLevel;
  tasks: (JourneyTask & { value: number; done: boolean })[];
  doneCount: number;
  totalCount: number;
  /** Share of tasks finished (steps of 1/total). */
  progress: number;
  /** Average completion of each task, for smooth progress bars. */
  fractional: number;
  /** Levels finished in order; a later level never counts before an earlier one. */
  completedLevels: number;
  allComplete: boolean;
  nextReward: JourneyLevel | null;
};

export function journeyFor(stats: JourneyStats): JourneyProgress {
  let completedLevels = 0;
  for (const lvl of JOURNEY_LEVELS) {
    if (lvl.tasks.every((t) => stats[t.metric] >= t.target)) completedLevels += 1;
    else break;
  }
  const allComplete = completedLevels === JOURNEY_LEVELS.length;
  const current = JOURNEY_LEVELS[Math.min(completedLevels, JOURNEY_LEVELS.length - 1)];
  const tasks = current.tasks.map((t) => ({
    ...t,
    value: stats[t.metric],
    done: stats[t.metric] >= t.target,
  }));
  const doneCount = tasks.filter((t) => t.done).length;
  return {
    current,
    tasks,
    doneCount,
    totalCount: tasks.length,
    progress: tasks.length === 0 ? 0 : doneCount / tasks.length,
    fractional:
      allComplete || tasks.length === 0
        ? 1
        : tasks.reduce((sum, t) => sum + Math.min(1, t.value / t.target), 0) / tasks.length,
    completedLevels,
    allComplete,
    nextReward: allComplete ? null : current,
  };
}

export const HOUSES: Record<House, { name: string; emoji: string; ring: string; text: string }> = {
  MELODY: { name: "Melody", emoji: "🦅", ring: "from-emerald-400 to-green-600", text: "text-emerald-300" },
  RHYTHM: { name: "Rhythm", emoji: "🦁", ring: "from-sky-400 to-blue-600", text: "text-sky-300" },
  HARMONY: { name: "Harmony", emoji: "🔥", ring: "from-amber-400 to-orange-600", text: "text-amber-300" },
  TEMPO: { name: "Tempo", emoji: "🐺", ring: "from-rose-400 to-red-600", text: "text-rose-300" },
};

export type StudentStatus = "ACTIVE" | "NEEDS_ATTENTION" | "NEW";

const ACTIVE_WINDOW_DAYS = 14;

/** Active = did something in the last two weeks; brand-new accounts get a grace period. */
export function studentStatus(
  lastActiveAt: Date | null,
  createdAt: Date,
  now: Date = new Date(),
): StudentStatus {
  const windowMs = ACTIVE_WINDOW_DAYS * 86_400_000;
  if (lastActiveAt) {
    return now.getTime() - lastActiveAt.getTime() <= windowMs ? "ACTIVE" : "NEEDS_ATTENTION";
  }
  return now.getTime() - createdAt.getTime() <= windowMs ? "NEW" : "NEEDS_ATTENTION";
}
