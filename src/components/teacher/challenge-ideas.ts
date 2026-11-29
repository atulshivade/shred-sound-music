import type { CHALLENGE_TYPE_OPTIONS } from "@/lib/validators";

export type ChallengeIdea = {
  emoji: string;
  title: string;
  description: string;
  challengeType: (typeof CHALLENGE_TYPE_OPTIONS)[number];
  points: number;
};

/** Starter prompts on the Challenges page; picking one pre-fills the Create dialog. */
export const CHALLENGE_IDEAS: readonly ChallengeIdea[] = [
  {
    emoji: "🎵",
    title: "Play C Major Scale at 100 BPM",
    description: "Play the C major scale with both hands at 100 BPM. Keep correct fingering and an even tempo.",
    challengeType: "PERFORMANCE",
    points: 100,
  },
  {
    emoji: "✋",
    title: "Only Right Hand for 1 Minute",
    description: "Play your current piece using only the right hand for one full minute without stopping.",
    challengeType: "PERFORMANCE",
    points: 50,
  },
  {
    emoji: "⭐",
    title: "Play a Simple Song from Memory",
    description: "Pick a simple song you know well and play it from memory — no sheet music allowed.",
    challengeType: "PERFORMANCE",
    points: 75,
  },
  {
    emoji: "🥁",
    title: "Maintain Tempo at 90 BPM",
    description: "Play a short piece along with a metronome at 90 BPM and keep perfect time from start to finish.",
    challengeType: "AUDIO",
    points: 75,
  },
  {
    emoji: "🏆",
    title: "Get 90% in a Theory Quiz",
    description: "Watch the theory lesson, then answer the quiz questions. Score 90% or more to complete the challenge.",
    challengeType: "VIDEO",
    points: 50,
  },
  {
    emoji: "❤️",
    title: "Upload a Practice Video",
    description: "Record and upload a video of today's practice session so your teacher can give you feedback.",
    challengeType: "PERFORMANCE",
    points: 25,
  },
];
