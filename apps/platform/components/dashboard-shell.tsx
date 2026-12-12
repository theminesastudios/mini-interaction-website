import Link from "next/link";
import type { ReactNode } from "react";
import { Bot } from "lucide-react";
import type { SessionUser } from "@/lib/session";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";
import { BotSwitcher } from "./bot-switcher";
import { Toaster } from "./toaster";

export function DashboardShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur dark:bg-black/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-7 place-items-center rounded-md bg-black text-white dark:bg-white dark:text-black"><Bot size={16} /></span>
            <span className="hidden sm:inline">mini bots</span>
          </Link>
          <div className="mx-3 h-5 w-px bg-neutral-200 dark:bg-neutral-800" />
          <span className="hidden text-sm text-neutral-500 dark:text-neutral-400 sm:inline">{user.name}</span>
          <span className="text-neutral-300 dark:text-neutral-700">/</span>
          <BotSwitcher />
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center rounded-md border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400 sm:flex">⌘K</div>
            <ThemeToggle />
            {user.avatar ? <img src={user.avatar} alt="" className="hidden size-8 rounded-full border sm:block" /> : null}
            <form action="/api/auth/discord/logout" method="post">
              <button className="rounded-md border px-2.5 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900">Log out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <CommandPalette />
      <Toaster />
    </div>
  );
}
