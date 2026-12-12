import Link from "next/link";
import type { ReactNode } from "react";
import { Bot, ChevronsUpDown, Plus } from "lucide-react";
import type { SessionUser } from "@/lib/session";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";
import { BotSwitcher } from "./bot-switcher";
import { Toaster } from "./toaster";
import { OpenCommandPalette } from "./open-command-palette";
import { SideNav, type SideNavItem } from "./side-nav";
import { ShellTitle } from "./shell-title";
import { UserMenu } from "./user-menu";

const defaultNav: SideNavItem[] = [
  { label: "Bots", href: "/", icon: "bots" },
  { label: "Integrations", href: "/integrations", icon: "integrations" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

export function DashboardShell({ user, children, navItems = defaultNav }: { user: SessionUser; children: ReactNode; navItems?: SideNavItem[] }) {
  return (
    <div className="min-h-screen bg-neutral-50 text-black dark:bg-black dark:text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-white dark:bg-neutral-950 lg:flex">
        <Link href="/settings" className="flex h-14 items-center gap-2 px-3 hover:bg-neutral-100 dark:hover:bg-neutral-900">
          {user.avatar ? <img src={user.avatar} alt="" className="size-6 rounded-full" /> : <span className="grid size-6 place-items-center rounded-full bg-black text-xs font-medium text-white dark:bg-white dark:text-black">{user.name.slice(0, 1).toUpperCase()}</span>}
          <span className="max-w-28 truncate text-sm font-medium">{user.name}</span>
          <span className="rounded-full border bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">Personal</span>
          <ChevronsUpDown size={14} className="ml-auto text-neutral-400" />
        </Link>
        <div className="px-3 pb-2">
          <OpenCommandPalette />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SideNav items={navItems} />
        </div>
        <UserMenu user={user} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b bg-neutral-50/95 backdrop-blur dark:bg-black/95">
          <div className="relative flex h-12 items-center gap-2 px-3 sm:px-4 lg:px-5">
            <Link href="/" aria-label="mini bots home" className="grid size-8 place-items-center rounded-md lg:hidden">
              <span className="grid size-7 place-items-center rounded-md bg-black text-white dark:bg-white dark:text-black"><Bot size={15} /></span>
            </Link>
            <div className="min-w-0 flex-1">
              <BotSwitcher />
            </div>
            <ShellTitle />
            <div className="flex flex-1 items-center justify-end gap-2">
              <ThemeToggle />
              <Link href="/new" className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium hover:bg-neutral-200/70 dark:hover:bg-neutral-900 sm:inline-flex">
                <Plus size={15} />Create New
              </Link>
            </div>
          </div>
          <SideNav items={navItems} mobile />
        </header>
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      <CommandPalette />
      <Toaster />
    </div>
  );
}
