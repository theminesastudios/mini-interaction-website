"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle, ExternalLink, Loader2, XCircle } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui";

type Step = { id: string; label: string; status: string; detail?: string };
type Bot = {
  id: string;
  name: string;
  status: string;
  applicationId?: string;
  productionUrl?: string;
  marketplaceUrl?: string;
  provisioning: Step[];
};

export function NewBotWizard() {
  const [token, setToken] = useState("");
  const [bot, setBot] = useState<Bot | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("mini-bot-create-token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (bot?.provisioning.some((step) => step.id === "discord-endpoint" && step.status === "complete")) {
      sessionStorage.removeItem("mini-bot-create-token");
      setToken("");
    }
  }, [bot]);

  useEffect(() => {
    if (!bot || bot.status === "live" || bot.status === "error") return;
    const timer = setTimeout(async () => {
      const response = await fetch(`/api/bots/${bot.id}/provision`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botToken: token || undefined }),
      });
      if (response.ok) {
        const body = await response.json() as { bot: Bot };
        setBot(body.bot);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [bot, token]);

  async function create() {
    setBusy(true);
    setError("");
    sessionStorage.setItem("mini-bot-create-token", token);
    const response = await fetch("/api/bots", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ botToken: token }),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "Could not create the bot");
      return;
    }
    setBot(body.bot);
  }

  async function resume() {
    if (!bot) return;
    setBusy(true);
    const response = await fetch(`/api/bots/${bot.id}/provision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ botToken: token || undefined }),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok) setBot(body.bot);
    else setError(body.error ?? "Could not resume provisioning");
  }

  if (!bot) {
    return (
      <Card className="mt-6 p-5">
        <div className="grid gap-4">
          <Field label="Discord bot token" hint="Validated with Discord, then written directly as a sensitive Vercel environment variable. It is never stored in the platform database.">
            <Input type="password" autoComplete="off" data-1p-ignore="true" data-lpignore="true" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste bot token" />
          </Field>
          {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
          <div className="flex justify-end">
            <Button disabled={token.length < 20 || busy} onClick={create}>{busy ? "Creating..." : "Create bot"}</Button>
          </div>
        </div>
      </Card>
    );
  }

  const invite = bot.applicationId ? `https://discord.com/oauth2/authorize?client_id=${bot.applicationId}&scope=bot%20applications.commands&permissions=268453888` : null;
  return (
    <div className="mt-6 grid gap-4">
      <Card className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">{bot.name}</h2>
            <p className="mt-1 text-sm capitalize text-neutral-500 dark:text-neutral-400">{bot.status}</p>
          </div>
          {bot.status === "live" && invite ? <a className="text-sm underline" href={invite} target="_blank">Invite bot</a> : null}
        </div>
        <div className="mt-5 grid gap-3">
          {bot.provisioning.map((step) => <StepRow key={step.id} step={step} />)}
        </div>
      </Card>

      {bot.status !== "live" && !token ? (
        <Card className="p-5">
          <Field label="Bot token for resume" hint="Required again only because the platform never stores it.">
            <Input type="password" autoComplete="off" data-1p-ignore="true" data-lpignore="true" value={token} onChange={(event) => { setToken(event.target.value); sessionStorage.setItem("mini-bot-create-token", event.target.value); }} placeholder="Paste bot token to resume" />
          </Field>
        </Card>
      ) : null}

      {bot.status === "waiting" && bot.marketplaceUrl ? (
        <Card className="border-amber-500/40 p-5">
          <h3 className="font-medium">Waiting for database</h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Vercel's native MongoDB Atlas integration requires a Marketplace confirmation in the Vercel dashboard. Add it to this project, then keep this page open.</p>
          <a href={bot.marketplaceUrl} target="_blank" className="mt-3 inline-flex items-center gap-1 text-sm underline"><ExternalLink size={14} />Open MongoDB Atlas in Vercel Marketplace</a>
        </Card>
      ) : null}

      {bot.status === "error" ? (
        <Card className="border-red-500/40 p-5">
          <h3 className="font-medium text-red-700 dark:text-red-300">Provisioning stopped</h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Fix the failed step, then resume. Your existing Vercel project is reused; no duplicate project is created.</p>
          <Button className="mt-4" onClick={resume} disabled={busy}>Resume</Button>
        </Card>
      ) : null}

      {bot.status === "live" ? (
        <Card className="border-emerald-500/40 p-5">
          <h3 className="font-medium text-emerald-700 dark:text-emerald-300">Bot is live</h3>
          <p className="mt-1 break-all text-sm text-neutral-500 dark:text-neutral-400">{bot.productionUrl}</p>
          <div className="mt-4 flex gap-2">
            <Link href={`/bots/${bot.id}/commands`} className="inline-flex h-9 items-center rounded-md bg-black px-3 text-sm font-medium text-white dark:bg-white dark:text-black">Create commands</Link>
            {invite ? <a href={invite} target="_blank" className="inline-flex h-9 items-center rounded-md border px-3 text-sm">Invite to Discord</a> : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const icon = step.status === "complete"
    ? <CheckCircle2 size={17} className="text-emerald-700 dark:text-emerald-300" />
    : step.status === "error"
      ? <XCircle size={17} className="text-red-700 dark:text-red-300" />
      : step.status === "running" || step.status === "waiting"
        ? <Loader2 size={17} className="animate-spin text-amber-700 dark:text-amber-300" />
        : <Circle size={17} className="text-neutral-400" />;
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="mt-0.5">{icon}</span>
      <div>
        <div>{step.label}</div>
        {step.detail ? <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{step.detail}</div> : null}
      </div>
    </div>
  );
}
