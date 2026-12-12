import Link from "next/link";
import { Bot } from "lucide-react";
import { buttonVariants } from "@/components/neo/ui/button";
import { Card } from "@/components/neo/ui/card";

export default function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="grid min-h-screen place-items-center bg-bg-page px-4 text-text-primary">
      <Link href="/demo" className={buttonVariants({ variant: "outline", size: "sm", className: "absolute right-6 top-6" })}>View demo</Link>
      <Card className="w-full max-w-sm p-6 text-center">
        <div className="mx-auto grid size-11 place-items-center rounded-[10px] bg-tint-secondary text-text-primary">
          <Bot size={22} strokeWidth={1.7} />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-text-primary-strong">Log in to mini bots</h1>
        <p className="mt-2 text-13 text-text-secondary">Hosted Discord bots in your own Vercel account.</p>
        <div className="mt-6 grid gap-2">
          <Link href="/api/auth/discord/start" className={buttonVariants({ variant: "default", size: "lg", className: "w-full" })}>
            Continue with Discord
          </Link>
          <Link href="/demo" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
            Continue to the demo
          </Link>
        </div>
        <ErrorNotice searchParams={searchParams} />
      </Card>
    </main>
  );
}

async function ErrorNotice({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mt-4 rounded-lg bg-tint-red px-3 py-2 text-13 text-text-red">{error === "discord-not-configured" ? "Discord sign-in is not configured on this deployment yet. You can still use the demo." : "Sign-in failed. Please try again."}</p>;
}
