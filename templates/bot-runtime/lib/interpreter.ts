import type { ButtonDef, CommandDef, EmbedDef, Step } from "@mini-bots/command-schema";

export type RuntimeDataStore = {
  get(scope: "user" | "guild", key: string, ids: { userId: string; guildId?: string }): Promise<string | undefined>;
  set(scope: "user" | "guild", key: string, value: string, ids: { userId: string; guildId?: string }): Promise<void>;
};

export type RuntimeDiscordService = {
  addRole(guildId: string, userId: string, roleId: string): Promise<void>;
  removeRole(guildId: string, userId: string, roleId: string): Promise<void>;
  sendMessage(channelId: string, content: string): Promise<void>;
  followUp?(token: string | undefined, data: Record<string, unknown>): Promise<void>;
};

export type InteractionFacts = {
  userId: string;
  userName: string;
  guildId?: string;
  token?: string;
  options: Record<string, unknown>;
  env: Record<string, string | undefined>;
};

export type ExecutionServices = {
  data: RuntimeDataStore;
  discord: RuntimeDiscordService;
  maxSteps?: number;
  maxRestCalls?: number;
};

export class StepExecutionError extends Error {
  constructor(
    readonly commandId: string,
    readonly stepIndex: number,
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "StepExecutionError";
  }
}

export type ExecutionResult =
  | { kind: "reply"; data: Record<string, unknown>; ephemeral: boolean }
  | { kind: "modal"; data: Record<string, unknown> }
  | { kind: "none" };

type Counters = { steps: number; restCalls: number };

export async function executeCommandSteps(
  command: CommandDef,
  steps: Step[],
  facts: InteractionFacts,
  services: ExecutionServices,
): Promise<ExecutionResult> {
  const counters: Counters = { steps: 0, restCalls: 0 };
  return executeStepList(command, steps, facts, services, counters, 0);
}

async function executeStepList(
  command: CommandDef,
  steps: Step[],
  facts: InteractionFacts,
  services: ExecutionServices,
  counters: Counters,
  offset: number,
): Promise<ExecutionResult> {
  let result: ExecutionResult = { kind: "none" };
  for (let index = 0; index < steps.length; index += 1) {
    counters.steps += 1;
    if (counters.steps > (services.maxSteps ?? 25)) {
      throw new StepExecutionError(command.id, offset + index, "Step limit exceeded");
    }

    try {
      const stepResult = await executeStep(command, steps[index], facts, services, counters);
      if (stepResult.kind === "reply") {
        if (result.kind === "none") {
          result = stepResult;
        } else if (services.discord.followUp) {
          countRestCall(command, offset + index, services, counters);
          await services.discord.followUp(facts.token, stepResult.data);
        }
      } else if (stepResult.kind === "modal") {
        return stepResult;
      }
    } catch (error) {
      if (error instanceof StepExecutionError) throw error;
      throw new StepExecutionError(
        command.id,
        offset + index,
        error instanceof Error ? error.message : "Unknown step error",
        error,
      );
    }
  }
  return result;
}

async function executeStep(
  command: CommandDef,
  step: Step,
  facts: InteractionFacts,
  services: ExecutionServices,
  counters: Counters,
): Promise<ExecutionResult> {
  switch (step.type) {
    case "reply": {
      const data: Record<string, unknown> = {};
      if (step.content) data.content = await renderTemplate(step.content, facts, services.data);
      if (step.embeds?.length) data.embeds = await Promise.all(step.embeds.map((embed) => renderEmbed(embed, facts, services.data)));
      if (step.buttons?.length) data.components = renderButtons(command, step.buttons);
      return { kind: "reply", data, ephemeral: Boolean(step.ephemeral) };
    }
    case "showModal":
      return {
        kind: "modal",
        data: {
          custom_id: step.modal.customId,
          title: step.modal.title,
          components: step.modal.fields.map((field) => ({
            type: 1,
            components: [{
              type: 4,
              custom_id: field.customId,
              label: field.label,
              placeholder: field.placeholder,
              required: field.required ?? true,
              style: field.style === "paragraph" ? 2 : 1,
            }],
          })),
        },
      };
    case "addRole":
    case "removeRole": {
      if (!facts.guildId) throw new Error("This step requires a server");
      const target = step.target === "self" ? facts.userId : await renderTemplate(step.target, facts, services.data);
      const roleId = await renderTemplate(step.roleId, facts, services.data);
      countRestCall(command, -1, services, counters);
      if (step.type === "addRole") await services.discord.addRole(facts.guildId, target, roleId);
      else await services.discord.removeRole(facts.guildId, target, roleId);
      return { kind: "none" };
    }
    case "sendMessage": {
      countRestCall(command, -1, services, counters);
      await services.discord.sendMessage(
        await renderTemplate(step.channelId, facts, services.data),
        await renderTemplate(step.content, facts, services.data),
      );
      return { kind: "none" };
    }
    case "setData": {
      await services.data.set(
        step.scope,
        step.key,
        await renderTemplate(step.value, facts, services.data),
        { userId: facts.userId, guildId: facts.guildId },
      );
      return { kind: "none" };
    }
    case "if": {
      const left = await renderTemplate(step.left, facts, services.data);
      const right = await renderTemplate(step.right, facts, services.data);
      const matched = compare(left, step.op, right);
      const branch = matched ? step.then : step.else ?? [];
      return executeStepList(command, branch, facts, services, counters, 0);
    }
  }
}

