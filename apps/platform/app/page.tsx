import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { BotsOverview } from "@/components/bots-overview";
import { Card } from "@/components/ui";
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
  const botItems = items.map((bot) => ({
    id: bot.id,
    name: bot.name,
    status: bot.status,
    productionUrl: bot.productionUrl,
    lastDeploymentAt: bot.lastDeploymentAt?.toISOString(),
  }));

  return (
    <DashboardShell user={user}>
      {vercel === "connected" ? <div className="mb-4 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">Vercel connected.</div> : null}
      {vercel === "state_error" || vercel === "missing_installation" || vercel === "exchange_failed" ? <div className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">Vercel connection failed. Please try again.</div> : null}
      <BotsOverview bots={botItems} connected={connected} />
    </DashboardShell>
  );
}
