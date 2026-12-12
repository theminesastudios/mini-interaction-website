"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronsUpDown, ExternalLink, Plus, Search } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { BotIcon, GridIcon, HelpCircleIcon, Home01Icon, KeyRoundIcon, PlugIcon, RocketIcon, Search01Icon, Settings01Icon, SparklesIcon, TerminalIcon } from "@hugeicons/core-free-icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppShell, AppShellMain, AppShellRail, AppShellSidebar } from "@/components/neo/devin/app-shell";
import { AppRail } from "@/components/neo/devin/app-rail";
import { SessionItem } from "@/components/neo/devin/session-item";
import { Avatar } from "@/components/neo/ui/avatar";
import { Button, Card, Field, Input, StatusDot, Textarea } from "@/components/ui";
import { DemoCommandEditor } from "./editor";

type DemoTab = "Overview" | "Commands" | "Environment" | "Deployments" | "Settings";

const tabs: DemoTab[] = ["Overview", "Commands", "Environment", "Deployments", "Settings"];
const provisioning = ["Validate token", "Create Vercel project", "Write secrets", "Connect MongoDB", "Deploy runtime", "Wire Discord", "Go live"];

function ConnectionRow({ name, detail, action }: { name: string; detail: string; action: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{name}</div>
        <div className="truncate text-xs text-text-secondary">{detail}</div>
      </div>
      <span className="shrink-0 rounded-md border px-2 py-1 text-xs text-text-secondary">{action}</span>
    </div>
  );
}

