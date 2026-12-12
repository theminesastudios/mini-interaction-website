"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Cable, KeyRound, LayoutGrid, Rocket, Settings, Terminal } from "lucide-react";

export type SideNavItem = {
  label: string;
  href: string;
  icon: "bots" | "commands" | "env" | "deployments" | "settings" | "integrations";
};

const icons = {
  bots: LayoutGrid,
  commands: Terminal,
  env: KeyRound,
  deployments: Rocket,
  settings: Settings,
  integrations: Cable,
};

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href;
}

export function SideNav({ items, mobile = false }: { items: SideNavItem[]; mobile?: boolean }) {
  const pathname = usePathname();
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobile) return;
    const nav = mobileNavRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current) nav.scrollLeft = Math.max(0, current.offsetLeft - 12);
  }, [mobile, pathname]);

  if (mobile) {
    return (
      <nav ref={mobileNavRef} className="flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden" aria-label="Sections">
        {items.map((item) => {
          const Icon = icons[item.icon];
          const current = active(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm ${current ? "bg-neutral-200/70 font-medium text-black dark:bg-neutral-800 dark:text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"}`}
            >
              <Icon size={16} strokeWidth={1.8} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="grid gap-0.5 px-2 py-2" aria-label="Sections">
      {items.map((item) => {
        const Icon = icons[item.icon];
        const current = active(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm ${current ? "bg-neutral-200/70 font-medium text-black dark:bg-neutral-800 dark:text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"}`}
          >
            <Icon size={16} strokeWidth={1.8} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
