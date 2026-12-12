"use client";

import { Search } from "lucide-react";

export function OpenCommandPalette() {
  return (
    <button
      className="flex h-9 w-full items-center gap-2 rounded-md border bg-white px-2.5 text-sm text-neutral-500 shadow-[0_1px_1px_rgba(0,0,0,0.03)] hover:border-neutral-400 dark:bg-black dark:text-neutral-400 dark:hover:border-neutral-600"
      onClick={() => window.dispatchEvent(new Event("mini-bot-open-palette"))}
    >
      <Search size={15} />
      <span className="flex-1 text-left">Find</span>
      <kbd className="rounded border px-1.5 text-[11px] text-neutral-400">⌘K</kbd>
    </button>
  );
}
