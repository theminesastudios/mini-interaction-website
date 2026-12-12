"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { BotIcon, HelpCircleIcon, Home01Icon, PlugIcon, Search01Icon, Settings01Icon, SparklesIcon } from "@hugeicons/core-free-icons";
import type { SessionUser } from "@/lib/session";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";
import { BotSwitcher } from "./bot-switcher";
import { Toaster } from "./toaster";
import { OpenCommandPalette } from "./open-command-palette";
import { SideNav, type SideNavItem } from "./side-nav";
import { ShellTitle } from "./shell-title";
import { ShellBotList } from "./shell-bot-list";
import { AppShell, AppShellMain, AppShellRail, AppShellSidebar } from "./neo/devin/app-shell";
import { AppRail } from "./neo/devin/app-rail";
import { Avatar } from "./neo/ui/avatar";

const defaultNav: SideNavItem[] = [
  { label: "Bots", href: "/", icon: "bots" },
  { label: "Integrations", href: "/integrations", icon: "integrations" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

function railIcon(icon: typeof Home01Icon) {
  return <HugeiconsIcon icon={icon} size={18} strokeWidth={1.5} />;
}

function MobileAccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const listener = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [open]);

  return (
    <div ref={rootRef} className="relative lg:hidden">
      <button
        type="button"
        aria-label="Account and navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid size-11 place-items-center rounded-lg hover:bg-tint-secondary"
      >
        {user.avatar ? <img src={user.avatar} alt="" className="size-7 rounded-full object-cover" /> : <Avatar alt={user.name} size="sm" shape="round" fallback={user.name.slice(0, 1).toUpperCase()} className="size-7" />}
      </button>
      {open ? (
        <div className="absolute right-0 top-12 z-50 w-52 rounded-xl bg-bg-elevated p-1 shadow-l2-border">
          <Link href="/new" className="block rounded-lg px-2.5 py-2 text-13 hover:bg-tint-secondary">Create New</Link>
          <Link href="/integrations" className="block rounded-lg px-2.5 py-2 text-13 hover:bg-tint-secondary">Integrations</Link>
          <Link href="/settings" className="block rounded-lg px-2.5 py-2 text-13 hover:bg-tint-secondary">Settings</Link>
          <form action="/api/auth/discord/logout" method="post">
            <button className="w-full rounded-lg px-2.5 py-2 text-left text-13 text-text-red hover:bg-tint-red">Log out</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardShell({ user, children, navItems = defaultNav }: { user: SessionUser; children: ReactNode; navItems?: SideNavItem[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const openPalette = () => window.dispatchEvent(new Event("mini-bot-open-palette"));
  const activeRail = pathname === "/integrations" ? "integrations" : pathname === "/settings" ? "settings" : pathname.startsWith("/bots") ? "bots" : "home";
  const contextualNav = navItems !== defaultNav;

  return (
    <AppShell>
      <AppShellRail className="hidden lg:flex">
        <AppRail
          activeKey={activeRail}
          items={[
            { key: "home", label: "Home", icon: railIcon(Home01Icon), onClick: () => router.push("/") },
            { key: "bots", label: "Bots", icon: railIcon(BotIcon), onClick: () => router.push("/") },
            { key: "search", label: "Search", icon: railIcon(Search01Icon), onClick: openPalette },
            { key: "integrations", label: "Integrations", icon: railIcon(PlugIcon), onClick: () => router.push("/integrations") },
          ]}
          bottomItems={[
            { key: "help", label: "Help", icon: railIcon(HelpCircleIcon), onClick: () => window.open("https://docs.devin.ai", "_blank") },
            { key: "customizations", label: "Customizations", icon: railIcon(SparklesIcon), onClick: () => router.push("/settings") },
            { key: "settings", label: "Settings", icon: railIcon(Settings01Icon), onClick: () => router.push("/settings") },
          ]}
          avatar={(
            <Link href="/settings" aria-label="Account settings" className="mt-0.5">
              {user.avatar ? <img src={user.avatar} alt="" className="size-7 rounded-full object-cover" /> : <Avatar alt={user.name} size="sm" shape="round" fallback={user.name.slice(0, 1).toUpperCase()} className="size-7" />}
            </Link>
          )}
        />
      </AppShellRail>

      <AppShellSidebar className="hidden lg:flex">
        <div className="flex items-center gap-2 px-3.5 pb-2 pt-3">
          {user.avatar ? <img src={user.avatar} alt="" className="size-[18px] rounded-[3px] object-cover" /> : <Avatar alt={user.name} size="xs" fallback={user.name.slice(0, 1).toUpperCase()} />}
          <span className="min-w-0 flex-1 truncate text-md font-semibold text-text-primary-strong">{user.name}</span>
          <span className="rounded-md bg-tint-tertiary px-1.5 py-0.5 text-sm text-text-secondary">Personal</span>
        </div>
        <div className="px-2.5 pb-2">
          <OpenCommandPalette />
        </div>
        {contextualNav ? (
          <div className="border-b border-border-secondary pb-2">
            <SideNav items={navItems} />
          </div>
        ) : null}
        <ShellBotList />
      </AppShellSidebar>

      <AppShellMain>
        <header className="sticky top-0 z-30 border-b border-border-secondary bg-bg-page/95 backdrop-blur">
          <div className="relative flex h-12 items-center gap-2 px-3 sm:px-4 lg:px-5">
            <div className="min-w-0 flex-1">
              <BotSwitcher />
            </div>
            <ShellTitle />
            <div className="flex flex-1 items-center justify-end gap-2">
              <ThemeToggle />
              <MobileAccountMenu user={user} />
              <Link href="/new" className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-13 font-medium text-text-secondary transition-colors hover:bg-tint-secondary hover:text-text-primary sm:inline-flex">
                <Plus size={15} />Create New
              </Link>
            </div>
          </div>
          {contextualNav ? <SideNav items={navItems} mobile /> : null}
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </AppShellMain>
      <CommandPalette />
      <Toaster />
    </AppShell>
  );
}
