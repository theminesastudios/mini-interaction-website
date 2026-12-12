import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Cable, Database, MessageSquare, Triangle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card } from "@/components/ui";
import { collections } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

function IntegrationRow({ icon, name, detail, action }: { icon: ReactNode; name: string; detail: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b px-4 py-4 last:border-b-0">
      <div className="grid size-9 shrink-0 place-items-center rounded-md border bg-neutral-50 dark:bg-neutral-950">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{name}</div>
        <div className="mt-0.5 truncate text-sm text-neutral-500 dark:text-neutral-400">{detail}</div>
      </div>
      {action}
    </div>
  );
}

export default async function IntegrationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const connection = process.env.MONGODB_URI
    ? await collections().then(({ vercelConnections }) => vercelConnections.findOne({ userId: user.userId })).catch(() => null)
    : null;

  return (
    <DashboardShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Connect the services that own and run your bots.</p>
      </div>
      <Card>
        <IntegrationRow
          icon={<MessageSquare size={17} />}
          name="Discord"
          detail={`Connected as ${user.name}. Used for platform sign-in and bot application validation.`}
          action={<span className="rounded-full border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">Connected</span>}
        />
        <IntegrationRow
          icon={<Triangle size={16} fill="currentColor" />}
          name="Vercel"
          detail={connection ? `Connected${connection.teamId ? ` to team ${connection.teamId}` : " to your account"}. Projects, env vars, and deployments stay there.` : "Install the mini bots integration to create projects, write env vars, and deploy runtimes."}
          action={connection ? <span className="rounded-full border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">Connected</span> : <Link href="/api/auth/vercel/start" className="inline-flex h-8 items-center rounded-md bg-black px-3 text-sm font-medium text-white dark:bg-white dark:text-black">Connect</Link>}
        />
        <IntegrationRow
          icon={<Database size={17} />}
          name="MongoDB Atlas"
          detail="Provisioned per bot through the Vercel Marketplace. The platform never stores your MONGODB_URI."
          action={<span className="rounded-full border px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">Per bot</span>}
        />
      </Card>
      <Card className="mt-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Marketplace</h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">MongoDB Atlas is installed during bot provisioning when the runtime reaches the database step.</p>
          </div>
          <Link href="/new" className="inline-flex h-8 items-center gap-2 rounded-md border px-3 text-sm font-medium"><Cable size={14} />Create a bot</Link>
        </div>
      </Card>
    </DashboardShell>
  );
}
