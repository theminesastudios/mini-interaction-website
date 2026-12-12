import { getOwnedBot, publicBot } from "@/lib/bots";
import { errorJson, isResponse, requireApiUser } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await context.params;
  const { bot } = await getOwnedBot(user.userId, id);
  if (!bot) return errorJson(404, "Bot not found");
  return Response.json({ bot: publicBot(bot) });
}
