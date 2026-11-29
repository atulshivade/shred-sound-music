"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Clock, Ear, Loader2, Mic, Music, Play, Plus, Rocket, Save, Users } from "lucide-react";
import { cn, formatInstrument } from "@/lib/utils";
import { createChallengeAction } from "@/lib/teacher-actions";
import { CHALLENGE_TYPE_OPTIONS, INSTRUMENT_VALUES } from "@/lib/validators";
import type { Instrument } from "@/db/schema";
import { CharCount, FieldLabel, TeacherDialog, secondaryBtn, useTeacherAction } from "@/components/teacher/dialog";
import { CHALLENGE_IDEAS } from "@/components/teacher/challenge-ideas";
import type { StudentOption } from "@/lib/teacher-data";

type ChallengeType = (typeof CHALLENGE_TYPE_OPTIONS)[number];
type Target = "ALL" | "INSTRUMENT" | "SELECTED";
type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

const TYPES: { value: ChallengeType; label: string; hint: string; icon: React.ReactNode; blurb: string }[] = [
  {
    value: "PERFORMANCE",
    label: "Performance",
    hint: "Task",
    icon: <Music className="h-5 w-5" />,
    blurb: "Students will play the given task and submit their recording.",
  },
  {
    value: "VIDEO",
    label: "Video",
    hint: "Watch & Answer",
    icon: <Play className="h-5 w-5 fill-current" />,
    blurb: "Students watch a lesson video and submit a response showing what they learnt.",
  },
  {
    value: "RECOGNITION",
    label: "Recognition",
    hint: "Identify",
    icon: <Ear className="h-5 w-5" />,
    blurb: "Students identify notes, chords or songs by ear and record their answer.",
  },
  {
    value: "AUDIO",
    label: "Audio",
    hint: "Record & Upload",
    icon: <Mic className="h-5 w-5" />,
    blurb: "Students record an audio-focused take (tempo, tone, timing) and upload it.",
  },
];

const POINT_CHOICES = [25, 50, 75, 100, 150, 200, 250, 500];
const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: "BEGINNER", label: "Easy" },
  { value: "INTERMEDIATE", label: "Medium" },
  { value: "ADVANCED", label: "Hard" },
];

