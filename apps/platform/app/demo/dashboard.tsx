"use client";

import Link from "next/link";
import { useState } from "react";
import { Bot, ChevronDown, ExternalLink, Plus, Search, Triangle } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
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
        <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">{detail}</div>
      </div>
      <span className="shrink-0 rounded-md border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">{action}</span>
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
            <span className="inline-flex items-center gap-1 text-sm text-neutral-500 dark:text-neutral-400"><ExternalLink size={14} />welcome-bot.vercel.app</span>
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
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Accounts and services used by this bot.</p>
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
      <Card className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Environment variables</h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">USER_* values are written to the bot’s Vercel project and available in templates.</p>
          </div>
          <Button>Add variable</Button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <Field label="Key"><Input readOnly value="USER_WELCOME_TEXT" /></Field>
          <Field label="Value"><Input readOnly value="Welcome to the server" /></Field>
          <label className="flex min-h-9 items-end gap-2 pb-1 text-sm"><input type="checkbox" readOnly />Sensitive</label>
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
              <div className="truncate text-sm text-neutral-500 dark:text-neutral-400">{value}</div>
              <div className="text-sm text-neutral-500 dark:text-neutral-400">{type}</div>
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
            <span className="text-sm text-neutral-500 dark:text-neutral-400">{age}</span>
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
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Writes the replacement directly to the sensitive Vercel environment variable and redeploys.</p>
        <div className="mt-4 flex items-end gap-2">
          <div className="flex-1"><Field label="New bot token"><Input readOnly type="password" value="" placeholder="Paste replacement token" /></Field></div>
          <Button disabled>Rotate</Button>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold text-red-700 dark:text-red-300">Disconnect and delete</h2>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Removes the platform record and optionally deletes the Vercel project.</p>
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
  const [tab, setTab] = useState<DemoTab>("Commands");

  return (
    <main className="min-h-screen bg-white text-black dark:bg-black dark:text-white">
      <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur dark:bg-black/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href="/signin" className="flex items-center gap-2 font-semibold">
            <span className="grid size-7 place-items-center rounded-md bg-black text-white dark:bg-white dark:text-black"><Bot size={16} /></span>
            <span className="hidden sm:inline">mini bots</span>
          </Link>
          <span className="text-neutral-300 dark:text-neutral-700">/</span>
          <button className="flex h-9 min-w-0 items-center gap-1 rounded-md border px-2 text-sm">
            <span className="max-w-24 truncate sm:max-w-36">Neo’s projects</span><ChevronDown size={14} />
          </button>
          <span className="hidden text-neutral-300 dark:text-neutral-700 sm:inline">/</span>
          <button className="hidden h-9 min-w-0 items-center gap-1 rounded-md border px-2 text-sm sm:flex">
            <span className="max-w-36 truncate">welcome-bot</span><ChevronDown size={14} />
          </button>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden h-8 items-center gap-2 rounded-md border px-2 text-sm text-neutral-500 dark:text-neutral-400 md:flex"><Search size={14} />Search <span className="text-xs">⌘K</span></div>
            <ThemeToggle />
            <div className="grid size-8 place-items-center rounded-full bg-black text-sm font-medium text-white dark:bg-white dark:text-black">N</div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-full border bg-neutral-100 dark:bg-neutral-900"><Bot size={18} /></div>
            <div>
              <div className="flex items-center gap-2"><StatusDot status="live" /><h1 className="text-xl font-semibold tracking-tight">welcome-bot</h1></div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">welcome-bot.vercel.app · demo data</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/signin" className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium"><Triangle size={14} />Connect Vercel</Link>
            <Link href="/signin" className="inline-flex h-9 items-center gap-2 rounded-md bg-black px-3 text-sm font-medium text-white dark:bg-white dark:text-black">Connect Discord</Link>
          </div>
        </div>

        <nav className="mb-6 flex gap-1 overflow-x-auto border-b" aria-label="Demo bot sections">
          {tabs.map((item) => (
            <button
              key={item}
              aria-current={tab === item ? "page" : undefined}
              className={`border-b-2 px-3 py-2 text-sm ${tab === item ? "border-black text-black dark:border-white dark:text-white" : "border-transparent text-neutral-500 dark:text-neutral-400 hover:border-black hover:text-black dark:hover:border-white dark:hover:text-white"}`}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        {tab === "Overview" ? <Overview selectTab={setTab} /> : null}
        {tab === "Commands" ? <Commands /> : null}
        {tab === "Environment" ? <Environment /> : null}
        {tab === "Deployments" ? <Deployments /> : null}
        {tab === "Settings" ? <Settings /> : null}

        <Card className="mt-6 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Interactive product demo</h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Local sample data only. Live sign-in connects Discord and Vercel, then stores runtime state in your own services.</p>
            </div>
            <Link href="/signin" className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium"><ExternalLink size={14} />Live sign-in</Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
