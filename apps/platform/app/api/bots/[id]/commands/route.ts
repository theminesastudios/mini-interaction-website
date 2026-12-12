import { commandDefSchema } from "@mini-bots/command-schema";
import { requireOwnedBot } from "@/lib/bots";
import { errorJson, isResponse, rateLimit, requireApiUser } from "@/lib/http";
import { forwardRuntimeAdmin } from "@/lib/runtime-client";

async function loadOwned(userId: string, params: Promise<{ id: string }>) {
  const { id } = await params;
  try {
    return await requireOwnedBot(userId, id);
  } catch {
    return null;
  }
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const owned = await loadOwned(user.userId, context.params);
  if (!owned) return errorJson(404, "Bot not found");
  return forwardRuntimeAdmin(owned.bot, "/api/admin/commands");
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "command-write", 120)) return errorJson(429, "Too many command writes");
  const owned = await loadOwned(user.userId, context.params);
  if (!owned) return errorJson(404, "Bot not found");
  const body = await request.json().catch(() => null);
  const parsed = commandDefSchema.safeParse(body);
  if (!parsed.success) return errorJson(400, "Invalid command definition", parsed.error.issues);
  return forwardRuntimeAdmin(owned.bot, "/api/admin/commands", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
}
