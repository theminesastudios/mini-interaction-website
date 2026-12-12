import { commandDefSchema } from "@mini-bots/command-schema";
import { requireOwnedBot } from "@/lib/bots";
import { errorJson, isResponse, rateLimit, requireApiUser } from "@/lib/http";
import { forwardRuntimeAdmin } from "@/lib/runtime-client";

async function owned(userId: string, context: { params: Promise<{ id: string; commandId: string }> }) {
  const params = await context.params;
  try {
    return { ...(await requireOwnedBot(userId, params.id)), params };
  } catch {
    return null;
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string; commandId: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "command-write", 120)) return errorJson(429, "Too many command writes");
  const result = await owned(user.userId, context);
  if (!result) return errorJson(404, "Bot not found");
  const body = await request.json().catch(() => null);
  const parsed = commandDefSchema.safeParse({ ...(body as object), id: result.params.commandId });
  if (!parsed.success) return errorJson(400, "Invalid command definition", parsed.error.issues);
  return forwardRuntimeAdmin(result.bot, `/api/admin/commands/${encodeURIComponent(result.params.commandId)}`, {
    method: "PUT",
    body: JSON.stringify(parsed.data),
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; commandId: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const result = await owned(user.userId, context);
  if (!result) return errorJson(404, "Bot not found");
  return forwardRuntimeAdmin(result.bot, `/api/admin/commands/${encodeURIComponent(result.params.commandId)}`, {
    method: "DELETE",
  });
}
