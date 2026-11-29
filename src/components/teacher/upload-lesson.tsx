"use client";

import { useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FileText, Loader2, Trash2, Upload, Video } from "lucide-react";
import { toast } from "sonner";
import { CharCount, FieldLabel, TeacherDialog, secondaryBtn, primaryBtn, useTeacherAction } from "@/components/teacher/dialog";
import { VideoSourceField, useVideoSource } from "@/components/teacher/video-source";
import { createLessonAction, deleteLessonAction } from "@/lib/teacher-actions";
import { LESSON_CATEGORY_OPTIONS, LESSON_LEVEL_OPTIONS, SONG_CATEGORY_OPTIONS } from "@/lib/validators";
import { LESSON_CATEGORY_LABELS, LESSON_LEVEL_LABELS, SONG_CATEGORY_LABELS } from "@/components/teacher/format";

type Category = (typeof LESSON_CATEGORY_OPTIONS)[number];
type Level = (typeof LESSON_LEVEL_OPTIONS)[number];
type SongCategory = (typeof SONG_CATEGORY_OPTIONS)[number];

const MAX_PDF_BYTES = 25 * 1024 * 1024;

export function UploadLessonLauncher({
  initialOpen = false,
  defaultCategory = "PIANO",
  defaultLevel = "BEGINNER",
}: {
  initialOpen?: boolean;
  defaultCategory?: Category;
  defaultLevel?: Level;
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
        className="grad-cta inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black text-white shadow-lg shadow-fuchsia-900/40"
      >
        <Video className="h-4 w-4" /> Upload Learn Video
      </button>
      {open && <UploadLessonDialog defaultCategory={defaultCategory} defaultLevel={defaultLevel} onClose={close} />}
    </>
  );
}

function UploadLessonDialog({
  defaultCategory,
  defaultLevel,
  onClose,
}: {
  defaultCategory: Category;
  defaultLevel: Level;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [level, setLevel] = useState<Level>(defaultLevel);
  const [songCategory, setSongCategory] = useState<SongCategory | "">("");
  const [access, setAccess] = useState<"FREE" | "PAID">("FREE");
  const [notesFile, setNotesFile] = useState<File | null>(null);
  const [notesLink, setNotesLink] = useState("");
  const [notesUploading, setNotesUploading] = useState(false);
  const pdfInput = useRef<HTMLInputElement | null>(null);
  const src = useVideoSource();
  const { pending, run } = useTeacherAction();
  const busy = pending || src.uploading || notesUploading;

  async function uploadNotes(): Promise<string | null | undefined> {
    if (!notesFile) return notesLink.trim() || null;
    setNotesUploading(true);
    try {
      const body = new FormData();
      body.append("file", notesFile);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        toast.error(json.error ?? "Could not upload the PDF — paste a link to the notes instead");
        return undefined;
      }
      return json.url;
    } finally {
      setNotesUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3) return toast.error("Add a headline");
    const video = await src.resolve(title);
    if (!video) return;
    const notesUrl = await uploadNotes();
    if (notesUrl === undefined) return;
    run(
      () =>
        createLessonAction({
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          level,
          songCategory: songCategory || null,
          access,
          notesUrl,
          ...video,
        }),
      onClose,
    );
  }

  return (
    <TeacherDialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      icon="☁️"
      title="Upload New Lesson"
      subtitle="Add a lesson video to the student Learn library"
      wide
    >
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-[minmax(0,15rem)_1fr]">
        <div className="space-y-3">
          <VideoSourceField src={src} id="lesson-upload" compact />
          <input
            ref={pdfInput}
            type="file"
            accept="application/pdf"
            className="sr-only"
            aria-label="Lesson notes PDF"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              if (f && f.size > MAX_PDF_BYTES) {
                toast.error("PDF notes must be under 25MB");
                return;
              }
              setNotesFile(f);
            }}
          />
          {notesFile ? (
            <div className="t-tile flex items-center gap-2 px-3 py-2 text-xs font-bold">
              <FileText className="h-4 w-4 shrink-0 text-fuchsia-300" />
              <span className="min-w-0 flex-1 truncate">{notesFile.name}</span>
              <button type="button" aria-label="Remove notes" onClick={() => setNotesFile(null)} className="text-rose-300">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => pdfInput.current?.click()} className={`${secondaryBtn} w-full rounded-full py-2`}>
              <FileText className="h-4 w-4" /> Upload Notes (PDF)
            </button>
          )}
          {!notesFile && (
            <input
              aria-label="Or link to notes"
              type="url"
              className="t-field text-xs"
              placeholder="…or paste a link to the notes"
              value={notesLink}
              onChange={(e) => setNotesLink(e.target.value)}
            />
          )}
        </div>

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="ls-title" required>Headline</FieldLabel>
            <input
              id="ls-title"
              className="t-field"
              maxLength={80}
              placeholder="e.g. Twinkle Twinkle Little Star"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="ls-desc">Description</FieldLabel>
            <textarea
              id="ls-desc"
              className="t-field"
              rows={2}
              maxLength={500}
              placeholder="Tell us about this lesson…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <CharCount value={description} max={500} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ls-cat">Category</FieldLabel>
              <select id="ls-cat" className="t-field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {LESSON_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {LESSON_CATEGORY_LABELS[c].emoji} {LESSON_CATEGORY_LABELS[c].name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="ls-level">Level</FieldLabel>
              <select id="ls-level" className="t-field" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                {LESSON_LEVEL_OPTIONS.map((l) => (
                  <option key={l} value={l}>{LESSON_LEVEL_LABELS[l].name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="ls-song">Song category</FieldLabel>
            <select
              id="ls-song"
              className="t-field"
              value={songCategory}
              onChange={(e) => setSongCategory(e.target.value as SongCategory | "")}
            >
              <option value="">None</option>
              {SONG_CATEGORY_OPTIONS.map((s) => (
                <option key={s} value={s}>{SONG_CATEGORY_LABELS[s].name}</option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-black">Access Type</legend>
            <div className="flex flex-wrap gap-5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="radio" name="access" className="h-4 w-4 accent-fuchsia-500" checked={access === "FREE"} onChange={() => setAccess("FREE")} />
                Free
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="radio" name="access" className="h-4 w-4 accent-fuchsia-500" checked={access === "PAID"} onChange={() => setAccess("PAID")} />
                👑 Paid (Unlock with Payment)
              </label>
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button type="button" onClick={onClose} disabled={busy} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {src.uploading ? "Uploading video…" : notesUploading ? "Uploading notes…" : "Upload"}
            </button>
          </div>
        </div>
      </form>
    </TeacherDialog>
  );
}

export function DeleteLessonButton({ id, title }: { id: string; title: string }) {
  const { pending, run } = useTeacherAction();
  return (
    <button
      type="button"
      aria-label={`Delete ${title}`}
      disabled={pending}
      onClick={() => {
        if (window.confirm(`Remove "${title}" from the Learn library?`)) run(() => deleteLessonAction(id));
      }}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </button>
  );
}
