"use client";

import { useState } from "react";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";

export function DemoCommandEditor() {
  const [name, setName] = useState("hello");
  const [description, setDescription] = useState("Say hello to a member");
  const [subject, setSubject] = useState("Neo");
  const [reply, setReply] = useState("Hello {option.subject}! Welcome to {guild.id}.");
  const [ephemeral, setEphemeral] = useState(false);
  const [button, setButton] = useState(true);
  const [saved, setSaved] = useState(false);
  const preview = reply.replaceAll("{option.subject}", subject || "Neo").replaceAll("{guild.id}", "demo-server");

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Command editor</h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Local demo state only. Live bots save through the runtime admin API without a redeploy.</p>
          </div>
          <Button type="button" onClick={() => setSaved(true)}>Save command</Button>
        </div>
        {saved ? <p className="mt-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">Saved in this browser demo. A live bot would sync globally and to its current guilds.</p> : null}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Command name">
            <Input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} maxLength={32} />
          </Field>
          <Field label="Description">
            <Input value={description} onChange={(event) => { setDescription(event.target.value); setSaved(false); }} maxLength={100} />
          </Field>
          <Field label="Demo value for {option.subject}">
            <Input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={40} />
          </Field>
          <div className="grid content-end gap-2 text-sm">
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" checked={ephemeral} onChange={(event) => setEphemeral(event.target.checked)} />
              Ephemeral reply
            </label>
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" checked={button} onChange={(event) => setButton(event.target.checked)} />
              Add role button
            </label>
          </div>
        </div>
        <div className="mt-4">
          <Field label="Reply template" hint="Variables resolve at runtime: user, guild, options, data, and USER_* environment values.">
            <Textarea value={reply} onChange={(event) => { setReply(event.target.value); setSaved(false); }} />
          </Field>
        </div>
        <div className="mt-4 rounded-md border p-3 text-sm">
          <div className="font-medium">Button flow</div>
          <ol className="mt-2 grid gap-1 text-neutral-600 dark:text-neutral-400">
            <li>1. Reply with an interactive message</li>
            <li>2. Wait for “Member role”</li>
            <li>3. Run addRole for the pressing member</li>
          </ol>
        </div>
      </Card>
      <Card className="content-start overflow-hidden">
        <div className="border-b px-4 py-3 text-sm font-medium">Discord preview</div>
        <div className="grid gap-3 bg-[#2b2d31] p-4 text-white">
          <div className="flex items-center gap-2 text-xs text-[#b5bac1]"><span className="rounded-sm bg-[#5865f2] px-1.5 py-0.5 font-semibold text-white">APP</span>demo-bot used /{name || "hello"}</div>
          <div className="max-w-full rounded-md bg-[#383a40] p-3 text-sm leading-6">
            <div className="text-[#dbdee1]">{preview || "Write a reply template"}</div>
            <div className="mt-2 text-xs text-[#949ba4]">{description}{ephemeral ? " · only visible to you" : ""}</div>
          </div>
          {button ? <button type="button" className="h-8 w-fit rounded-sm bg-[#5865f2] px-4 text-sm font-medium">Member role</button> : null}
        </div>
        <div className="grid gap-2 px-4 py-3 text-sm">
          <div className="flex justify-between"><span>Status</span><span className="text-emerald-600 dark:text-emerald-400">Live</span></div>
          <div className="flex justify-between"><span>Steps</span><span>2 of 25</span></div>
          <div className="flex justify-between"><span>Discord calls</span><span>1 of 5</span></div>
        </div>
      </Card>
    </div>
  );
}
