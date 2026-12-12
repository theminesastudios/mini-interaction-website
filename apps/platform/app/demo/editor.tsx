"use client";

import { useState } from "react";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { FlowConnectors, FlowNode } from "@/components/command-flow";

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
    <div data-flow-canvas className="relative rounded-2xl border border-border-secondary bg-tint-secondary/40 p-3 sm:p-4">
      <FlowConnectors />
      <div className="relative z-10 grid gap-4 xl:grid-cols-[minmax(220px,0.82fr)_minmax(250px,0.9fr)_minmax(400px,1.35fr)] xl:gap-7">
        <div className="grid content-start gap-4 xl:py-8">
          <FlowNode title="Slash command" count={1} flowId="trigger">
            <div className="grid gap-3 p-3">
              <Field label="Command name">
                <Input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} maxLength={32} />
              </Field>
              <Field label="Description">
                <Input value={description} onChange={(event) => { setDescription(event.target.value); setSaved(false); }} maxLength={100} />
              </Field>
            </div>
          </FlowNode>
          <FlowNode title="Options" count={1} flowId="options">
            <div className="p-3">
              <Field label="Demo value for {option.subject}">
                <Input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={40} />
              </Field>
            </div>
          </FlowNode>
        </div>

        <div className="grid content-start gap-4 xl:self-center">
          <section data-flow-node="command" className="relative rounded-xl bg-bg-elevated shadow-l2-border">
            <div className="flex items-start justify-between gap-3 border-b border-border-secondary p-4">
              <div>
                <div className="text-xs text-text-secondary">Command</div>
                <h2 className="mt-1 text-lg font-semibold text-text-primary-strong">/{name || "hello"}</h2>
              </div>
              <span className="mt-1 inline-block size-2 rounded-full bg-text-green" aria-label="Demo runtime ready" />
            </div>
            <div className="grid gap-3 p-4 text-13">
              <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Trigger</span><span>Slash command</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Execution</span><span>Top to bottom</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Runtime</span><span>Vercel</span></div>
              {saved ? <div className="rounded-md border border-border-secondary bg-tint-secondary px-3 py-2">Saved in this browser demo. A live bot would sync globally and to its current guilds.</div> : null}
              <Button type="button" onClick={() => setSaved(true)}>Save command</Button>
            </div>
          </section>
        </div>

        <div className="grid content-start gap-4 xl:py-8">
          <FlowNode title="Steps" count={2} flowId="steps">
            <div className="grid gap-3 p-3">
              <Field label="Reply template" hint="Variables resolve at runtime: user, guild, options, data, and USER_* environment values.">
                <Textarea value={reply} onChange={(event) => { setReply(event.target.value); setSaved(false); }} />
              </Field>
              <label className="flex min-h-9 items-center gap-2 text-13">
                <input type="checkbox" checked={ephemeral} onChange={(event) => setEphemeral(event.target.checked)} />
                Ephemeral reply
              </label>
            </div>
          </FlowNode>
          <FlowNode title="Button handlers" count={button ? 1 : 0} flowId="handlers">
            <div className="grid gap-3 p-3 text-13">
              <label className="flex min-h-9 items-center gap-2">
                <input type="checkbox" checked={button} onChange={(event) => setButton(event.target.checked)} />
                Add role button
              </label>
              <ol className="grid gap-1 text-text-secondary">
                <li>1. Reply with an interactive message</li>
                <li>2. Wait for “Member role”</li>
                <li>3. Run addRole for the pressing member</li>
              </ol>
            </div>
          </FlowNode>
        </div>
      </div>

      <Card className="relative z-10 mt-4 content-start overflow-hidden">
        <div className="border-b border-border-secondary px-4 py-3 text-sm font-medium">Discord preview</div>
        <div className="grid gap-3 bg-[#2b2d31] p-4 text-white">
          <div className="flex items-center gap-2 text-xs text-[#b5bac1]"><span className="rounded-sm bg-[#5865f2] px-1.5 py-0.5 font-semibold text-white">APP</span>demo-bot used /{name || "hello"}</div>
          <div className="max-w-full rounded-md bg-[#383a40] p-3 text-sm leading-6">
            <div className="text-[#dbdee1]">{preview || "Write a reply template"}</div>
            <div className="mt-2 text-xs text-[#949ba4]">{description}{ephemeral ? " · only visible to you" : ""}</div>
          </div>
          {button ? <button type="button" className="h-8 w-fit rounded-sm bg-[#5865f2] px-4 text-sm font-medium">Member role</button> : null}
        </div>
        <div className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-3">
          <div className="flex justify-between gap-2"><span>Status</span><span className="text-emerald-600 dark:text-emerald-400">Live</span></div>
          <div className="flex justify-between gap-2"><span>Steps</span><span>2 of 25</span></div>
          <div className="flex justify-between gap-2"><span>Discord calls</span><span>1 of 5</span></div>
        </div>
      </Card>
    </div>
  );
}
