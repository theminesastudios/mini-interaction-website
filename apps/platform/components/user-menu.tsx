"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronsUpDown, Ellipsis } from "lucide-react";
import type { SessionUser } from "@/lib/session";

export function UserMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const listener = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [open]);

  return (
    <div ref={rootRef} className="relative border-t p-2">
      <div className="flex items-center gap-1">
        <button className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-900" onClick={() => setOpen((value) => !value)}>
          {user.avatar ? <img src={user.avatar} alt="" className="size-6 rounded-full" /> : <span className="grid size-6 place-items-center rounded-full bg-black text-xs font-medium text-white dark:bg-white dark:text-black">{user.name.slice(0, 1).toUpperCase()}</span>}
          <span className="min-w-0 flex-1 truncate text-sm">{user.name}</span>
          <ChevronsUpDown size={14} className="shrink-0 text-neutral-400" />
        </button>
        <button aria-label="More account actions" className="grid size-8 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"><Ellipsis size={16} /></button>
        <button aria-label="Notifications" className="grid size-8 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"><Bell size={15} /></button>
      </div>
      {open ? (
        <div className="absolute bottom-12 left-2 z-50 w-56 rounded-md border bg-white p-1 shadow-sm dark:bg-black">
          <div className="px-2 py-2">
            <div className="truncate text-sm font-medium">{user.name}</div>
            <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">Discord ID {user.discordId}</div>
          </div>
          <Link href="/settings" className="block rounded px-2 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900" onClick={() => setOpen(false)}>Settings</Link>
          <form action="/api/auth/discord/logout" method="post">
            <button className="w-full rounded px-2 py-2 text-left text-sm text-red-600 hover:bg-neutral-100 dark:text-red-400 dark:hover:bg-neutral-900">Log out</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