function compare(left: string, op: "eq" | "neq" | "contains" | "gt" | "lt", right: string): boolean {
  if (op === "eq") return left === right;
  if (op === "neq") return left !== right;
  if (op === "contains") return left.includes(right);
  const a = Number(left);
  const b = Number(right);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return op === "gt" ? a > b : a < b;
}

function countRestCall(command: CommandDef, stepIndex: number, services: ExecutionServices, counters: Counters): void {
  counters.restCalls += 1;
  if (counters.restCalls > (services.maxRestCalls ?? 5)) {
    throw new StepExecutionError(command.id, stepIndex, "Discord REST call limit exceeded");
  }
}

export async function renderTemplate(
  template: string,
  facts: InteractionFacts,
  data: RuntimeDataStore,
): Promise<string> {
  const pattern = /\{([a-zA-Z0-9_.-]+)\}/g;
  let output = "";
  let cursor = 0;
  for (const match of template.matchAll(pattern)) {
    const index = match.index ?? 0;
    output += template.slice(cursor, index);
    output += await resolveVariable(match[1], facts, data);
    cursor = index + match[0].length;
  }
  return output + template.slice(cursor);
}

async function resolveVariable(path: string, facts: InteractionFacts, data: RuntimeDataStore): Promise<string> {
  if (path === "user.id") return facts.userId;
  if (path === "user.name") return facts.userName;
  if (path === "guild.id") return facts.guildId ?? "";
  if (path.startsWith("option.")) return stringifyValue(facts.options[path.slice(7)]);
  if (path.startsWith("env.")) {
    const key = path.slice(4);
    return key.startsWith("USER_") ? facts.env[key] ?? "" : "";
  }
  if (path.startsWith("data.user.")) {
    return await data.get("user", path.slice(10), { userId: facts.userId, guildId: facts.guildId }) ?? "";
  }
  if (path.startsWith("data.guild.")) {
    return await data.get("guild", path.slice(11), { userId: facts.userId, guildId: facts.guildId }) ?? "";
  }
  return "";
}

function stringifyValue(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object" && "id" in value) return String((value as { id: unknown }).id);
  return String(value);
}

async function renderEmbed(embed: EmbedDef, facts: InteractionFacts, data: RuntimeDataStore) {
  const rendered: Record<string, unknown> = {};
  if (embed.title) rendered.title = await renderTemplate(embed.title, facts, data);
  if (embed.description) rendered.description = await renderTemplate(embed.description, facts, data);
  if (embed.color !== undefined) rendered.color = embed.color;
  if (embed.url) rendered.url = embed.url;
  if (embed.footer) rendered.footer = { text: await renderTemplate(embed.footer, facts, data) };
  if (embed.image) rendered.image = { url: embed.image };
  if (embed.thumbnail) rendered.thumbnail = { url: embed.thumbnail };
  if (embed.fields) {
    rendered.fields = await Promise.all(embed.fields.map(async (field) => ({
      name: await renderTemplate(field.name, facts, data),
      value: await renderTemplate(field.value, facts, data),
      inline: field.inline,
    })));
  }
  return rendered;
}

function renderButtons(command: CommandDef, buttons: ButtonDef[]) {
  const styles = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 } as const;
  const rows = [];
  for (let index = 0; index < buttons.length; index += 5) {
    rows.push({
      type: 1,
      components: buttons.slice(index, index + 5).map((button) => {
        const style = styles[button.style ?? (button.url ? "link" : "secondary")];
        return {
          type: 2,
          style,
          label: button.label,
          custom_id: style === 5 ? undefined : runtimeComponentId(command.id, button.customId),
          url: style === 5 ? button.url : undefined,
          disabled: button.disabled,
        };
      }),
    });
  }
  return rows;
}

export function runtimeComponentId(commandId: string, customId: string): string {
  return `c:${commandId}:${customId}`.slice(0, 100);
}

export function parseRuntimeComponentId(value: string): { commandId: string; customId: string } | null {
  if (!value.startsWith("c:")) return null;
  const firstSeparator = value.indexOf(":", 2);
  if (firstSeparator === -1) return null;
  return {
    commandId: value.slice(2, firstSeparator),
    customId: value.slice(firstSeparator + 1),
  };
}
