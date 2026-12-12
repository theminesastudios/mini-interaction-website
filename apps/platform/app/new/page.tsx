import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { getSessionUser } from "@/lib/session";
import { NewBotWizard } from "./wizard";

export default async function NewBotPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  return (
    <DashboardShell user={user}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Create a bot</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Paste a Discord bot token. The platform creates and wires the runtime in your Vercel account.</p>
        <NewBotWizard />
      </div>
    </DashboardShell>
  );
}
