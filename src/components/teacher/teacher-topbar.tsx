import Link from "next/link";
import { signOut } from "@/lib/auth";
import { NotificationsPanel } from "@/components/teacher/notifications-panel";
import { TeacherSettingsMenu } from "@/components/teacher/settings-menu";
import type { TeacherNotification } from "@/lib/teacher-data";

export function TeacherTopbar({
  name,
  email,
  notifications,
}: {
  name: string;
  email: string;
  notifications: TeacherNotification[];
}) {
  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-violet-400/10 bg-[#0e0a1f]/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <Link href="/admin" aria-label="Shred Sound Music — teacher home" className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-fuchsia-500 text-lg shadow-lg shadow-fuchsia-900/40"
          >
            🎵
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-black tracking-tight">SHRED SOUND</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-fuchsia-300">
              Teacher Studio
            </span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <NotificationsPanel items={notifications} />
          <TeacherSettingsMenu name={name} email={email} signOutAction={signOutAction} />
        </div>
      </div>
    </header>
  );
}

/** Title row under the top bar: optional back link, heading, right-side slot. */
export function PageTitle({
  title,
  subtitle,
  back,
  right,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 pb-1 pt-4">
      {back && (
        <Link
          href={back}
          aria-label="Back"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-lg hover:bg-white/15"
        >
          ←
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-black tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-violet-200/70">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
