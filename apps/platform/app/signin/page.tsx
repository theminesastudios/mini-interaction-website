import Link from "next/link";
import { Bot } from "lucide-react";

export default function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm rounded-lg border p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-lg bg-black text-white dark:bg-white dark:text-black"><Bot /></div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">mini bots</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Create hosted Discord bots without writing code. They run in your own Vercel account.</p>
        <SignInButton />
        <ErrorNotice searchParams={searchParams} />
      </div>
    </main>
  );
}

function SignInButton() {
  return (
    <Link href="/api/auth/discord/start" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-md bg-black text-sm font-medium text-white dark:bg-white dark:text-black">
      Sign in with Discord
    </Link>
  );
}

async function ErrorNotice({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mt-4 text-sm text-red-700 dark:text-red-300">Sign-in failed. Please try again.</p>;
}
