"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { TeacherActionResult } from "@/lib/teacher-actions";

/** Purple modal chrome shared by every teacher form. */
export function TeacherDialog({
  open,
  onOpenChange,
  icon,
  title,
  subtitle,
  children,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "teacher-app max-h-[92dvh] overflow-y-auto rounded-3xl border border-fuchsia-500/40 bg-gradient-to-b from-[#2a1a55] to-[#160f2e] p-5 text-white shadow-[0_0_60px_-10px_rgb(168_85_247/0.6)] sm:p-6",
          wide ? "max-w-[min(56rem,calc(100vw-1.5rem))]" : "max-w-[min(36rem,calc(100vw-1.5rem))]",
        )}
      >
        <div className="flex items-center gap-3 pr-8">
          <span
            aria-hidden
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-3xl shadow-lg shadow-fuchsia-900/50"
          >
            {icon}
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-xl font-black sm:text-2xl">{title}</DialogTitle>
            {subtitle ? (
              <DialogDescription className="mt-1 text-sm text-violet-200/80">{subtitle}</DialogDescription>
            ) : (
              <DialogDescription className="sr-only">{title}</DialogDescription>
            )}
          </div>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  required = false,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline gap-1 text-sm font-black text-white">
      {children}
      {required && <span className="text-rose-400">*</span>}
      {hint && <span className="text-xs font-semibold text-violet-200/60">{hint}</span>}
    </label>
  );
}

export function CharCount({ value, max }: { value: string; max: number }) {
  return (
    <p className="mt-1 text-right text-xs text-violet-200/60">
      {value.length}/{max}
    </p>
  );
}

export function PillChoice<T extends string>({
  value,
  options,
  onChange,
  name,
}: {
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-xl border px-4 py-2 text-sm font-bold transition-colors",
            value === o.value
              ? "border-fuchsia-400 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-fuchsia-900/40"
              : "border-violet-400/25 bg-white/[0.04] text-violet-100 hover:border-violet-300/50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const primaryBtn =
  "grad-cta inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black text-white shadow-lg shadow-fuchsia-900/40 transition-opacity hover:opacity-95 disabled:opacity-50";
export const secondaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-2xl border border-violet-400/30 bg-white/[0.06] px-5 py-3 text-sm font-black text-white transition-colors hover:bg-white/10 disabled:opacity-50";

/**
 * Runs a teacher server action with toast feedback and a router refresh.
 * Returns `true` on success so the caller can close its dialog.
 */
export function useTeacherAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function run(action: () => Promise<TeacherActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (res.message) toast.success(res.message);
      onSuccess?.();
      router.refresh();
    });
  }
  return { pending, run };
}
