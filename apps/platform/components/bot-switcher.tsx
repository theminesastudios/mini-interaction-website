"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

type BotItem = { id: string; name: string; status: string };

export function BotSwitcher() {
  const pathname = usePathname();
  const [bots, setBots] = useState<BotItem[]>([]);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const load = () => {
      void fetch("/api/bots")
        .then((response) => response.ok ? response.json() : { bots: [] })
        .then((data: { bots?: BotItem[] }) => setBots(data.bots ?? []))
        .catch(() => setBots([]));
    };
    load();
    window.addEventListener("mini-bot-bots-changed", load);
    return () => window.removeEventListener("mini-bot-bots-changed", load);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const listener = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [open]);

  const currentId = pathname.match(/^\/bots\/([^/]+)/)?.[1];
  const current = bots.find((bot) => bot.id === currentId);

  return (
    <details ref={rootRef} className="group relative min-w-0" open={open}>
      <summary
        className="flex h-8 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-neutral-200/70 dark:hover:bg-neutral-900 [&::-webkit-details-marker]:hidden"
        onClick={(event) => { event.preventDefault(); setOpen((value) => !value); }}
      >
        <span className="max-w-24 truncate sm:max-w-36">{current?.name ?? "All bots"}</span>
        <ChevronDown size={14} className="shrink-0 text-neutral-500 dark:text-neutral-400 transition group-open:rotate-180" />
      </summary>
      <div className="absolute left-0 top-9 z-50 w-56 rounded-md border bg-white p-1 shadow-sm dark:bg-black">
        <Link href="/" className="block rounded px-2 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900">All bots</Link>
        {bots.map((bot) => (
          <Link key={bot.id} href={`/bots/${bot.id}`} className="flex items-center justify-between rounded px-2 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900">
            <span className="truncate">{bot.name}</span>
            <span className={`size-2 rounded-full ${bot.status === "live" ? "bg-emerald-500" : bot.status === "error" ? "bg-red-500" : "bg-neutral-400"}`} aria-label={bot.status} />
          </Link>
        ))}
      </div>
    </details>
  );
}
