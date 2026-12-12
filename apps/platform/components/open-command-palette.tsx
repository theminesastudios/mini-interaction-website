"use client";

import { Search } from "lucide-react";

export function OpenCommandPalette() {
  return (
    <button
      className="flex h-9 w-full items-center gap-2 rounded-md border bg-bg-elevated px-2.5 text-sm text-text-secondary shadow-[0_1px_1px_rgba(0,0,0,0.03)] hover:border-border-primary  dark:text-text-disabled dark:hover:border-border-primary"
      onClick={() => window.dispatchEvent(new Event("mini-bot-open-palette"))}
    >
      <Search size={15} />
      <span className="flex-1 text-left">Find</span>
      <kbd className="rounded border px-1.5 text-[11px] text-text-disabled">⌘K</kbd>
    </button>
  );
}
