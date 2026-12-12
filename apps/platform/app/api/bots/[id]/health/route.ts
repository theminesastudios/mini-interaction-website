import { requireOwnedBot } from "@/lib/bots";
import { errorJson, isResponse, requireApiUser } from "@/lib/http";
import { forwardRuntimeAdmin } from "@/lib/runtime-client";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await context.params;
  try {
    const { bot } = await requireOwnedBot(user.userId, id);
    return forwardRuntimeAdmin(bot, "/api/admin/health");
  } catch {
    return errorJson(404, "Bot not found");
  }
}