function isoDay(d: Date) {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/**
 * The gradient "Create Challenge" CTA plus its dialog. `initialOpen` and
 * `ideaIndex` come from `?create=1&idea=N` so links elsewhere can open it.
 */
export function CreateChallengeLauncher({
  students,
  initialOpen = false,
  ideaIndex,
}: {
  students: StudentOption[];
  initialOpen?: boolean;
  ideaIndex?: number;
}) {
  const [open, setOpen] = useState(initialOpen);
  const router = useRouter();
  const pathname = usePathname();
  const close = () => {
    setOpen(false);
    if (initialOpen) router.replace(pathname, { scroll: false });
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grad-cta flex w-full items-center justify-center gap-3 rounded-full px-6 py-4 text-lg font-black text-white shadow-xl shadow-fuchsia-900/50 transition-opacity hover:opacity-95"
      >
        <Plus className="h-6 w-6" /> Create Challenge
      </button>
      {open && <CreateChallengeDialog students={students} ideaIndex={ideaIndex} onClose={close} />}
    </>
  );
}

function CreateChallengeDialog({
  students,
  ideaIndex,
  onClose,
}: {
  students: StudentOption[];
  ideaIndex?: number;
  onClose: () => void;
}) {
  const idea = ideaIndex !== undefined ? CHALLENGE_IDEAS[ideaIndex] : undefined;
  const today = useMemo(() => new Date(), []);
  const [title, setTitle] = useState(idea?.title ?? "");
  const [description, setDescription] = useState(idea?.description ?? "");
  const [type, setType] = useState<ChallengeType>(idea?.challengeType ?? "PERFORMANCE");
  const [points, setPoints] = useState(idea?.points ?? 100);
  const [difficulty, setDifficulty] = useState<Difficulty>("BEGINNER");
  const [start, setStart] = useState(isoDay(today));
  const [end, setEnd] = useState(isoDay(new Date(today.getTime() + 7 * 86_400_000)));
  const [autoStop, setAutoStop] = useState(true);
  const [target, setTarget] = useState<Target>("ALL");
  const [instrument, setInstrument] = useState<Instrument>("PIANO");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [studentQuery, setStudentQuery] = useState("");
  const { pending, run } = useTeacherAction();
  const typeInfo = TYPES.find((t) => t.value === type)!;

  const filteredStudents = students.filter((s) => s.name.toLowerCase().includes(studentQuery.trim().toLowerCase()));

  function submit(status: "ACTIVE" | "DRAFT") {
    run(
      () =>
        createChallengeAction({
          title,
          description,
          challengeType: type,
          points,
          skillLevelTarget: difficulty,
          startsAt: start ? new Date(`${start}T00:00:00`) : undefined,
          deadline: autoStop && end ? new Date(`${end}T23:59:00`) : undefined,
          targetMode: target,
          instrumentFocus: target === "INSTRUMENT" ? instrument : undefined,
          targetStudentIds: target === "SELECTED" ? [...selected] : [],
          status,
        }),
      onClose,
    );
  }

  return (
    <TeacherDialog
      open
      onOpenChange={(o) => !o && onClose()}
      icon="🏆"
      title="Create Challenge"
      subtitle="Set up a fun challenge for your students"
      wide
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit("ACTIVE");
        }}
      >
        <div>
          <FieldLabel htmlFor="ch-title" required>Challenge Title</FieldLabel>
          <input
            id="ch-title"
            className="t-field"
            maxLength={60}
            placeholder="e.g. Play C Major Scale at 100 BPM"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <CharCount value={title} max={60} />
        </div>

        <div>
          <FieldLabel htmlFor="ch-desc" required>Description &amp; Instructions</FieldLabel>
          <textarea
            id="ch-desc"
            className="t-field"
            rows={3}
            maxLength={300}
            placeholder="Give clear instructions. e.g. Play the C major scale with right hand only at 100 BPM."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <CharCount value={description} max={300} />
        </div>

        <div>
          <FieldLabel>Challenge Type</FieldLabel>
          <div role="radiogroup" aria-label="Challenge type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={type === t.value}
                onClick={() => setType(t.value)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center transition-colors",
                  type === t.value
                    ? "border-fuchsia-400 bg-gradient-to-b from-violet-600 to-fuchsia-700 text-white shadow-md shadow-fuchsia-900/40"
                    : "border-violet-400/25 bg-white/[0.04] text-violet-100 hover:border-violet-300/50",
                )}
              >
                {t.icon}
                <span className="text-sm font-black">{t.label}</span>
                <span className="text-[11px] opacity-80">({t.hint})</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-900/40 to-violet-900/30 p-3">
            <span aria-hidden className="text-3xl">🎬</span>
            <span>
              <span className="block text-sm font-black">{typeInfo.label} Challenge</span>
              <span className="block text-xs text-violet-100/80">{typeInfo.blurb}</span>
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="ch-points">⭐ Points</FieldLabel>
            <select id="ch-points" className="t-field" value={points} onChange={(e) => setPoints(Number(e.target.value))}>
              {POINT_CHOICES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-black">📶 Difficulty Level</legend>
            <div className="flex flex-wrap gap-4 pt-2">
              {DIFFICULTIES.map((d) => (
                <label key={d.value} className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input
                    type="radio"
                    name="difficulty"
                    className="h-4 w-4 accent-fuchsia-500"
                    checked={difficulty === d.value}
                    onChange={() => setDifficulty(d.value)}
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <FieldLabel htmlFor="ch-start">
              <CalendarDays className="h-4 w-4 text-fuchsia-300" /> Start Date
            </FieldLabel>
            <input id="ch-start" type="date" className="t-field" min={isoDay(today)} value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="ch-end" hint="(Optional)">
              <Clock className="h-4 w-4 text-fuchsia-300" /> End Date
            </FieldLabel>
            <input
              id="ch-end"
              type="date"
              className="t-field disabled:opacity-50"
              min={start || isoDay(today)}
              value={end}
              disabled={!autoStop}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pb-3 text-xs font-bold">
            <input type="checkbox" className="h-4 w-4 accent-fuchsia-500" checked={autoStop} onChange={(e) => setAutoStop(e.target.checked)} />
            Auto stop on this date
          </label>
        </div>

        <fieldset>
          <legend className="mb-1.5 flex items-center gap-1.5 text-sm font-black">
            <Users className="h-4 w-4 text-fuchsia-300" /> Target Students
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {(
              [
                ["ALL", "All Students"],
                ["INSTRUMENT", "Specific Instrument"],
                ["SELECTED", "Selected Students"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input
                  type="radio"
                  name="target"
                  className="h-4 w-4 accent-fuchsia-500"
                  checked={target === value}
                  onChange={() => setTarget(value)}
                />
                {label}
              </label>
            ))}
          </div>
          {target === "INSTRUMENT" && (
            <select
              aria-label="Instrument"
              className="t-field mt-3"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value as Instrument)}
            >
              {INSTRUMENT_VALUES.map((v) => (
                <option key={v} value={v}>{formatInstrument(v)}</option>
              ))}
            </select>
          )}
          {target === "SELECTED" && (
            <div className="mt-3 rounded-2xl border border-violet-400/20 bg-black/20 p-3">
              <input
                aria-label="Search students"
                className="t-field mb-2"
                placeholder="Search students…"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
              />
              <ul className="max-h-40 space-y-1 overflow-y-auto">
                {filteredStudents.map((s) => (
                  <li key={s.id}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-fuchsia-500"
                        checked={selected.has(s.id)}
                        onChange={(e) =>
                          setSelected((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(s.id);
                            else next.delete(s.id);
                            return next;
                          })
                        }
                      />
                      <span className="flex-1 font-semibold">{s.name}</span>
                      <span className="text-xs text-violet-200/60">{formatInstrument(s.instrument)}</span>
                    </label>
                  </li>
                ))}
                {filteredStudents.length === 0 && <li className="px-2 py-1.5 text-sm text-violet-200/60">No students match.</li>}
              </ul>
              <p className="mt-2 text-xs text-violet-200/70">{selected.size} selected</p>
            </div>
          )}
        </fieldset>

        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
          <button type="button" disabled={pending} onClick={() => submit("DRAFT")} className={secondaryBtn}>
            <Save className="h-4 w-4" /> Save as Draft
          </button>
          <button type="button" disabled={pending} onClick={onClose} className={secondaryBtn}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-500 px-5 py-3 text-sm font-black text-white shadow-lg shadow-fuchsia-900/40 hover:opacity-95 disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Create Challenge
          </button>
        </div>
      </form>
    </TeacherDialog>
  );
}
