"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input } from "@/components/ui";
import { toast } from "@/components/toaster";

export function SettingsForm({ botId, initialName }: { botId: string; initialName: string }) {
  const [name, setName] = useState(initialName);
  const [currentName, setCurrentName] = useState(initialName);
  const [token, setToken] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deleteProject, setDeleteProject] = useState(false);
  const [notice, setNotice] = useState("");
  const router = useRouter();

  async function patch(body: Record<string, unknown>) {
    const response = await fetch(`/api/bots/${botId}/settings`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    const message = response.ok ? "Saved. A redeploy was triggered when required." : result.error ?? "Save failed";
    if (response.ok && typeof body.name === "string") {
      setCurrentName(body.name);
      window.dispatchEvent(new Event("mini-bot-bots-changed"));
      router.refresh();
    }
    setNotice(message);
    toast(message, response.ok ? "default" : "error");
  }

  async function destroy() {
    const response = await fetch(`/api/bots/${botId}/settings`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm, deleteProject, botToken: token || undefined }),
    });
    if (response.ok) router.push("/");
    else {
      const message = (await response.json().catch(() => ({}))).error ?? "Delete failed";
      setNotice(message);
      toast(message, "error");
    }
  }

  return (
    <div className="grid max-w-2xl gap-4">
      <Card className="p-5">
        <h2 className="font-semibold">General</h2>
        <div className="mt-4 flex items-end gap-2">
          <div className="flex-1"><Field label="Display name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field></div>
          <Button onClick={() => patch({ name })}>Rename</Button>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold">Rotate Discord token</h2>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Writes the replacement directly to the sensitive Vercel environment variable and redeploys. It is not stored by the platform.</p>
        <div className="mt-4 flex items-end gap-2">
          <div className="flex-1"><Field label="New bot token"><Input type="password" autoComplete="off" data-1p-ignore="true" data-lpignore="true" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste replacement token" /></Field></div>
          <Button disabled={token.length < 20} onClick={() => patch({ botToken: token })}>Rotate</Button>
        </div>
      </Card>
      <Card className="border-red-500/40 p-5">
        <h2 className="font-semibold text-red-700 dark:text-red-300">Disconnect and delete</h2>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">This removes the platform record. Optionally delete the Vercel project. Supplying the token also clears the Discord interactions endpoint first.</p>
        <div className="mt-4 grid gap-3">
          <Field label={`Type ${currentName} to confirm`}><Input value={confirm} onChange={(event) => setConfirm(event.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={deleteProject} onChange={(event) => setDeleteProject(event.target.checked)} />Also delete the Vercel project</label>
          <Button variant="danger" disabled={confirm !== currentName} onClick={destroy}>Delete bot</Button>
        </div>
      </Card>
      {notice ? <p className="text-sm text-neutral-500 dark:text-neutral-400">{notice}</p> : null}
    </div>
  );
}
