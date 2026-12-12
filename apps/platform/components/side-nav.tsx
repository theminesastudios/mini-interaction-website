"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { GridIcon, KeyRoundIcon, PlugIcon, RocketIcon, Settings01Icon, TerminalIcon } from "@hugeicons/core-free-icons";

export type SideNavItem = {
  label: string;
  href: string;
  icon: "bots" | "commands" | "env" | "deployments" | "settings" | "integrations";
};

const icons = {
  bots: GridIcon,
  commands: TerminalIcon,
  env: KeyRoundIcon,
  deployments: RocketIcon,
  settings: Settings01Icon,
  integrations: PlugIcon,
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
              className={`flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm ${current ? "bg-tint-secondary font-medium text-text-primary" : "text-text-secondary hover:bg-tint-secondary hover:text-text-primary"}`}
            >
              <HugeiconsIcon icon={Icon} size={16} strokeWidth={1.5} />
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
            className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm ${current ? "bg-tint-secondary font-medium text-text-primary" : "text-text-secondary hover:bg-tint-secondary hover:text-text-primary"}`}
          >
            <HugeiconsIcon icon={Icon} size={16} strokeWidth={1.5} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
