import Link from "next/link";
import { redirect } from "next/navigation";
import { Copy, ExternalLink } from "lucide-react";
import { Card, StatusDot } from "@/components/ui";
import { getOwnedBot } from "@/lib/bots";
import { getSessionUser } from "@/lib/session";
import { runtimeAdminRequest } from "@/lib/runtime-client";
import { listDeployments } from "@/lib/vercel";

export default async function BotOverview({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  const { bot, connection } = await getOwnedBot(user.userId, id);
  if (!bot) redirect("/");
  const [health, deployments] = await Promise.all([
    bot.productionUrl ? runtimeAdminRequest(bot, "/api/admin/health").then(async (response) => response.ok ? await response.json() as { database?: boolean; discordTokenValid?: boolean } : null).catch(() => null) : Promise.resolve(null),
    connection && bot.vercelProjectId ? listDeployments(connection, bot.vercelProjectId, 3).catch(() => []) : Promise.resolve([]),
  ]);
  const invite = bot.applicationId ? `https://discord.com/oauth2/authorize?client_id=${bot.applicationId}&scope=bot%20applications.commands&permissions=268453888` : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Runtime status</h2>
              <div className="mt-2 flex items-center gap-2 text-sm capitalize"><StatusDot status={bot.status} />{bot.status}</div>
            </div>
            {bot.productionUrl ? <a target="_blank" href={bot.productionUrl} className="inline-flex items-center gap-1 text-sm text-neutral-500 dark:text-neutral-400 underline"><ExternalLink size={14} />Production</a> : null}
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Health</h2>
          {health ? (
            <div className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between"><span>Database</span><span>{health.database ? "Connected" : "Unavailable"}</span></div>
              <div className="flex justify-between"><span>Discord token</span><span>{health.discordTokenValid ? "Valid" : "Invalid"}</span></div>
            </div>
          ) : <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Health is available after deployment.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Recent deployments</h2>
          <div className="mt-3 grid gap-2 text-sm">
            {(deployments as Array<{ uid?: string; id?: string; state?: string; readyState?: string; created?: number; createdAt?: number }>).length ? (deployments as Array<{ uid?: string; id?: string; state?: string; readyState?: string; created?: number; createdAt?: number }>).map((deployment) => (
              <div key={deployment.uid ?? deployment.id} className="flex justify-between rounded-md border px-3 py-2">
                <span className="font-mono text-xs">{String(deployment.uid ?? deployment.id).slice(0, 12)}</span>
                <span className="text-neutral-500 dark:text-neutral-400">{deployment.readyState ?? deployment.state ?? "queued"}</span>
              </div>
            )) : <p className="text-neutral-500 dark:text-neutral-400">No deployments yet.</p>}
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Provisioning</h2>
          <div className="mt-4 grid gap-2">
            {bot.provisioning.map((step) => (
              <div key={step.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                <span>{step.label}</span>
                <span className="capitalize text-neutral-500 dark:text-neutral-400">{step.status}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="grid content-start gap-4">
        <Card>
          <div className="border-b px-4 py-3">
            <h2 className="font-semibold">Connections</h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Accounts and services used by this bot.</p>
          </div>
          {[
            ["Discord", bot.applicationId ? `Application ${bot.applicationId} validated` : "Waiting for application validation"],
            ["Vercel", connection ? "Connected for project env and deployments" : "Not connected"],
            ["MongoDB Atlas", bot.productionUrl ? "MONGODB_URI detected on the project" : "Provisioned during setup"],
          ].map(([name, detail]) => (
            <div key={name} className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{name}</div>
                <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">{detail}</div>
              </div>
              <span className="shrink-0 rounded-full border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">{name === "Vercel" && !connection ? "Missing" : "Connected"}</span>
            </div>
          ))}
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Invite link</h2>
          {invite ? <a target="_blank" href={invite} className="mt-3 inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Copy size={14} />Open Discord invite</a> : <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Available after validation.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Next steps</h2>
          <div className="mt-3 grid gap-2 text-sm">
            <Link className="underline" href={`/bots/${id}/commands`}>Create a slash command</Link>
            <Link className="underline" href={`/bots/${id}/env`}>Add USER_* variables</Link>
            <Link className="underline" href={`/bots/${id}/deployments`}>View deployments</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
