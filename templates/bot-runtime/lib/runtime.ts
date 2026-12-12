import {
  commandToDiscordPayload,
  parseCommandDef,
  type CommandDef,
} from "@mini-bots/command-schema";
import { createBot, DiscordRestClient, type MiniBot } from "mini-interactions";
import { waitUntil } from "@vercel/functions";
import type { Db } from "mongodb";
import { getDatabase } from "./db.js";
import {
  executeCommandSteps,
  parseRuntimeComponentId,
  type ExecutionResult,
  type InteractionFacts,
  type RuntimeDataStore,
  type RuntimeDiscordService,
} from "./interpreter.js";

const CACHE_MS = 30_000;
const globalCache = globalThis as typeof globalThis & {
  __miniBotCommands?: { expiresAt: number; version: number; commands: CommandDef[] };
};

export type RuntimeDependencies = {
  loadCommands?: () => Promise<CommandDef[]>;
  invalidateCommands?: () => void;
  dataStore?: RuntimeDataStore;
  discordService?: RuntimeDiscordService;
  fetchImplementation?: typeof fetch;
  now?: () => number;
};

export class MongoDataStore implements RuntimeDataStore {
  constructor(private readonly database?: Db) {}

  private async db(): Promise<Db> {
    return this.database ?? getDatabase();
  }

  async get(scope: "user" | "guild", key: string, ids: { userId: string; guildId?: string }) {
    const owner = scope === "user" ? ids.userId : ids.guildId ?? "global";
    const document = await (await this.db()).collection("data").findOne<{ value: string }>({ _id: `${scope}:${owner}:${key}` as never });
    return document?.value;
  }

  async set(scope: "user" | "guild", key: string, value: string, ids: { userId: string; guildId?: string }) {
    const owner = scope === "user" ? ids.userId : ids.guildId ?? "global";
    await (await this.db()).collection("data").updateOne(
      { _id: `${scope}:${owner}:${key}` as never },
      { $set: { value, updatedAt: new Date() } },
      { upsert: true },
    );
  }
}

async function commandVersion(db: import("mongodb").Db): Promise<number> {
  const meta = await db.collection("meta").findOne<{ commandsVersion?: number }>({ _id: "runtime" as never });
  return meta?.commandsVersion ?? 0;
}

async function bumpCommandVersion(): Promise<void> {
  const db = await getDatabase();
  await db.collection("meta").updateOne(
    { _id: "runtime" as never },
    { $inc: { commandsVersion: 1 }, $set: { updatedAt: new Date() } },
    { upsert: true },
  );
}

export async function loadCommandDefinitions(): Promise<CommandDef[]> {
  const db = await getDatabase();
  const version = await commandVersion(db);
  if (
    globalCache.__miniBotCommands
    && globalCache.__miniBotCommands.expiresAt > Date.now()
    && globalCache.__miniBotCommands.version === version
  ) {
    return globalCache.__miniBotCommands.commands;
  }
  const documents = await db.collection("commands").find({}).sort({ name: 1 }).toArray();
  const commands = documents.map((document) => parseCommandDef({ ...document, _id: undefined }));
  globalCache.__miniBotCommands = { commands, version, expiresAt: Date.now() + CACHE_MS };
  return commands;
}

export function invalidateCommandCache(): void {
  delete globalCache.__miniBotCommands;
}

export async function invalidateCommandCacheGlobally(): Promise<void> {
  await bumpCommandVersion();
  invalidateCommandCache();
}

export async function replaceCommandDefinitions(commands: CommandDef[]): Promise<void> {
  const db = await getDatabase();
  await db.collection("commands").deleteMany({});
  if (commands.length) await db.collection("commands").insertMany(commands.map((command) => ({ ...command })));
  await bumpCommandVersion();
  invalidateCommandCache();
}

