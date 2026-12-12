import Link from "next/link";
import { Bot, Triangle } from "lucide-react";

export default function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="relative grid min-h-screen place-items-center bg-neutral-50 px-4 dark:bg-black">
      <div className="absolute left-6 top-6 flex items-center gap-2 text-black dark:text-white">
        <Triangle size={18} fill="currentColor" aria-label="mini bots" />
      </div>
      <Link href="/demo" className="absolute right-6 top-6 inline-flex h-8 items-center rounded-md border bg-white px-3 text-sm font-medium dark:bg-black">View demo</Link>
      <div className="w-full max-w-xs text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Log in to mini bots</h1>
        <div className="mt-8 grid gap-3">
          <SignInButton />
          <Link href="/demo" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-white text-sm font-medium dark:bg-black">
            <Bot size={16} />Continue to the demo
          </Link>
        </div>
        <ErrorNotice searchParams={searchParams} />
        <p className="mt-8 text-sm text-neutral-500 dark:text-neutral-400">Hosted Discord bots in your own Vercel account.</p>
      </div>
    </main>
  );
}

function SignInButton() {
  return (
    <Link href="/api/auth/discord/start" className="inline-flex h-10 w-full items-center justify-center rounded-md bg-black text-sm font-medium text-white dark:bg-white dark:text-black">
      Continue with Discord
    </Link>
  );
}

async function ErrorNotice({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mt-4 text-sm text-red-700 dark:text-red-300">{error === "discord-not-configured" ? "Discord sign-in is not configured on this deployment yet. You can still use the demo." : "Sign-in failed. Please try again."}</p>;
}
