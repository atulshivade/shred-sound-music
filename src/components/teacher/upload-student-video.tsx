"use client";

import { useState } from "react";
import { Info, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import {
  CharCount,
  FieldLabel,
  PillChoice,
  TeacherDialog,
  primaryBtn,
  secondaryBtn,
  useTeacherAction,
} from "@/components/teacher/dialog";
import { CATEGORY_OPTIONS, categoryOf, instrumentFor, type VideoCategory } from "@/components/teacher/video-category";
import { VideoSourceField, useVideoSource } from "@/components/teacher/video-source";
import { teacherUploadVideoAction } from "@/lib/teacher-actions";
import type { StudentOption } from "@/lib/teacher-data";

/** "Showcase your talented students": a teacher upload goes live without review. */
export function UploadStudentVideoButton({
  students,
  defaultStudentId,
  className,
  label = "Upload Video",
}: {
  students: StudentOption[];
  defaultStudentId?: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? "grad-cta inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black text-white shadow-lg shadow-fuchsia-900/40"}
      >
        <UploadCloud className="h-4 w-4" /> {label}
      </button>
      {open && (
        <UploadDialog
          students={students}
          defaultStudentId={defaultStudentId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function UploadDialog({
  students,
  defaultStudentId,
  onClose,
}: {
  students: StudentOption[];
  defaultStudentId?: string;
  onClose: () => void;
}) {
  const initialStudent = students.find((s) => s.id === defaultStudentId) ?? students[0];
  const [studentId, setStudentId] = useState(initialStudent?.id ?? "");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<VideoCategory>(
    initialStudent?.instrument ? categoryOf(initialStudent.instrument) : "PIANO",
  );
  const [consent, setConsent] = useState(false);
  const src = useVideoSource();
  const { pending, run } = useTeacherAction();
  const busy = pending || src.uploading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) return toast.error("Choose the student in the video");
    if (!title.trim()) return toast.error("Add a title");
    if (!consent) return toast.error("Confirm you have consent to upload this video");
    const video = await src.resolve(title);
    if (!video) return;
    const student = students.find((s) => s.id === studentId);
    run(
      () =>
        teacherUploadVideoAction({
          studentId,
          title: title.trim(),
          caption: caption.trim() || undefined,
          instrument: instrumentFor(category, student?.instrument),
          consent: true,
          ...video,
        }),
      onClose,
    );
  }

  return (
    <TeacherDialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      icon="🎬"
      title="Upload Student Video"
      subtitle="Showcase your talented students! 💜"
    >
      <form onSubmit={submit} className="space-y-4">
        <VideoSourceField src={src} id="teacher-upload" compact />
        <div>
          <FieldLabel htmlFor="tu-student" required>Student</FieldLabel>
          {students.length === 0 ? (
            <p className="t-tile px-3 py-2.5 text-sm text-violet-200/70">No students have signed up yet.</p>
          ) : (
            <select
              id="tu-student"
              className="t-field"
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                const s = students.find((x) => x.id === e.target.value);
                if (s?.instrument) setCategory(categoryOf(s.instrument));
              }}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <div>
          <FieldLabel htmlFor="tu-title" required>Title</FieldLabel>
          <input
            id="tu-title"
            className="t-field"
            maxLength={60}
            placeholder="e.g. Amazing Piano Performance!"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <CharCount value={title} max={60} />
        </div>
        <div>
          <FieldLabel htmlFor="tu-caption">Description</FieldLabel>
          <textarea
            id="tu-caption"
            className="t-field"
            rows={3}
            maxLength={300}
            placeholder="Tell us something about this performance… (e.g. song, or special note)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <CharCount value={caption} max={300} />
        </div>
        <div>
          <FieldLabel required>Category</FieldLabel>
          <PillChoice name="Category" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="h-5 w-5 accent-fuchsia-500"
          />
          I have consent to upload this video.
          <span title="Parents or guardians agreed to the student appearing in the feed.">
            <Info className="h-4 w-4 text-violet-300" />
          </span>
        </label>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryBtn}>
            Cancel
          </button>
          <button type="submit" disabled={busy || students.length === 0} className={primaryBtn}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            {src.uploading ? "Uploading…" : pending ? "Publishing…" : "Upload Video"}
          </button>
        </div>
      </form>
    </TeacherDialog>
  );
}
