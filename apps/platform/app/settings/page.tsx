import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, Input } from "@/components/ui";
import { getSessionUser } from "@/lib/session";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");

  return (
    <DashboardShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Personal Account Settings</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="hidden content-start gap-1 lg:grid">
          <span className="rounded-md bg-neutral-200/70 px-3 py-2 text-sm font-medium dark:bg-neutral-800">General</span>
          <span className="rounded-md px-3 py-2 text-sm text-neutral-500 dark:text-neutral-400">Login Connections</span>
          <span className="rounded-md px-3 py-2 text-sm text-neutral-500 dark:text-neutral-400">Notifications</span>
        </nav>
        <div className="grid max-w-2xl gap-4">
          <Card>
            <div className="border-b px-4 py-4">
              <h2 className="font-semibold">Your Username</h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">This is your Discord display name within mini bots.</p>
              <Input readOnly value={user.name} className="mt-4 max-w-sm" />
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm text-neutral-500 dark:text-neutral-400">
              <span>Discord ID {user.discordId}</span>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between px-4 py-4">
              <div>
                <h2 className="font-semibold">Appearance</h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Switch between light and dark dashboard themes.</p>
              </div>
              <span className="text-sm text-neutral-500 dark:text-neutral-400">Use the top-bar control</span>
            </div>
          </Card>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
              <div>
                <h2 className="font-semibold">Session</h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Sign out of this mini bots dashboard.</p>
              </div>
              <form action="/api/auth/discord/logout" method="post">
                <button className="inline-flex h-8 items-center rounded-md border px-3 text-sm font-medium">Log out</button>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
