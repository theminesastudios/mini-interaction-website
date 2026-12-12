"use client";

import { usePathname } from "next/navigation";

export function ShellTitle() {
  const pathname = usePathname();
  const title = pathname === "/"
    ? "Overview"
    : pathname === "/integrations"
      ? "Integrations"
      : pathname === "/settings"
        ? "Settings"
        : pathname === "/new"
          ? "Create Bot"
          : pathname.endsWith("/commands")
            ? "Commands"
            : pathname.endsWith("/env")
              ? "Environment Variables"
              : pathname.endsWith("/deployments")
                ? "Deployments"
                : pathname.endsWith("/settings")
                  ? "Settings"
                  : "Overview";
  return <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 text-sm font-medium md:block">{title}</div>;
}
