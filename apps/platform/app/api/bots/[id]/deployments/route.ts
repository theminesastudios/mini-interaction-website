import { requireOwnedBot } from "@/lib/bots";
import { errorJson, isResponse, redactedError, requireApiUser } from "@/lib/http";
import { listDeployments } from "@/lib/vercel";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await context.params;
  try {
    const { bot, connection } = await requireOwnedBot(user.userId, id);
    if (!bot.vercelProjectId) return errorJson(404, "Bot project not found");
    return Response.json({ deployments: await listDeployments(connection, bot.vercelProjectId) });
  } catch (error) {
    if (error instanceof Error && error.message === "Bot not found") return errorJson(404, "Bot not found");
    return errorJson(502, redactedError(error));
  }
}
