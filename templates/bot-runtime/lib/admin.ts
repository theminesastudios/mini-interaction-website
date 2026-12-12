import { commandDefSchema, parseCommandDef, type CommandDef } from "@mini-bots/command-schema";
import { requireAdmin } from "./admin-auth.js";
import { getDatabase } from "./db.js";
import {
  deleteCommandDefinition,
  invalidateCommandCacheGlobally,
  loadCommandDefinitions,
  syncCommandDefinitions,
  upsertCommandDefinition,
} from "./runtime.js";

function jsonError(status: number, message: string, details?: unknown): Response {
  return Response.json({ error: message, details }, { status });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("Invalid JSON body");
  }
}

async function syncAfterMutation(): Promise<{ synced: boolean; error?: string }> {
  try {
    await syncCommandDefinitions(await loadCommandDefinitions());
    return { synced: true };
  } catch (error) {
    return { synced: false, error: error instanceof Error ? error.message.replace(/Bot\s+[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{10,}/g, "Bot [redacted]") : "sync failed" };
  }
}

export async function handleCommandsIndex(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  if (request.method === "GET") {
    return Response.json({ commands: await loadCommandDefinitions() });
  }

  if (request.method === "POST" || request.method === "PUT") {
    let body: unknown;
    try {
      body = await readJson(request);
    } catch (error) {
      return jsonError(400, error instanceof Error ? error.message : "Invalid JSON body");
    }

    const input = Array.isArray(body) ? body : [body];
    const parsed = input.map((item) => commandDefSchema.safeParse(item));
    const invalid = parsed.find((result) => !result.success);
    if (invalid) return jsonError(400, "Invalid command definition", "error" in invalid ? invalid.error.issues : undefined);

    const commands = parsed.map((result) => (result as { success: true; data: CommandDef }).data);
    for (const command of commands) await upsertCommandDefinition(command);
    const sync = await syncAfterMutation();
    return Response.json({ commands, sync }, { status: sync.synced ? 200 : 502 });
  }

  return jsonError(405, "Method not allowed");
}

export async function handleCommandById(request: Request, id: string): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  if (request.method === "GET") {
    const command = (await loadCommandDefinitions()).find((candidate) => candidate.id === id);
    return command ? Response.json({ command }) : jsonError(404, "Command not found");
  }

  if (request.method === "PUT") {
    let body: unknown;
    try {
      body = await readJson(request);
    } catch (error) {
      return jsonError(400, error instanceof Error ? error.message : "Invalid JSON body");
    }
    const parsed = commandDefSchema.safeParse({ ...(body as object), id });
    if (!parsed.success) return jsonError(400, "Invalid command definition", parsed.error.issues);
    await upsertCommandDefinition(parsed.data);
    const sync = await syncAfterMutation();
    return Response.json({ command: parsed.data, sync }, { status: sync.synced ? 200 : 502 });
  }

  if (request.method === "DELETE") {
    const deleted = await deleteCommandDefinition(id);
    if (!deleted) return jsonError(404, "Command not found");
    const sync = await syncAfterMutation();
    return Response.json({ deleted: true, sync }, { status: sync.synced ? 200 : 502 });
  }

  return jsonError(405, "Method not allowed");
}

export async function handleCacheInvalidate(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;
  if (request.method !== "POST") return jsonError(405, "Method not allowed");
  await invalidateCommandCacheGlobally();
  return Response.json({ invalidated: true });
}

export async function handleAdminHealth(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;
  if (request.method !== "GET") return jsonError(405, "Method not allowed");

  let database = false;
  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });
    database = true;
  } catch {
    database = false;
  }

  let discordTokenValid = false;
  if (process.env.DISCORD_BOT_TOKEN) {
    try {
      const response = await fetch("https://discord.com/api/v10/applications/@me", {
        headers: { authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
        signal: AbortSignal.timeout(3000),
      });
      discordTokenValid = response.ok;
    } catch {
      discordTokenValid = false;
    }
  }

  return Response.json({
    ok: database && discordTokenValid,
    env: {
      DISCORD_BOT_TOKEN: Boolean(process.env.DISCORD_BOT_TOKEN),
      DISCORD_PUBLIC_KEY: Boolean(process.env.DISCORD_PUBLIC_KEY),
      DISCORD_APPLICATION_ID: Boolean(process.env.DISCORD_APPLICATION_ID),
      MONGODB_URI: Boolean(process.env.MONGODB_URI),
      RUNTIME_ADMIN_SECRET: Boolean(process.env.RUNTIME_ADMIN_SECRET),
    },
    database,
    discordTokenValid,
  });
}
