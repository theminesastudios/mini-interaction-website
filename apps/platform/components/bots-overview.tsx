"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bot, LayoutGrid, List, Plus, Search, SlidersHorizontal, Triangle } from "lucide-react";
import { Card, EmptyState, StatusDot } from "@/components/ui";

export type BotOverviewItem = {
  id: string;
  name: string;
  status: string;
  productionUrl?: string;
  lastDeploymentAt?: string;
};

function BotCard({ bot }: { bot: BotOverviewItem }) {
  return (
    <Link href={`/bots/${bot.id}`}>
      <Card className="group relative h-full p-4 transition hover:border-neutral-400 hover:shadow-sm dark:hover:border-neutral-600">
        <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full border text-neutral-400 opacity-0 transition group-hover:opacity-100"><ArrowUpRight size={14} /></span>
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full border bg-neutral-100 dark:bg-neutral-900"><Bot size={16} /></div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">{bot.name}</div>
            <div className="mt-0.5 truncate text-sm text-neutral-500 dark:text-neutral-400">{bot.productionUrl?.replace(/^https:\/\//, "") ?? "Deployment pending"}</div>
          </div>
        </div>
        <div className="mt-6 text-sm">
          <div className="line-clamp-2 text-neutral-700 dark:text-neutral-300">Discord application runtime</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400"><StatusDot status={bot.status} /><span className="capitalize">{bot.status}</span></div>
        </div>
        <div className="mt-5 text-sm text-neutral-500 dark:text-neutral-400">{bot.lastDeploymentAt ? `Deployed ${new Date(bot.lastDeploymentAt).toLocaleDateString()}` : "Created just now"}</div>
      </Card>
    </Link>
  );
}

export function BotsOverview({ bots, connected }: { bots: BotOverviewItem[]; connected: boolean }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const filtered = bots.filter((bot) => `${bot.name} ${bot.productionUrl ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <div className="mb-5 flex items-center gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border bg-white px-3 shadow-[0_1px_1px_rgba(0,0,0,0.03)] dark:bg-black">
          <Search size={16} className="shrink-0 text-neutral-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Bots" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-neutral-400" />
        </div>
        <button aria-label="Filters" className="grid size-10 shrink-0 place-items-center rounded-md border bg-white dark:bg-black"><SlidersHorizontal size={16} /></button>
        <div className="hidden h-10 shrink-0 items-center rounded-md border bg-white p-1 dark:bg-black sm:flex">
          <button aria-label="Grid view" className={`grid size-8 place-items-center rounded ${view === "grid" ? "bg-neutral-200/70 dark:bg-neutral-800" : "text-neutral-500"}`} onClick={() => setView("grid")}><LayoutGrid size={15} /></button>
          <button aria-label="List view" className={`grid size-8 place-items-center rounded ${view === "list" ? "bg-neutral-200/70 dark:bg-neutral-800" : "text-neutral-500"}`} onClick={() => setView("list")}><List size={15} /></button>
        </div>
      </div>

      {!connected ? (
        <Card>
          <div className="flex items-center gap-3 border-b px-4 py-4">
            <div className="grid size-9 place-items-center rounded-md border bg-neutral-50 dark:bg-neutral-950"><Triangle size={16} fill="currentColor" /></div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">Connect Vercel</div>
              <div className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">Install the mini bots integration. Projects, secrets, deployments, and billing stay in your account.</div>
            </div>
            <Link href="/api/auth/vercel/start" className="inline-flex h-8 shrink-0 items-center rounded-md bg-black px-3 text-sm font-medium text-white dark:bg-white dark:text-black">Connect</Link>
          </div>
          <div className="flex items-center gap-3 px-4 py-4">
            <div className="grid size-9 place-items-center rounded-md border bg-neutral-50 dark:bg-neutral-950"><Bot size={17} /></div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">Discord</div>
              <div className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">You are signed in. Bot tokens are validated and written directly to Vercel.</div>
            </div>
            <span className="rounded-full border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">Connected</span>
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        bots.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-md border bg-neutral-50 dark:bg-neutral-950"><Bot size={20} /></div>
            <h2 className="mt-4 text-lg font-semibold">Deploy your first bot</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500 dark:text-neutral-400">Paste a Discord bot token and mini bots will create the Vercel project, environment variables, runtime deployment, and interactions endpoint.</p>
            <Link href="/new" className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-black px-4 text-sm font-medium text-white dark:bg-white dark:text-black"><Plus size={15} />Create Bot</Link>
          </Card>
        ) : <EmptyState title="No bots match your search" />
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((bot) => <BotCard key={bot.id} bot={bot} />)}
        </div>
      ) : (
        <Card>
          <div className="grid divide-y">
            {filtered.map((bot) => (
              <Link key={bot.id} href={`/bots/${bot.id}`} className="grid gap-2 px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-950 sm:grid-cols-[1fr_1fr_100px] sm:items-center">
                <span className="flex min-w-0 items-center gap-2 font-medium"><StatusDot status={bot.status} /><span className="truncate">{bot.name}</span></span>
                <span className="truncate text-neutral-500 dark:text-neutral-400">{bot.productionUrl ?? "Deployment pending"}</span>
                <span className="capitalize text-neutral-500 dark:text-neutral-400">{bot.status}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
