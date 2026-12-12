import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Triangle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, EmptyState, StatusDot } from "@/components/ui";
import { collections } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export default async function BotsPage({ searchParams }: { searchParams?: Promise<{ vercel?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  if (!process.env.MONGODB_URI) {
    return (
      <DashboardShell user={user}>
        <Card className="p-8 text-center">
          <h1 className="text-lg font-semibold">Platform database is not configured</h1>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Set MONGODB_URI for this deployment before signing in or creating bots.</p>
        </Card>
      </DashboardShell>
    );
  }
  const { bots, vercelConnections } = await collections();
  const [items, connections] = await Promise.all([
    bots.find({ userId: user.userId }).sort({ createdAt: -1 }).toArray(),
    vercelConnections.find({ userId: user.userId }).toArray(),
  ]);
  const connected = connections.length > 0;
  const vercel = (await searchParams)?.vercel;

  return (
    <DashboardShell user={user}>
      {vercel === "connected" ? <div className="mb-4 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">Vercel connected.</div> : null}
      {vercel === "state_error" || vercel === "missing_installation" || vercel === "exchange_failed" ? <div className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">Vercel connection failed. Please try again.</div> : null}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bots</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Discord bots running in your connected Vercel account.</p>
        </div>
        {connected ? (
          <Link href="/new" className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-md bg-black px-3 text-sm font-medium text-white dark:bg-white dark:text-black"><Plus size={16} />New bot</Link>
        ) : null}
      </div>

      {!connected ? (
        <Card className="p-8 text-center">
          <Triangle className="mx-auto" />
          <h2 className="mt-4 text-lg font-semibold">Connect Vercel</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500 dark:text-neutral-400">Install the mini bots integration on your Vercel account or team. Bot runtimes, environment variables, deployments, and billing stay in your account.</p>
          <Link href="/api/auth/vercel/start" className="mt-5 inline-flex h-9 items-center rounded-md bg-black px-4 text-sm font-medium text-white dark:bg-white dark:text-black">Connect Vercel</Link>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState title="No bots yet">Create your first bot with a Discord bot token.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((bot) => (
            <Link key={bot.id} href={`/bots/${bot.id}`}>
              <Card className="p-4 transition hover:border-neutral-400 dark:hover:border-neutral-600">
                <div className="flex items-start gap-3">
                  {bot.avatar ? <img src={bot.avatar} alt="" className="size-10 rounded-full border" /> : <div className="grid size-10 place-items-center rounded-full border bg-neutral-100 dark:bg-neutral-900">{bot.name.slice(0, 1)}</div>}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <StatusDot status={bot.status} />
                      <span className="truncate font-medium">{bot.name}</span>
                    </div>
                    <div className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">{bot.productionUrl ?? "Deployment pending"}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="capitalize">{bot.status}</span>
                  <span>{bot.lastDeploymentAt ? new Date(bot.lastDeploymentAt).toLocaleDateString() : "No deploy"}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
