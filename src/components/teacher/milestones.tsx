import { JOURNEY_LEVELS } from "@/lib/journey";
import { cn } from "@/lib/utils";

/** Horizontal Level 1 → 6 strip with the reward unlocked at each step. */
export function LevelMilestones({ completedLevels }: { completedLevels: number }) {
  return (
    <ol className="no-scrollbar flex items-start gap-1 overflow-x-auto pb-1">
      {JOURNEY_LEVELS.map((lvl, i) => {
        const done = i < completedLevels;
        const current = i === completedLevels;
        return (
          <li key={lvl.level} className="relative flex min-w-[4.5rem] flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute right-1/2 top-4 h-0.5 w-full",
                  done || current ? "bg-gradient-to-r from-violet-500 to-fuchsia-500" : "bg-white/10",
                )}
              />
            )}
            <span
              className={cn(
                "relative grid h-8 w-8 place-items-center rounded-full text-sm font-black ring-2",
                done && "bg-gradient-to-br from-violet-500 to-fuchsia-600 ring-fuchsia-300",
                current && "bg-gradient-to-br from-amber-400 to-orange-500 text-amber-950 ring-amber-200",
                !done && !current && "bg-white/10 text-violet-200/60 ring-white/10",
              )}
            >
              {lvl.level}
            </span>
            <span className="mt-1 text-[10px] font-black leading-tight">Level {lvl.level}</span>
            <span className="text-[10px] leading-tight text-violet-200/70">({lvl.reward})</span>
            <span aria-hidden className={cn("mt-1 text-xl", !done && "opacity-50 grayscale")}>
              {lvl.rewardEmoji}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
