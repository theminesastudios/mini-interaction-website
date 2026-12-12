import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BotTabs } from "@/components/bot-tabs";
import { DashboardShell } from "@/components/dashboard-shell";
import { StatusDot } from "@/components/ui";
import { getOwnedBot } from "@/lib/bots";
import { getSessionUser } from "@/lib/session";

export default async function BotLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  const { bot } = await getOwnedBot(user.userId, id);
  if (!bot) redirect("/");

  const tabs: Array<[string, string]> = [
    ["Overview", `/bots/${id}`],
    ["Commands", `/bots/${id}/commands`],
    ["Environment", `/bots/${id}/env`],
    ["Deployments", `/bots/${id}/deployments`],
    ["Settings", `/bots/${id}/settings`],
  ];

  return (
    <DashboardShell user={user}>
      <div className="mb-5 flex items-center gap-3">
        {bot.avatar ? <img src={bot.avatar} alt="" className="size-10 rounded-full border" /> : null}
        <div>
          <div className="flex items-center gap-2"><StatusDot status={bot.status} /><h1 className="text-xl font-semibold tracking-tight">{bot.name}</h1></div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{bot.productionUrl ?? "Not deployed yet"}</p>
        </div>
      </div>
      <BotTabs tabs={tabs} />
      {children}
    </DashboardShell>
  );
}
