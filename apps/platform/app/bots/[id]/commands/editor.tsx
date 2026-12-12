"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { ButtonDef, CommandDef, CommandOptionType, Step } from "@mini-bots/command-schema";
import { Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { toast } from "@/components/toaster";
import { FlowConnectors, FlowNode } from "@/components/command-flow";

const optionTypes: CommandOptionType[] = ["string", "integer", "boolean", "user", "channel", "role"];

function defaultCommand(): CommandDef {
  return {
    id: crypto.randomUUID(),
    name: "hello",
    description: "Say hello",
    options: [],
    steps: [{ type: "reply", content: "Hello {user.name}!", ephemeral: false }],
  };
}

function defaultStep(type: Step["type"]): Step {
  switch (type) {
    case "reply": return { type, content: "Hello {user.name}!" };
    case "showModal": return { type, modal: { customId: "feedback", title: "Feedback", fields: [{ customId: "text", label: "Message" }] } };
    case "addRole": return { type, roleId: "", target: "self" };
    case "removeRole": return { type, roleId: "", target: "self" };
    case "sendMessage": return { type, channelId: "", content: "Hello" };
    case "setData": return { type, scope: "user", key: "key", value: "value" };
    case "if": return { type, left: "{option.name}", op: "eq", right: "value", then: [{ type: "reply", content: "Matched" }] };
  }
}

export function CommandsEditor({ botId }: { botId: string }) {
  const [commands, setCommands] = useState<CommandDef[]>([]);
  const [selected, setSelected] = useState<CommandDef | null>(null);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void load();
  }, [botId]);

  async function load() {
    try {
      const response = await fetch(`/api/bots/${botId}/commands`);
      const body = await response.json().catch(() => ({})) as { commands?: CommandDef[]; error?: string };
      if (!response.ok) {
        setLoadError(body.error ?? "Commands could not be loaded");
        return;
      }
      setLoadError("");
      setCommands(body.commands ?? []);
      if (!selected && body.commands?.[0]) setSelected(body.commands[0]);
    } catch {
      setLoadError("Commands could not be loaded");
    }
  }

  function mutate(fn: (draft: CommandDef) => void) {
    setSelected((current) => {
      if (!current) return current;
      const draft = structuredClone(current);
      fn(draft);
      return draft;
    });
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setNotice("");
    const exists = commands.some((command) => command.id === selected.id);
    const response = await fetch(`/api/bots/${botId}/commands${exists ? `/${selected.id}` : ""}`, {
      method: exists ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(selected),
    });
    const body = await response.json().catch(() => ({}));
    setSaving(false);
    const persisted = Boolean(body.command?.id === selected.id || (body.commands as CommandDef[] | undefined)?.some((command) => command.id === selected.id));
    if (!response.ok && !(response.status === 502 && persisted)) {
      const message = body.error ?? "Could not save command";
      setNotice(message);
      toast(message, "error");
      return;
    }
    const message = body.sync?.synced === false ? "Saved, but Discord sync failed. Retry shortly." : "Saved. Live in Discord within seconds.";
    setNotice(message);
    toast(message, body.sync?.synced === false ? "error" : "default");
    await load();
  }

  async function remove() {
    if (!selected || !confirm(`Delete /${selected.name}?`)) return;
    const response = await fetch(`/api/bots/${botId}/commands/${selected.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok && !body.deleted) {
      toast(body.error ?? "Delete failed", "error");
      return;
    }
    const message = body.sync?.synced === false ? "Deleted, but Discord sync failed. Retry shortly." : "Deleted and synced with Discord.";
    toast(message, body.sync?.synced === false ? "error" : "default");
    setSelected(null);
    await load();
  }

  return (
    <div className="grid gap-4">
      {loadError ? <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{loadError}</div> : null}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          {commands.map((command) => (
            <button key={command.id} onClick={() => setSelected(structuredClone(command))} className={`rounded-md border px-3 py-1.5 text-sm ${selected?.id === command.id ? "bg-black text-white dark:bg-white dark:text-black" : ""}`}>/{command.name}</button>
          ))}
          <Button variant="secondary" onClick={() => setSelected(defaultCommand())}><Plus size={15} />New command</Button>
        </div>
      </Card>

      {selected ? (
        <div data-flow-canvas className="relative rounded-2xl border border-border-secondary bg-tint-secondary/40 p-3 sm:p-4">
          <FlowConnectors />
          <div className="relative z-10 grid gap-4 xl:grid-cols-[minmax(220px,0.82fr)_minmax(250px,0.9fr)_minmax(400px,1.35fr)] xl:gap-7">
            <div className="grid content-start gap-4 xl:py-8">
              <FlowNode title="Slash command" count={1} flowId="trigger">
                <div className="grid gap-3 p-3">
                  <Field label="Command name" hint="lowercase, 1-32 characters">
                    <Input value={selected.name} onChange={(event) => mutate((draft) => { draft.name = event.target.value.toLowerCase(); })} />
                  </Field>
                  <Field label="Description">
                    <Input value={selected.description} onChange={(event) => mutate((draft) => { draft.description = event.target.value; })} />
                  </Field>
                </div>
              </FlowNode>
              <FlowNode title="Options" count={selected.options.length} flowId="options">
                <OptionsEditor command={selected} mutate={mutate} />
              </FlowNode>
            </div>

            <div className="grid content-start gap-4 xl:self-center">
              <section data-flow-node="command" className="relative rounded-xl bg-bg-elevated shadow-l2-border">
                <div className="flex items-start justify-between gap-3 border-b border-border-secondary p-4">
                  <div>
                    <div className="text-xs text-text-secondary">Command</div>
                    <h2 className="mt-1 text-lg font-semibold text-text-primary-strong">/{selected.name || "untitled"}</h2>
                  </div>
                  <span className="mt-1 inline-block size-2 rounded-full bg-text-green" aria-label="Runtime ready" />
                </div>
                <div className="grid gap-3 p-4 text-13">
                  <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Trigger</span><span>Slash command</span></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Execution</span><span>Top to bottom</span></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-text-secondary">Runtime</span><span>Vercel</span></div>
                  {notice ? <div className="rounded-md border border-border-secondary bg-tint-secondary px-3 py-2">{notice}</div> : null}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button variant="danger" onClick={remove}><Trash2 size={15} />Delete</Button>
                    <Button onClick={save} disabled={saving}><Save size={15} />{saving ? "Saving..." : "Save"}</Button>
                  </div>
                </div>
              </section>
            </div>

            <div className="grid content-start gap-4 xl:py-8">
              <FlowNode title="Steps" count={selected.steps.length} flowId="steps">
                <div className="p-3">
                  <StepsEditor
                    steps={selected.steps}
                    onChange={(steps) => mutate((draft) => { draft.steps = steps; })}
                  />
                </div>
              </FlowNode>
              <FlowNode title="Button handlers" count={(selected.components ?? []).length} flowId="handlers">
                <ComponentsEditor command={selected} mutate={mutate} />
              </FlowNode>
            </div>
          </div>
          <div className="relative z-10 mt-4">
            <DiscordPreview command={selected} />
          </div>
        </div>
      ) : (
        <Card className="p-8 text-center text-sm text-text-secondary">Select a command or create /hello.</Card>
      )}
    </div>
  );
}

function OptionsEditor({ command, mutate }: { command: CommandDef; mutate: (fn: (draft: CommandDef) => void) => void }) {
  return (
    <div className="grid gap-2 p-3 pt-2">
      {command.options.map((option, index) => (
        <div key={index} className="grid gap-2 rounded-md border border-border-secondary p-2">
          <div className="grid gap-2">
            <Input value={option.name} placeholder="name" onChange={(event) => mutate((draft) => { draft.options[index].name = event.target.value.toLowerCase(); })} />
            <Input value={option.description} placeholder="description" onChange={(event) => mutate((draft) => { draft.options[index].description = event.target.value; })} />
            <Select value={option.type} onChange={(event) => mutate((draft) => { draft.options[index].type = event.target.value as CommandOptionType; })}>{optionTypes.map((type) => <option key={type}>{type}</option>)}</Select>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-13"><input type="checkbox" checked={option.required} onChange={(event) => mutate((draft) => { draft.options[index].required = event.target.checked; })} />Required</label>
              <Button variant="ghost" onClick={() => mutate((draft) => { draft.options.splice(index, 1); })}><Trash2 size={14} /></Button>
            </div>
          </div>
          {option.type === "string" || option.type === "integer" ? (
            <Input value={choiceText(option.choices)} placeholder="choices: Label=value, Other=value" onChange={(event) => mutate((draft) => { draft.options[index].choices = parseChoices(event.target.value, option.type === "integer"); })} />
          ) : null}
        </div>
      ))}
      <Button variant="secondary" onClick={() => mutate((draft) => { draft.options.push({ name: `option${draft.options.length + 1}`, description: "Option", type: "string", required: false }); })}><Plus size={14} />Add option</Button>
    </div>
  );
}

function StepsEditor({ steps, onChange, depth = 0 }: { steps: Step[]; onChange: (steps: Step[]) => void; depth?: number }) {
  function update(index: number, step: Step) {
    const next = [...steps];
    next[index] = step;
    onChange(next);
  }
  return (
    <div className={`grid gap-3 ${depth ? "ml-4 rounded-md border bg-tint-tertiary p-2" : ""}`}>
      {steps.map((step, index) => (
        <div key={index} className="grid gap-3 rounded-md border p-3">
          <div className="flex items-center gap-2">
            <Select value={step.type} onChange={(event) => update(index, defaultStep(event.target.value as Step["type"]))} className="max-w-44">
              {(["reply", "showModal", "addRole", "removeRole", "sendMessage", "setData", "if"] as const).map((type) => <option key={type} value={type}>{type}</option>)}
            </Select>
            <span className="text-xs text-text-secondary">Step {index + 1}</span>
            <Button variant="ghost" className="ml-auto" onClick={() => onChange(steps.filter((_, item) => item !== index))}><Trash2 size={14} /></Button>
          </div>
          <StepFields step={step} onChange={(next) => update(index, next)} depth={depth} />
        </div>
      ))}
      {steps.length < 25 ? <Button variant="secondary" onClick={() => onChange([...steps, defaultStep("reply")])}><Plus size={14} />Add step</Button> : null}
    </div>
  );
}

function StepFields({ step, onChange, depth }: { step: Step; onChange: (step: Step) => void; depth: number }) {
  if (step.type === "reply") {
    return (
      <div className="grid gap-3">
        <Textarea value={step.content ?? ""} placeholder="Message content. Use {user.name}, {option.name}, {data.user.key}, {env.USER_NAME}." onChange={(event) => onChange({ ...step, content: event.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={step.ephemeral ?? false} onChange={(event) => onChange({ ...step, ephemeral: event.target.checked })} />Only show to the user</label>
        <EmbedsEditor embeds={step.embeds ?? []} onChange={(embeds) => onChange({ ...step, embeds })} />
        <ButtonsEditor buttons={step.buttons ?? []} onChange={(buttons) => onChange({ ...step, buttons })} />
      </div>
    );
  }
  if (step.type === "addRole" || step.type === "removeRole") {
    return <div className="grid gap-3"><Input placeholder="Role ID" value={step.roleId} onChange={(event) => onChange({ ...step, roleId: event.target.value })} /><Input placeholder="self or {option.user}" value={step.target} onChange={(event) => onChange({ ...step, target: event.target.value })} /></div>;
  }
  if (step.type === "sendMessage") {
    return <div className="grid gap-3"><Input placeholder="Channel ID" value={step.channelId} onChange={(event) => onChange({ ...step, channelId: event.target.value })} /><Textarea value={step.content} onChange={(event) => onChange({ ...step, content: event.target.value })} /></div>;
  }
  if (step.type === "setData") {
    return <div className="grid gap-3"><Select value={step.scope} onChange={(event) => onChange({ ...step, scope: event.target.value as "user" | "guild" })}><option>user</option><option>guild</option></Select><Input placeholder="key" value={step.key} onChange={(event) => onChange({ ...step, key: event.target.value })} /><Input placeholder="value" value={step.value} onChange={(event) => onChange({ ...step, value: event.target.value })} /></div>;
  }
  if (step.type === "showModal") {
    return (
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Modal custom id" value={step.modal.customId} onChange={(event) => onChange({ ...step, modal: { ...step.modal, customId: event.target.value } })} />
          <Input placeholder="Modal title" value={step.modal.title} onChange={(event) => onChange({ ...step, modal: { ...step.modal, title: event.target.value } })} />
        </div>
        <ModalFieldsEditor modal={step.modal} onChange={(modal) => onChange({ ...step, modal })} />
      </div>
    );
  }
  if (step.type !== "if") return null;
  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Input value={step.left} onChange={(event) => onChange({ ...step, left: event.target.value })} />
        <Select value={step.op} onChange={(event) => onChange({ ...step, op: event.target.value as never })}>{["eq", "neq", "contains", "gt", "lt"].map((op) => <option key={op}>{op}</option>)}</Select>
        <Input value={step.right} onChange={(event) => onChange({ ...step, right: event.target.value })} />
      </div>
      <div className="text-xs font-medium text-text-secondary">Then</div>
      <StepsEditor steps={step.then} onChange={(then) => onChange({ ...step, then })} depth={depth + 1} />
      <div className="text-xs font-medium text-text-secondary">Else</div>
      <StepsEditor steps={step.else ?? []} onChange={(elseSteps) => onChange({ ...step, else: elseSteps })} depth={depth + 1} />
    </div>
  );
}

function choiceText(choices?: Array<{ name: string; value: string | number }>) {
  return (choices ?? []).map((choice) => `${choice.name}=${choice.value}`).join(", ");
}

function parseChoices(text: string, numeric: boolean) {
  const choices = text.split(",").map((part) => part.trim()).filter(Boolean).map((part) => {
    const [name, ...rest] = part.split("=");
    const raw = rest.join("=") || name;
    return { name: name.trim(), value: numeric ? Number(raw) : raw };
  }).filter((choice) => choice.name && (typeof choice.value === "string" || Number.isFinite(choice.value)));
  return choices.length ? choices.slice(0, 25) : undefined;
}

function ModalFieldsEditor({ modal, onChange }: { modal: Extract<Step, { type: "showModal" }>["modal"]; onChange: (modal: Extract<Step, { type: "showModal" }>["modal"]) => void }) {
  return (
    <div className="grid gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between"><span className="text-sm font-medium">Modal fields</span><Button variant="secondary" disabled={modal.fields.length >= 5} onClick={() => onChange({ ...modal, fields: [...modal.fields, { customId: `field${modal.fields.length + 1}`, label: "Answer" }] })}><Plus size={14} />Add field</Button></div>
      {modal.fields.map((field, index) => (
        <div key={index} className="grid gap-2 rounded-md border border-border-secondary p-2">
          <Input value={field.customId} placeholder="custom id" onChange={(event) => { const fields = [...modal.fields]; fields[index] = { ...field, customId: event.target.value }; onChange({ ...modal, fields }); }} />
          <Input value={field.label} placeholder="label" onChange={(event) => { const fields = [...modal.fields]; fields[index] = { ...field, label: event.target.value }; onChange({ ...modal, fields }); }} />
          <Input value={field.placeholder ?? ""} placeholder="placeholder" onChange={(event) => { const fields = [...modal.fields]; fields[index] = { ...field, placeholder: event.target.value || undefined }; onChange({ ...modal, fields }); }} />
          <Select value={field.style ?? "short"} onChange={(event) => { const fields = [...modal.fields]; fields[index] = { ...field, style: event.target.value as "short" | "paragraph" }; onChange({ ...modal, fields }); }}><option>short</option><option>paragraph</option></Select>
          <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={field.required ?? true} onChange={(event) => { const fields = [...modal.fields]; fields[index] = { ...field, required: event.target.checked }; onChange({ ...modal, fields }); }} />Required</label>
          <Button variant="ghost" disabled={modal.fields.length <= 1} onClick={() => onChange({ ...modal, fields: modal.fields.filter((_, item) => item !== index) })}><Trash2 size={14} /></Button>
        </div>
      ))}
    </div>
  );
}

function EmbedsEditor({ embeds, onChange }: { embeds: NonNullable<Extract<Step, { type: "reply" }>["embeds"]>; onChange: (embeds: NonNullable<Extract<Step, { type: "reply" }>["embeds"]>) => void }) {
  function update(index: number, patch: Record<string, unknown>) {
    const next = [...embeds];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }
  return (
    <div className="grid gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between"><span className="text-sm font-medium">Embeds</span><Button variant="secondary" disabled={embeds.length >= 10} onClick={() => onChange([...embeds, { title: "Title", description: "Embed text", color: 5793266 }])}><Plus size={14} />Add embed</Button></div>
      {embeds.map((embed, index) => (
        <div key={index} className="grid gap-2 rounded-md border p-2">
          <div className="grid gap-2 sm:grid-cols-[1fr_130px_36px]">
            <Input value={embed.title ?? ""} placeholder="title" onChange={(event) => update(index, { title: event.target.value || undefined })} />
            <Input type="color" aria-label="Embed color" value={`#${(embed.color ?? 0).toString(16).padStart(6, "0")}`} onChange={(event) => update(index, { color: Number.parseInt(event.target.value.slice(1), 16) })} />
            <Button variant="ghost" onClick={() => onChange(embeds.filter((_, item) => item !== index))}><Trash2 size={14} /></Button>
          </div>
          <Textarea value={embed.description ?? ""} placeholder="description" onChange={(event) => update(index, { description: event.target.value || undefined })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={embed.url ?? ""} placeholder="link URL" onChange={(event) => update(index, { url: event.target.value || undefined })} />
            <Input value={embed.image ?? ""} placeholder="image URL" onChange={(event) => update(index, { image: event.target.value || undefined })} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ButtonsEditor({ buttons, onChange }: { buttons: ButtonDef[]; onChange: (buttons: ButtonDef[]) => void }) {
  return (
    <div className="grid gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between"><span className="text-sm font-medium">Buttons</span><Button variant="secondary" onClick={() => onChange([...buttons, { customId: `button${buttons.length + 1}`, label: "Click me", style: "primary" }])}><Plus size={14} />Add button</Button></div>
      {buttons.map((button, index) => (
        <div key={index} className="grid gap-2">
          <div className="grid gap-2">
            <Input value={button.customId} placeholder="custom id" onChange={(event) => { const next = [...buttons]; next[index] = { ...button, customId: event.target.value }; onChange(next); }} />
            <Input value={button.label} placeholder="label" onChange={(event) => { const next = [...buttons]; next[index] = { ...button, label: event.target.value }; onChange(next); }} />
            <Select value={button.style ?? "secondary"} onChange={(event) => { const next = [...buttons]; next[index] = { ...button, style: event.target.value as never }; onChange(next); }}>{["primary", "secondary", "success", "danger", "link"].map((style) => <option key={style}>{style}</option>)}</Select>
            <Button variant="ghost" onClick={() => onChange(buttons.filter((_, item) => item !== index))}><Trash2 size={14} /></Button>
          </div>
          {button.style === "link" ? <Input value={button.url ?? ""} placeholder="https://example.com" onChange={(event) => { const next = [...buttons]; next[index] = { ...button, url: event.target.value || undefined }; onChange(next); }} /> : null}
        </div>
      ))}
      <p className="text-xs text-text-secondary">Add a matching component handler below with the same custom id.</p>
    </div>
  );
}

function ComponentsEditor({ command, mutate }: { command: CommandDef; mutate: (fn: (draft: CommandDef) => void) => void }) {
  const components = command.components ?? [];
  return (
    <div className="grid gap-3 p-3 pt-2">
      {components.map((component, index) => (
        <div key={index} className="grid gap-3 rounded-md border border-border-secondary p-2">
          <div className="flex items-center gap-2">
            <Input value={component.customId} onChange={(event) => mutate((draft) => { draft.components![index].customId = event.target.value; })} />
            <Button variant="ghost" onClick={() => mutate((draft) => { draft.components?.splice(index, 1); })}><Trash2 size={14} /></Button>
          </div>
          <StepsEditor steps={component.steps} onChange={(steps) => mutate((draft) => { draft.components![index].steps = steps; })} depth={1} />
        </div>
      ))}
      <Button variant="secondary" onClick={() => mutate((draft) => { draft.components = [...(draft.components ?? []), { customId: `button${(draft.components ?? []).length + 1}`, steps: [defaultStep("reply")] }]; })}><Plus size={14} />Add handler</Button>
    </div>
  );
}

function firstReply(steps: Step[]): Extract<Step, { type: "reply" }> | undefined {
  for (const step of steps) {
    if (step.type === "reply") return step;
    if (step.type === "if") {
      const nested = firstReply(step.then) ?? firstReply(step.else ?? []);
      if (nested) return nested;
    }
  }
  return undefined;
}

function DiscordPreview({ command }: { command: CommandDef | null }) {
  const reply = useMemo(() => command ? firstReply(command.steps) : undefined, [command]);
  const content = (reply?.content ?? "Hello {user.name}!")
    .replaceAll("{user.name}", "Neo")
    .replaceAll("{user.id}", "1046244176001069066")
    .replaceAll("{guild.id}", "1234567890")
    .replace(/\{option\.([a-zA-Z0-9_-]+)\}/g, "example")
    .replace(/\{data\.(user|guild)\.([a-zA-Z0-9_.-]+)\}/g, "value")
    .replace(/\{env\.(USER_[A-Z0-9_]+)\}/g, "$1");
  return (
    <Card className="overflow-hidden">
      <div className="border-b px-4 py-3 text-sm font-semibold">Discord preview</div>
      <div className="min-h-80 bg-[#313338] p-4 text-white">
        {command ? (
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm">
              <span className="grid size-8 place-items-center rounded-full bg-indigo-500 text-xs font-semibold">MB</span>
              <span className="font-medium text-indigo-300">mini bot</span>
              <span className="rounded bg-indigo-500/30 px-1 text-[10px] text-indigo-200">APP</span>
              <span className="text-xs text-white/40">today</span>
            </div>
            <div className="mb-2 text-sm text-neutral-300"><span className="text-indigo-300">/{command.name || "hello"}</span> command</div>
            <div className="max-w-full whitespace-pre-wrap break-words text-[15px] leading-6 text-neutral-100">{content || <span className="italic text-white/40">No message content</span>}</div>
            {reply?.embeds?.length ? (
              <div className="mt-3 grid max-w-md gap-2">
                {reply.embeds.slice(0, 2).map((embed, index) => (
                  <div key={index} className="rounded border-l-4 bg-[#2b2d31] p-3" style={{ borderColor: `#${(embed.color ?? 5793266).toString(16).padStart(6, "0")}` }}>
                    {embed.title ? <div className="text-sm font-semibold">{embed.title}</div> : null}
                    {embed.description ? <div className="mt-1 whitespace-pre-wrap text-sm text-neutral-300">{embed.description}</div> : null}
                  </div>
                ))}
              </div>
            ) : null}
            {reply?.buttons?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {reply.buttons.slice(0, 5).map((button) => <span key={button.customId} className="rounded bg-[#5865f2] px-3 py-1.5 text-sm">{button.label}</span>)}
              </div>
            ) : null}
            {reply?.ephemeral ? <div className="mt-3 text-xs italic text-white/40">Only you can see this message</div> : null}
          </div>
        ) : <div className="text-sm text-white/40">Select a command to preview it.</div>}
      </div>
    </Card>
  );
}
