"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BotTabs({ tabs }: { tabs: Array<[string, string]> }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b" aria-label="Bot sections">
      {tabs.map(([label, href]) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`border-b-2 px-3 py-2 text-sm ${current ? "border-black text-black dark:border-white dark:text-white" : "border-transparent text-neutral-500 dark:text-neutral-400 hover:border-black hover:text-black dark:hover:border-white dark:hover:text-white"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
