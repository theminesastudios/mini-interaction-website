import { z } from "zod";
import { publicBot, requireOwnedBot } from "@/lib/bots";
import { errorJson, isResponse, rateLimit, requireApiUser } from "@/lib/http";
import { provisionBot } from "@/lib/provisioning";

const schema = z.object({ botToken: z.string().min(20).max(200).optional() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "provision", 120)) return errorJson(429, "Too many provisioning checks");
  const { id } = await context.params;
  try {
    await requireOwnedBot(user.userId, id);
  } catch {
    return errorJson(404, "Bot not found");
  }
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return errorJson(400, "Invalid provisioning input");
  const bot = await provisionBot(id, { botToken: parsed.data.botToken });
  return Response.json({ bot: publicBot(bot) });
}
