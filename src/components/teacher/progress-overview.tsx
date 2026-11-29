import { PercentLineChart, SectionHeader } from "@/components/teacher/ui";
import { compactNumber } from "@/components/teacher/format";
import type { getProgressOverview } from "@/lib/teacher-data";

type Overview = Awaited<ReturnType<typeof getProgressOverview>>;

export function ProgressOverviewCard({ overview, right }: { overview: Overview; right?: React.ReactNode }) {
  const tiles = [
    { icon: "✅", value: overview.lessonsDone, label: "Lessons Done" },
    { icon: "▶️", value: overview.videosShared, label: "Videos Shared" },
    { icon: "⭐", value: compactNumber(overview.pointsEarned), label: "Points Earned" },
    { icon: "🔥", value: `${overview.practiceRate}%`, label: "Practice Rate" },
  ];
  return (
    <section className="t-card p-4">
      <SectionHeader
        icon="📈"
        title="Progress Overview"
        right={
          right ?? (
            <span className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-bold text-violet-100">
              Last {overview.months} Months
            </span>
          )
        }
      />
      <div className="grid grid-cols-4 gap-2">
        {tiles.map((t) => (
          <div key={t.label} className="t-tile flex flex-col items-center px-1 py-2.5 text-center">
            <span aria-hidden className="text-lg">{t.icon}</span>
            <span className="text-xl font-black">{t.value}</span>
            <span className="text-[10px] font-semibold leading-tight text-violet-100/75">{t.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <PercentLineChart points={overview.series} />
        <p className="mt-1 text-center text-[11px] text-violet-200/60">
          Share of students who practised, submitted or played a quiz each month
        </p>
      </div>
    </section>
  );
}