export async function upsertCommandDefinition(command: CommandDef): Promise<void> {
  const db = await getDatabase();
  await db.collection("commands").updateOne({ id: command.id }, { $set: { ...command } }, { upsert: true });
  await bumpCommandVersion();
  invalidateCommandCache();
}

export async function deleteCommandDefinition(id: string): Promise<boolean> {
  const db = await getDatabase();
  const result = await db.collection("commands").deleteOne({ id });
  await bumpCommandVersion();
  invalidateCommandCache();
  return result.deletedCount > 0;
}

function createDiscordService(rest: DiscordRestClient): RuntimeDiscordService {
  return {
    addRole: (guildId, userId, roleId) => rest.addRoleToMember(guildId, userId, roleId),
    removeRole: (guildId, userId, roleId) => rest.removeRoleFromMember(guildId, userId, roleId),
    sendMessage: async (channelId, content) => {
      await rest.sendMessage({ channelId, content });
    },
    followUp: async (token, data) => {
      if (!token) throw new Error("Cannot send a follow-up without an interaction token");
      await rest.createFollowupMessage(token, data as never);
    },
  };
}

function createRest(fetchImplementation?: typeof fetch): DiscordRestClient {
  const applicationId = process.env.DISCORD_APPLICATION_ID ?? "";
  const token = process.env.DISCORD_BOT_TOKEN ?? "";
  return new DiscordRestClient({ applicationId, token, fetchImplementation, maxRetries: 1 });
}

export async function syncCommandDefinitions(commands: CommandDef[], fetchImplementation?: typeof fetch): Promise<unknown> {
  const bot = createBot({ fetchImplementation });
  for (const command of commands) {
    bot.commandModule({
      data: commandToDiscordPayload(command) as never,
      handler: () => undefined,
    });
  }

  const globalResult = await bot.syncCommands();
  const rest = createRest(fetchImplementation);
  // shortcut: first 200 guilds, add pagination if a bot outgrows small-community use
  const guilds = await rest.request<Array<{ id: string }>>("/users/@me/guilds?limit=200");
  const guildResults = [];
  for (const guild of guilds) {
    guildResults.push(await bot.syncCommands({ DISCORD_GUILD_ID: guild.id }));
  }
  return { global: globalResult, guildCount: guildResults.length };
}

function interactionFacts(interaction: unknown): InteractionFacts {
  const value = interaction as {
    user?: { id?: string; username?: string; global_name?: string };
    member?: { user?: { id?: string; username?: string; global_name?: string } };
    guild_id?: string;
    token?: string;
    options?: { raw?: readonly { name: string; value?: unknown }[] };
    data?: { options?: readonly { name: string; value?: unknown }[] };
  };
  const user = value.user ?? value.member?.user ?? {};
  const options: Record<string, unknown> = {};
  const dataOptions = Array.isArray(value.data?.options) ? value.data.options : undefined;
  const rawOptions = dataOptions ?? value.options?.raw ?? [];
  for (const option of rawOptions) options[option.name] = option.value;
  return {
    userId: user.id ?? "",
    userName: user.global_name ?? user.username ?? "there",
    guildId: value.guild_id,
    token: value.token,
    options,
    env: process.env,
  };
}

function interactionResponse(result: ExecutionResult) {
  if (result.kind === "modal") return { type: 9, data: result.data };
  if (result.kind === "reply") {
    return {
      type: 4,
      data: {
        ...result.data,
        flags: result.ephemeral ? 64 : undefined,
      },
    };
  }
  return {
    type: 4,
    data: { content: "Done.", flags: 64 },
  };
}

function errorResponse(error: unknown, commandId: string) {
  const stepIndex = typeof error === "object" && error !== null && "stepIndex" in error
    ? Number((error as { stepIndex: unknown }).stepIndex)
    : -1;
  console.error(JSON.stringify({
    event: "command_step_failed",
    commandId,
    stepIndex,
    error: error instanceof Error ? error.message : "unknown",
  }));
  return {
    type: 4,
    data: {
      content: "Something went wrong while running that command. The bot owner can check the runtime logs.",
      flags: 64,
    },
  };
}

