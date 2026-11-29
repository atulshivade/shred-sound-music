"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ClipboardCheck, Eye, HeartPulse, LogOut, MoreVertical, Trophy } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TRIGGER_CLASS =
  "grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-violet-100 hover:bg-white/15";

const noopSubscribe = () => () => {};

/**
 * Teacher "⋮" menu. Radix menus render different ids / markup on the server
 * and client in dev, which caused intermittent hydration mismatches (and the
 * button briefly missing). So the server always sends a plain placeholder
 * button and the real dropdown takes over once mounted on the client.
 */
export function TeacherSettingsMenu({
  name,
  email,
  signOutAction,
}: {
  name: string;
  email: string;
  signOutAction: () => Promise<void>;
}) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!mounted) {
    return (
      <button type="button" disabled aria-label="Settings menu" className={TRIGGER_CLASS}>
        <MoreVertical className="h-5 w-5" />
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Settings menu" className={TRIGGER_CLASS}>
          <MoreVertical className="h-5 w-5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="teacher-app w-60 border-violet-400/20 bg-[#1c1538]">
        <DropdownMenuLabel>
          <div className="font-black">{name}</div>
          <div className="text-xs font-normal text-violet-200/60">{email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/admin/evaluate">
            <ClipboardCheck className="h-4 w-4" /> Review studio (scores)
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/admin/levels">
            <Trophy className="h-4 w-4" /> Levels &amp; rewards
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/admin/health">
            <HeartPulse className="h-4 w-4" /> Test Agent
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/feed">
            <Eye className="h-4 w-4" /> Preview student app
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full cursor-pointer">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