function Overview({ selectTab }: { selectTab: (tab: DemoTab) => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="grid content-start gap-4">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Runtime status</h2>
              <div className="mt-2 flex items-center gap-2 text-sm"><StatusDot status="live" />Live</div>
            </div>
            <span className="inline-flex items-center gap-1 text-sm text-text-secondary"><ExternalLink size={14} />welcome-bot.vercel.app</span>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Health</h2>
          <div className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between"><span>Database</span><span>Connected</span></div>
            <div className="flex justify-between"><span>Discord token</span><span>Valid</span></div>
            <div className="flex justify-between"><span>Interactions endpoint</span><span>Configured</span></div>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Provisioning</h2>
          <div className="mt-4 grid gap-2">
            {provisioning.map((step) => (
              <div key={step} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                <span>{step}</span>
                <span className="text-emerald-600 dark:text-emerald-400">done</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="grid content-start gap-4">
        <Card>
          <div className="border-b px-4 py-3">
            <h2 className="font-semibold">Connections</h2>
            <p className="mt-1 text-xs text-text-secondary">Accounts and services used by this bot.</p>
          </div>
          <ConnectionRow name="Discord" detail="Signed in as Neo · application validated" action="Connected" />
          <ConnectionRow name="Vercel" detail="sci-projects team · env and deployments" action="Connected" />
          <ConnectionRow name="MongoDB Atlas" detail="MONGODB_URI detected on the project" action="Connected" />
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Invite link</h2>
          <Button variant="secondary" className="mt-3 w-full"><ExternalLink size={14} />Open Discord invite</Button>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Next steps</h2>
          <div className="mt-3 grid gap-2 text-sm">
            <button className="text-left underline" onClick={() => selectTab("Commands")}>Create a slash command</button>
            <button className="text-left underline" onClick={() => selectTab("Environment")}>Add USER_* variables</button>
            <button className="text-left underline" onClick={() => selectTab("Deployments")}>View deployments</button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Commands() {
  return (
    <div className="grid gap-4">
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" className="border-black dark:border-white">hello</Button>
          <Button variant="ghost">welcome</Button>
          <Button variant="secondary" className="ml-auto"><Plus size={14} />New command</Button>
        </div>
      </Card>
      <DemoCommandEditor />
    </div>
  );
}

function Environment() {
  return (
    <div className="grid gap-4">
      <Card>
        <div className="flex gap-5 border-b px-4 pt-3 text-sm">
          <span className="-mb-px border-b-2 border-black pb-2 font-medium dark:border-white">Create new</span>
          <span className="pb-2 text-text-secondary">USER variables</span>
        </div>
        <div className="border-b px-4 py-4">
          <div className="text-sm font-medium">Sensitive</div>
          <p className="mt-1 text-sm text-text-secondary">If enabled, the value is hidden after creation. Environment changes apply on the next deployment.</p>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="flex h-6 w-11 items-center rounded-full bg-tint-primary p-0.5"><span className="size-5 rounded-full bg-bg-page shadow " /></span>
            Disabled
          </div>
        </div>
        <div className="border-b px-4 py-4">
          <div className="text-sm font-medium">Environments</div>
          <div className="mt-3 flex h-10 items-center rounded-md border bg-bg-elevated px-3 text-sm ">All Environments</div>
        </div>
        <div className="px-4 py-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <Field label="Key"><Input readOnly value="USER_WELCOME_TEXT" /></Field>
            <Field label="Value"><Input readOnly value="Welcome to the server" /></Field>
            <Button>Add</Button>
          </div>
        </div>
      </Card>
      <Card>
        <div className="grid divide-y">
          {[
            ["USER_WELCOME_TEXT", "••••••••••••", "sensitive"],
            ["USER_MEMBER_ROLE_ID", "123456789012345678", "plain"],
            ["USER_LOG_CHANNEL_ID", "876543210987654321", "plain"],
          ].map(([key, value, type]) => (
            <div key={key} className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_1fr_110px_72px] sm:items-center">
              <div className="font-mono text-sm">{key}</div>
              <div className="truncate text-sm text-text-secondary">{value}</div>
              <div className="text-sm text-text-secondary">{type}</div>
              <Button variant="secondary" className="h-8">Edit</Button>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>Latest environment redeploy</span>
          <span className="text-emerald-600 dark:text-emerald-400">Ready · 12 seconds ago</span>
        </div>
      </Card>
    </div>
  );
}

function Deployments() {
  return (
    <Card>
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-semibold">Deployments</h2>
        <Button variant="secondary">Refresh</Button>
      </div>
      <div className="grid divide-y">
        {[
          ["dpl_9xk2m4", "Ready", "Update USER_WELCOME_TEXT", "12 seconds ago"],
          ["dpl_2ab7q1", "Ready", "Initial production runtime", "4 minutes ago"],
          ["dpl_7zz1r8", "Error", "Waiting for MONGODB_URI", "9 minutes ago"],
        ].map(([id, state, message, age]) => (
          <div key={id} className="grid gap-2 px-4 py-3 sm:grid-cols-[110px_90px_1fr_auto] sm:items-center">
            <span className="font-mono text-xs">{id}</span>
            <span className={state === "Error" ? "text-sm text-red-600 dark:text-red-400" : "text-sm text-emerald-600 dark:text-emerald-400"}>{state}</span>
            <span className="truncate text-sm">{message}</span>
            <span className="text-sm text-text-secondary">{age}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Settings() {
  return (
    <div className="grid max-w-3xl gap-4">
      <Card className="p-5">
        <h2 className="font-semibold">Bot settings</h2>
        <div className="mt-4 flex items-end gap-2">
          <div className="flex-1"><Field label="Display name"><Input readOnly value="welcome-bot" /></Field></div>
          <Button>Save</Button>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold">Rotate Discord token</h2>
        <p className="mt-1 text-sm text-text-secondary">Writes the replacement directly to the sensitive Vercel environment variable and redeploys.</p>
        <div className="mt-4 flex items-end gap-2">
          <div className="flex-1"><Field label="New bot token"><Input readOnly type="password" value="" placeholder="Paste replacement token" /></Field></div>
          <Button disabled>Rotate</Button>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold text-red-700 dark:text-red-300">Disconnect and delete</h2>
        <p className="mt-1 text-sm text-text-secondary">Removes the platform record and optionally deletes the Vercel project.</p>
        <div className="mt-4 grid gap-3">
          <Field label="Type welcome-bot to confirm"><Input readOnly placeholder="welcome-bot" /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" readOnly />Also delete the Vercel project</label>
          <Button variant="danger" disabled>Delete bot</Button>
        </div>
      </Card>
    </div>
  );
}

export function DemoDashboard() {
  const [tab, setTab] = useState<DemoTab>("Overview");
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = mobileNavRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current) nav.scrollLeft = Math.max(0, current.offsetLeft - 12);
  }, [tab]);

  const navItems = [
    { tab: "Overview" as DemoTab, icon: GridIcon },
    { tab: "Commands" as DemoTab, icon: TerminalIcon },
    { tab: "Environment" as DemoTab, icon: KeyRoundIcon },
    { tab: "Deployments" as DemoTab, icon: RocketIcon },
    { tab: "Settings" as DemoTab, icon: Settings01Icon },
  ];

  const nav = (mobile = false) => (
    <nav ref={mobile ? mobileNavRef : undefined} className={mobile ? "flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden" : "grid gap-0.5 px-2 py-2"} aria-label="Demo bot sections">
      {navItems.map((item) => {
        const current = tab === item.tab;
        return (
          <button
            key={item.tab}
            aria-current={current ? "page" : undefined}
            className={`${mobile ? "h-9 shrink-0" : "h-9"} flex items-center gap-2.5 rounded-[10px] px-2.5 text-13 ${current ? "bg-tint-secondary font-medium text-text-primary" : "text-text-secondary hover:bg-tint-secondary hover:text-text-primary"}`}
            onClick={() => setTab(item.tab)}
          >
            <HugeiconsIcon icon={item.icon} size={16} strokeWidth={1.5} />
            <span className="truncate">{item.tab === "Environment" ? "Environment Variables" : item.tab}</span>
          </button>
        );
      })}
    </nav>
  );

  const rail = (key: string, label: string, icon: typeof Home01Icon, onClick?: () => void) => ({
    key,
    label,
    icon: <HugeiconsIcon icon={icon} size={18} strokeWidth={1.5} />,
    onClick,
  });

  return (
    <AppShell>
      <AppShellRail className="hidden lg:flex">
        <AppRail
          activeKey="bots"
          items={[
            rail("home", "Home", Home01Icon, () => setTab("Overview")),
            rail("bots", "Bots", BotIcon, () => setTab("Commands")),
            rail("search", "Search", Search01Icon, () => setTab("Commands")),
            rail("integrations", "Integrations", PlugIcon, () => setTab("Overview")),
          ]}
          bottomItems={[
            rail("help", "Help", HelpCircleIcon, () => setTab("Overview")),
            rail("customizations", "Customizations", SparklesIcon, () => setTab("Settings")),
            rail("settings", "Settings", Settings01Icon, () => setTab("Settings")),
          ]}
          avatar={<Avatar alt="Neo" size="sm" shape="round" fallback="N" className="mt-0.5 size-7" />}
        />
      </AppShellRail>

      <AppShellSidebar className="hidden lg:flex">
        <div className="flex items-center gap-2 px-3.5 pb-2 pt-3">
          <Avatar alt="Neo" size="xs" fallback="N" />
          <span className="min-w-0 flex-1 truncate text-md font-semibold text-text-primary-strong">Neo’s projects</span>
          <span className="rounded-md bg-tint-tertiary px-1.5 py-0.5 text-sm text-text-secondary">Personal</span>
        </div>
        <div className="px-2.5 pb-2">
          <div className="flex h-9 w-full items-center gap-2 rounded-lg border border-border-primary bg-bg-elevated px-2.5 text-13 text-text-secondary shadow-l1">
            <Search size={15} />
            <span className="flex-1 text-left">Find</span>
            <kbd className="rounded border border-border-primary px-1.5 text-xs text-text-disabled">⌘K</kbd>
          </div>
        </div>
        <div className="border-b border-border-secondary pb-2">{nav()}</div>
        <div className="flex items-center justify-between px-3.5 pb-1.5 pt-3">
          <span className="text-md font-semibold text-text-primary-strong">Bots</span>
        </div>
        <div className="px-2.5">
          <button type="button" className="flex h-9 w-full items-center gap-1.5 rounded-[10px] bg-tint-secondary px-2.5 text-13 font-medium text-text-primary transition-colors hover:bg-tint-primary">
            <Plus size={15} />
            New bot
          </button>
        </div>
        <div className="mt-2 flex-1 overflow-y-auto px-1.5 pb-2.5">
          <SessionItem title="welcome-bot" status="live" active tabIndex={-1} role="presentation" />
          <SessionItem title="support-bot" status="provisioning" tabIndex={-1} role="presentation" />
        </div>
      </AppShellSidebar>

      <AppShellMain>
        <header className="sticky top-0 z-30 border-b border-border-secondary bg-bg-page/95 backdrop-blur">
          <div className="relative flex h-12 items-center gap-2 px-3 sm:px-4 lg:px-5">
            <div className="min-w-0 flex-1">
              <button className="flex h-8 min-w-0 items-center gap-1 rounded-lg px-2 text-13 font-medium hover:bg-tint-secondary">
                <span className="flex items-center gap-2"><StatusDot status="live" /><span className="max-w-32 truncate">welcome-bot</span></span>
                <ChevronsUpDown size={14} className="shrink-0 text-text-disabled" />
              </button>
            </div>
            <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 text-13 font-medium md:block">{tab === "Environment" ? "Environment Variables" : tab}</div>
            <div className="flex flex-1 items-center justify-end gap-2">
              <ThemeToggle />
              <Link href="/signin" className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-13 font-medium text-text-secondary hover:bg-tint-secondary hover:text-text-primary sm:inline-flex"><Plus size={15} />Create New</Link>
            </div>
          </div>
          {nav(true)}
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
            {tab === "Overview" ? <Overview selectTab={setTab} /> : null}
            {tab === "Commands" ? <Commands /> : null}
            {tab === "Environment" ? <Environment /> : null}
            {tab === "Deployments" ? <Deployments /> : null}
            {tab === "Settings" ? <Settings /> : null}

            <Card className="mt-6 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">Interactive product demo</h2>
                  <p className="mt-1 text-13 text-text-secondary">Local sample data only. Live sign-in connects Discord and Vercel, then stores runtime state in your own services.</p>
                </div>
                <Link href="/signin" className="inline-flex h-8 items-center gap-2 rounded-lg border border-border-primary bg-bg-elevated px-3 text-13 font-medium shadow-l1"><ExternalLink size={14} />Live sign-in</Link>
              </div>
            </Card>
          </div>
        </main>
      </AppShellMain>
    </AppShell>
  );
}