async function executeDefinedSteps(
  command: CommandDef,
  steps: CommandDef["steps"],
  interaction: unknown,
  services: { data: RuntimeDataStore; discord: RuntimeDiscordService },
) {
  return interactionResponse(await executeCommandSteps(command, steps, interactionFacts(interaction), services));
}

async function executeWithDiscordDeadline(
  command: CommandDef,
  steps: CommandDef["steps"],
  interaction: { token?: string },
  services: { data: RuntimeDataStore; discord: RuntimeDiscordService },
  rest: DiscordRestClient,
) {
  const execution = executeDefinedSteps(command, steps, interaction, services);
  const timeout = new Promise<{ type: number; data?: { flags?: number } }>((resolve) => {
    setTimeout(() => resolve({ type: 5, data: steps.some((step) => step.type === "reply" && step.ephemeral) ? { flags: 64 } : undefined }), 2300);
  });
  const first = await Promise.race([execution, timeout]);
  if (first.type !== 5) return first;

  const continuation = execution.then(async (final) => {
    if (!interaction.token) return;
    if (final.type === 4) await rest.editOriginal(interaction.token, final.data as never);
  }).catch(async (error) => {
    console.error(JSON.stringify({ event: "background_command_failed", commandId: command.id, error: error instanceof Error ? error.message : "unknown" }));
    if (interaction.token) {
      await rest.editOriginal(interaction.token, { content: "Something went wrong while running that command." }).catch(() => undefined);
    }
  });
  waitUntil(continuation);
  return first;
}

export async function createRuntimeBot(dependencies: RuntimeDependencies = {}): Promise<MiniBot> {
  const commands = await (dependencies.loadCommands ?? loadCommandDefinitions)();
  const bot = createBot({ fetchImplementation: dependencies.fetchImplementation, maxRetries: 1 });
  const rest = createRest(dependencies.fetchImplementation);
  const services = {
    data: dependencies.dataStore ?? new MongoDataStore(),
    discord: dependencies.discordService ?? createDiscordService(rest),
  };

  for (const command of commands) {
    bot.commandModule({
      data: commandToDiscordPayload(command) as never,
      handler: async (interaction: any, _ctx: unknown) => {
        try {
          return await executeWithDiscordDeadline(command, command.steps, interaction as never, services, rest);
        } catch (error) {
          return errorResponse(error, command.id);
        }
      },
    });
  }

  bot.component(/^c:/, async (interaction: any, _ctx: unknown) => {
    const customId = interaction.data.custom_id;
    const parsed = parseRuntimeComponentId(customId);
    const command = parsed ? commands.find((candidate) => candidate.id === parsed.commandId) : undefined;
    const component = command && parsed
      ? command.components?.find((candidate) => candidate.customId === parsed.customId)
      : undefined;
    if (!command || !component) {
      return { type: 4, data: { content: "That action is no longer available.", flags: 64 } };
    }
    try {
      return await executeWithDiscordDeadline(command, component.steps, interaction as never, services, rest);
    } catch (error) {
      return errorResponse(error, command.id);
    }
  });

  bot.onFallback(() => ({
    type: 4,
    data: { content: "This command is not available anymore. Try again after the next sync.", flags: 64 },
  }));

  return bot;
}

export async function handleInteractions(request: Request, dependencies: RuntimeDependencies = {}): Promise<Response> {
  // Discord endpoint validation PINGs must succeed even while MongoDB is still being provisioned.
  try {
    const preview = await request.clone().json() as { type?: number };
    if (preview.type === 1) return createBot({ fetchImplementation: dependencies.fetchImplementation }).fetch(request);
  } catch {
    // Let mini-interactions produce the normal malformed-body response below.
  }
  const bot = await createRuntimeBot(dependencies);
  return bot.fetch(request);
}
