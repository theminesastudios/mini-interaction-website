"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui";
import { toast } from "@/components/toaster";

type EnvVar = { id?: string; key: string; value?: string; sensitive?: boolean };

export function EnvManager({ botId }: { botId: string }) {
  const [items, setItems] = useState<EnvVar[]>([]);
  const [key, setKey] = useState("USER_WELCOME_TEXT");
  const [value, setValue] = useState("");
  const [sensitive, setSensitive] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void load(); }, [botId]);

  async function load() {
    try {
      const response = await fetch(`/api/bots/${botId}/env`);
      const body = await response.json().catch(() => ({})) as { env?: EnvVar[]; error?: string };
      if (response.ok) {
        setItems(body.env ?? []);
        setLoadError("");
      } else setLoadError(body.error ?? "Environment variables could not be loaded");
    } catch {
      setLoadError("Environment variables could not be loaded");
    }
  }

  async function save() {
    setBusy(true);
    setNotice("");
    const response = await fetch(`/api/bots/${botId}/env`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, value, sensitive }),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    const message = response.ok ? `Saved. Redeploy ${body.deployment?.id ?? ""} is ${body.deployment?.readyState ?? "queued"}.` : body.error ?? "Save failed";
    setNotice(message);
    toast(message, response.ok ? "default" : "error");
    if (response.ok) {
      setValue("");
      setEditing(null);
    }
    await load();
  }

  async function remove(item: EnvVar) {
    if (!confirm(`Delete ${item.key}?`)) return;
    const response = await fetch(`/api/bots/${botId}/env/${item.key}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    const message = response.ok ? `Deleted. Redeploy ${body.deployment?.id ?? ""} started.` : body.error ?? "Delete failed";
    setNotice(message);
    toast(message, response.ok ? "default" : "error");
    await load();
  }

  return (
    <div className="grid gap-4">
      <Card>
        <div className="flex gap-5 border-b px-4 pt-3 text-sm">
          <span className="-mb-px border-b-2 border-black pb-2 font-medium dark:border-white">Create new</span>
          <span className="pb-2 text-neutral-500 dark:text-neutral-400">USER variables</span>
        </div>
        <div className="border-b px-4 py-4">
          <div className="text-sm font-medium">Sensitive</div>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">If enabled, the value is hidden after creation. Environment changes apply on the next deployment.</p>
          <button type="button" role="switch" aria-checked={sensitive} className="mt-3 flex items-center gap-2 text-sm" onClick={() => setSensitive((value) => !value)}>
            <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${sensitive ? "bg-black dark:bg-white" : "bg-neutral-300 dark:bg-neutral-700"}`}>
              <span className={`size-5 rounded-full bg-white shadow transition dark:bg-black ${sensitive ? "translate-x-5" : "translate-x-0"}`} />
            </span>
            {sensitive ? "Enabled" : "Disabled"}
          </button>
        </div>
        <div className="border-b px-4 py-4">
          <div className="text-sm font-medium">Environments</div>
          <div className="mt-3 flex h-10 items-center rounded-md border bg-white px-3 text-sm dark:bg-black">All Environments</div>
        </div>
        <div className="px-4 py-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <Field label="Key"><Input value={key} disabled={Boolean(editing)} onChange={(event) => setKey(event.target.value.toUpperCase())} placeholder="USER_CLIENT_KEY" /></Field>
            <Field label="Value" hint={editing && sensitive ? "Sensitive values are hidden; enter a replacement." : undefined}><Input type={sensitive ? "password" : "text"} value={value} onChange={(event) => setValue(event.target.value)} /></Field>
            <div className="flex gap-2">
              <Button disabled={busy || !key.startsWith("USER_") || !value} onClick={save}><Plus size={15} />{editing ? "Save" : "Add"}</Button>
              {editing ? <Button variant="secondary" onClick={() => { setEditing(null); setKey("USER_WELCOME_TEXT"); setValue(""); setSensitive(false); }}>Cancel</Button> : null}
            </div>
          </div>
          {notice ? <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">{notice}</p> : null}
        </div>
      </Card>

      <Card>
        {loadError ? <div className="border-b border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{loadError}</div> : null}
        <div className="grid divide-y">
          {items.length ? items.map((item) => (
            <div key={item.key} className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_1fr_110px_72px] sm:items-center">
              <code className="text-sm">{item.key}</code>
              <span className="break-all text-sm text-neutral-500 dark:text-neutral-400">{item.sensitive ? "••••••••" : item.value ?? ""}</span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">{item.sensitive ? "Sensitive" : "Plain"}</span>
              <div className="flex gap-1">
                <Button variant="ghost" aria-label={`Edit ${item.key}`} onClick={() => { setEditing(item.key); setKey(item.key); setValue(""); setSensitive(Boolean(item.sensitive)); }}><Pencil size={14} /></Button>
                <Button variant="ghost" aria-label={`Delete ${item.key}`} onClick={() => remove(item)}><Trash2 size={14} /></Button>
              </div>
            </div>
          )) : !loadError ? <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">No USER_* variables yet.</div> : null}
        </div>
      </Card>
    </div>
  );
}
