import Link from "next/link";
import { Bot, ExternalLink } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, StatusDot } from "@/components/ui";
import { DemoCommandEditor } from "./editor";

export const metadata = { title: "Demo · mini bots" };

const steps = ["Validate token", "Create Vercel project", "Write secrets", "Connect MongoDB", "Deploy runtime", "Wire Discord", "Go live"];

export default function DemoPage() {
  return (
    <main className="min-h-screen bg-white text-black dark:bg-black dark:text-white">
      <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur dark:bg-black/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/signin" className="flex items-center gap-2 font-semibold"><Bot size={20} />mini bots</Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-neutral-500 dark:text-neutral-400 sm:inline">Interactive demo</span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[240px_1fr]">
        <aside className="order-2 grid content-start gap-4 lg:order-1">
          <Card className="p-3">
            <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400">Bots</div>
            <div className="mt-3 rounded-md border px-3 py-2">
              <div className="flex items-center gap-2 text-sm font-medium"><StatusDot status="live" />welcome-bot</div>
              <div className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">your-vercel-team/demo-bot</div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400">Provisioning</div>
            <div className="mt-3 grid gap-2">
              {steps.map((step) => <div key={step} className="flex items-center justify-between text-sm"><span>{step}</span><span className="text-emerald-600 dark:text-emerald-400">done</span></div>)}
            </div>
          </Card>
        </aside>
        <section className="order-1 grid content-start gap-4 lg:order-2">
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Build a Discord bot without code</h1>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">This demo uses local sample data because the preview has no Discord or Vercel application credentials configured.</p>
              </div>
              <Link href="/signin" className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium"><ExternalLink size={14} />Live sign-in</Link>
            </div>
          </Card>
          <DemoCommandEditor />
        </section>
      </div>
    </main>
  );
}
