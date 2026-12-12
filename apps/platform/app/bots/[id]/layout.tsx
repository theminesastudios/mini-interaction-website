import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import type { SideNavItem } from "@/components/side-nav";
import { getOwnedBot } from "@/lib/bots";
import { getSessionUser } from "@/lib/session";

export default async function BotLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  const { bot } = await getOwnedBot(user.userId, id);
  if (!bot) redirect("/");

  const navItems: SideNavItem[] = [
    { label: "Overview", href: `/bots/${id}`, icon: "bots" },
    { label: "Commands", href: `/bots/${id}/commands`, icon: "commands" },
    { label: "Environment Variables", href: `/bots/${id}/env`, icon: "env" },
    { label: "Deployments", href: `/bots/${id}/deployments`, icon: "deployments" },
    { label: "Settings", href: `/bots/${id}/settings`, icon: "settings" },
  ];

  return <DashboardShell user={user} navItems={navItems}>{children}</DashboardShell>;
}
