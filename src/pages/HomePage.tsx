import { ArrowRight, BookOpen, Component, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

const people = [
  { name: "Mica", src: "/assets/team/avatar-mica.svg" },
  { name: "Neo", src: "/assets/team/avatar-neo.svg" },
  { name: "Telahair", src: "/assets/team/avatar-telahair.svg" },
];

async function copyInstallCommand() {
  try {
    await navigator.clipboard.writeText("npm install @minesa-org/mini-interaction");
    toast.success("Install command copied");
  } catch {
    toast.error("Copy failed; select the command manually");
  }
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#/" className="flex items-center gap-2.5 text-foreground no-underline">
            <img src="/assets/mini-interaction.svg" alt="" className="h-5 w-auto" />
            <span className="text-[13px] font-semibold tracking-tight">mini-interaction</span>
          </a>
          <nav className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm" className="hidden rounded-md text-muted-foreground hover:bg-accent hover:text-foreground sm:inline-flex">
              <a href="#/docs/overview"><BookOpen className="size-4" /> Docs</a>
            </Button>
            <Button asChild variant="ghost" size="sm" className="hidden rounded-md text-muted-foreground hover:bg-accent hover:text-foreground sm:inline-flex">
              <a href="#/builder"><Component className="size-4" /> Builder</a>
            </Button>
            <Button asChild size="sm" className="rounded-md">
              <a href="https://github.com/theminesastudios/mini-interaction" target="_blank" rel="noreferrer">GitHub</a>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:py-24">
          <div>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Discord interactions without boilerplate</p>
            <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
              Build your Discord app within mini-interaction.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              mini-interaction reduces Discord app development to the only part that should matter: defining your commands. It automatically handles request verification, command loading, and registration — no gateway, no manual syncing, no boilerplate.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="rounded-md">
                <a href="#/docs/overview">Read the docs <ArrowRight className="size-4" /></a>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-md border-input bg-card hover:bg-accent">
                <a href="#/builder">Open visual builder</a>
              </Button>
            </div>
            <div className="mt-7 flex max-w-xl items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2 font-mono text-[13px] text-muted-foreground">
              <span className="truncate"><span className="mr-2 text-foreground">$</span>npm install @minesa-org/mini-interaction</span>
              <Button variant="ghost" size="icon" className="size-8 shrink-0 rounded-md hover:bg-accent" onClick={copyInstallCommand} aria-label="Copy install command"><Copy className="size-4" /></Button>
            </div>
          </div>

          <Card className="overflow-hidden rounded-xl border-border bg-card py-0 shadow-none">
            <img src="/assets/cards.webp" alt="Linked Roles and Vercel support" className="h-auto w-full object-cover" />
            <div className="grid gap-3 border-t border-border p-5 sm:grid-cols-3">
              {[
                ["Verification", "Signed interaction requests are checked before your handlers run."],
                ["Registration", "Commands stay synchronized without repetitive deployment scripts."],
                ["Linked Roles", "First-class role connection metadata and OAuth flows."],
              ].map(([title, body]) => (
                <div key={title}>
                  <h2 className="text-sm font-medium">{title}</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{body}</p>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <Separator className="mx-auto max-w-6xl" />

        <section className="mx-auto grid max-w-6xl gap-5 px-4 py-12 sm:px-6 lg:grid-cols-3">
          <Card className="rounded-xl border-border bg-card p-5 shadow-none lg:col-span-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Template</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Start from mini-app.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">The mini-app template is the reference implementation: clone it, configure Discord, deploy it, then add commands, components, modals, database access, and REST utilities.</p>
            <Button asChild variant="outline" className="mt-5 rounded-md border-input hover:bg-accent">
              <a href="https://github.com/theminesastudios/mini-app" target="_blank" rel="noreferrer">Open template <ExternalLink className="size-4" /></a>
            </Button>
          </Card>

          <Card className="rounded-xl border-border bg-card p-5 shadow-none">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Squad</p>
            <div className="mt-4 flex -space-x-2">
              {people.map((person) => <img key={person.name} src={person.src} alt={person.name} title={person.name} className="size-10 rounded-full border border-border object-cover" />)}
            </div>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">Meet the maintainers and follow development on Discord.</p>
            <Button asChild variant="outline" className="mt-5 rounded-md border-input hover:bg-accent">
              <a href="https://discord.gg/NdKBg9gFee" target="_blank" rel="noreferrer">Join Discord <ArrowRight className="size-4" /></a>
            </Button>
          </Card>
        </section>
      </main>
    </div>
  );
}
