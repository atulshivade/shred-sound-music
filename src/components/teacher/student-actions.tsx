"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  CharCount,
  FieldLabel,
  PillChoice,
  TeacherDialog,
  primaryBtn,
  secondaryBtn,
  useTeacherAction,
} from "@/components/teacher/dialog";
import {
  assignHomeworkAction,
  awardPointsAction,
  giveStudentFeedbackAction,
  setHomeworkStatusAction,
  updateStudentAction,
} from "@/lib/teacher-actions";
import { HOUSE_OPTIONS, INSTRUMENT_VALUES, SKILL_LEVEL_VALUES } from "@/lib/validators";
import { formatInstrument, formatSkillLevel } from "@/lib/utils";
import type { House, Instrument, SkillLevel } from "@/db/schema";

type Student = {
  id: string;
  name: string;
  instrument: Instrument | null;
  skillLevel: SkillLevel | null;
  house: House | null;
};

type Panel = "homework" | "feedback" | "points" | "details" | null;

const ACTIONS: { id: Exclude<Panel, null>; emoji: string; label: string }[] = [
  { id: "homework", emoji: "🏠", label: "Homework" },
  { id: "feedback", emoji: "💬", label: "Give Feedback" },
  { id: "points", emoji: "⭐", label: "Add Points" },
  { id: "details", emoji: "📅", label: "View Details" },
];

const HOUSE_LABEL: Record<House, string> = {
  MELODY: "🦅 Melody",
  RHYTHM: "🦁 Rhythm",
  HARMONY: "🔥 Harmony",
  TEMPO: "🐺 Tempo",
};

export function StudentQuickActions({ student }: { student: Student }) {
  const [panel, setPanel] = useState<Panel>(null);
  const close = () => setPanel(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {ACTIONS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setPanel(a.id)}
            className="t-tile flex items-center gap-3 px-4 py-4 text-left text-sm font-black transition-colors hover:border-fuchsia-400/50 hover:bg-white/10"
          >
            <span aria-hidden className="text-3xl">{a.emoji}</span>
            {a.label}
          </button>
        ))}
      </div>
      {panel === "homework" && <HomeworkDialog student={student} onClose={close} />}
      {panel === "feedback" && <FeedbackDialog student={student} onClose={close} />}
      {panel === "points" && <PointsDialog student={student} onClose={close} />}
      {panel === "details" && <DetailsDialog student={student} onClose={close} />}
    </>
  );
}

function Footer({ pending, onClose, label }: { pending: boolean; onClose: () => void; label: string }) {
  return (
    <div className="grid grid-cols-2 gap-3 pt-1">
      <button type="button" onClick={onClose} disabled={pending} className={secondaryBtn}>
        Cancel
      </button>
      <button type="submit" disabled={pending} className={primaryBtn}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {label}
      </button>
    </div>
  );
}

function HomeworkDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [due, setDue] = useState(() => {
    const d = new Date(Date.now() + 7 * 86_400_000);
    return d.toISOString().slice(0, 10);
  });
  const { pending, run } = useTeacherAction();
  return (
    <TeacherDialog open onOpenChange={(o) => !o && onClose()} icon="🏠" title="Assign Homework" subtitle={`For ${student.name}`}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () =>
              assignHomeworkAction({
                studentId: student.id,
                title,
                instructions: instructions.trim() || undefined,
                dueAt: due ? new Date(`${due}T23:59:00`) : undefined,
              }),
            onClose,
          );
        }}
      >
        <div>
          <FieldLabel htmlFor="hw-title" required>Title</FieldLabel>
          <input id="hw-title" className="t-field" maxLength={120} placeholder="e.g. Minuet in G — right hand, bars 1–8" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <FieldLabel htmlFor="hw-instructions">Instructions</FieldLabel>
          <textarea id="hw-instructions" className="t-field" rows={3} maxLength={1000} placeholder="Practise slowly at 60 BPM, then record a take." value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </div>
        <div>
          <FieldLabel htmlFor="hw-due">Due date</FieldLabel>
          <input id="hw-due" type="date" className="t-field" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
        <Footer pending={pending} onClose={onClose} label="Assign Homework" />
      </form>
    </TeacherDialog>
  );
}

function FeedbackDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [points, setPoints] = useState("0");
  const { pending, run } = useTeacherAction();
  return (
    <TeacherDialog open onOpenChange={(o) => !o && onClose()} icon="💬" title="Give Feedback" subtitle={`Encourage ${student.name}`}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => giveStudentFeedbackAction({ studentId: student.id, note, points: Number(points) }), onClose);
        }}
      >
        <div>
          <FieldLabel htmlFor="fb-note" required>Feedback</FieldLabel>
          <textarea id="fb-note" className="t-field" rows={4} maxLength={1000} placeholder="Excellent performance! Keep practising the right hand fingering." value={note} onChange={(e) => setNote(e.target.value)} />
          <CharCount value={note} max={1000} />
        </div>
        <div>
          <FieldLabel>Bonus points</FieldLabel>
          <PillChoice
            name="Bonus points"
            value={points}
            onChange={setPoints}
            options={["0", "5", "10", "20", "50"].map((v) => ({ value: v, label: v === "0" ? "None" : `+${v}` }))}
          />
        </div>
        <Footer pending={pending} onClose={onClose} label="Send Feedback" />
      </form>
    </TeacherDialog>
  );
}

function PointsDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const [amount, setAmount] = useState("10");
  const [reason, setReason] = useState("");
  const { pending, run } = useTeacherAction();
  return (
    <TeacherDialog open onOpenChange={(o) => !o && onClose()} icon="⭐" title="Add Points" subtitle={`Reward ${student.name}`}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => awardPointsAction({ studentId: student.id, amount: Number(amount), reason: reason.trim() || undefined }), onClose);
        }}
      >
        <div>
          <FieldLabel>Points</FieldLabel>
          <PillChoice
            name="Points"
            value={["5", "10", "25", "50", "100"].includes(amount) ? amount : ""}
            onChange={setAmount}
            options={["5", "10", "25", "50", "100"].map((v) => ({ value: v, label: `+${v}` }))}
          />
          <input
            aria-label="Custom points"
            type="number"
            min={1}
            max={1000}
            className="t-field mt-2"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="pts-reason">Reason</FieldLabel>
          <input id="pts-reason" className="t-field" maxLength={200} placeholder="For excellent performance!" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <Footer pending={pending} onClose={onClose} label="Add Points" />
      </form>
    </TeacherDialog>
  );
}

function DetailsDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const [name, setName] = useState(student.name);
  const [instrument, setInstrument] = useState<string>(student.instrument ?? "");
  const [skill, setSkill] = useState<string>(student.skillLevel ?? "");
  const [house, setHouse] = useState<string>(student.house ?? "");
  const { pending, run } = useTeacherAction();
  return (
    <TeacherDialog open onOpenChange={(o) => !o && onClose()} icon="📅" title="Student Details" subtitle="Instrument, level and house">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () =>
              updateStudentAction({
                studentId: student.id,
                name,
                primaryInstrument: (instrument || null) as Instrument | null,
                skillLevel: (skill || null) as SkillLevel | null,
                house: (house || null) as House | null,
              }),
            onClose,
          );
        }}
      >
        <div>
          <FieldLabel htmlFor="sd-name" required>Name</FieldLabel>
          <input id="sd-name" className="t-field" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="sd-instrument">Instrument</FieldLabel>
            <select id="sd-instrument" className="t-field" value={instrument} onChange={(e) => setInstrument(e.target.value)}>
              <option value="">Not set</option>
              {INSTRUMENT_VALUES.map((v) => (
                <option key={v} value={v}>{formatInstrument(v)}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="sd-skill">Skill level</FieldLabel>
            <select id="sd-skill" className="t-field" value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="">Not set</option>
              {SKILL_LEVEL_VALUES.map((v) => (
                <option key={v} value={v}>{formatSkillLevel(v)}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <FieldLabel>House</FieldLabel>
          <PillChoice
            name="House"
            value={house}
            onChange={setHouse}
            options={[{ value: "", label: "None" }, ...HOUSE_OPTIONS.map((h) => ({ value: h, label: HOUSE_LABEL[h] }))]}
          />
        </div>
        <Footer pending={pending} onClose={onClose} label="Save Details" />
      </form>
    </TeacherDialog>
  );
}

export function HomeworkToggle({ id, completed }: { id: string; completed: boolean }) {
  const { pending, run } = useTeacherAction();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(() => setHomeworkStatusAction({ homeworkId: id, completed: !completed }))}
      className={
        completed
          ? "rounded-full bg-green-500/20 px-3 py-1 text-xs font-black text-green-300 ring-1 ring-green-500/40"
          : "rounded-full bg-white/[0.07] px-3 py-1 text-xs font-black text-violet-100 hover:bg-white/15"
      }
    >
      {pending ? "…" : completed ? "✓ Done" : "Mark done"}
    </button>
  );
}
