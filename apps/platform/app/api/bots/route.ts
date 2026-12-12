import { z } from "zod";
import { collections } from "@/lib/db";
import { errorJson, isResponse, rateLimit, requireApiUser } from "@/lib/http";
import { createBotRecord, provisionBot } from "@/lib/provisioning";
import { publicBot } from "@/lib/bots";

const createSchema = z.object({
  botToken: z.string().min(20).max(200),
});

export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { bots, vercelConnections } = await collections();
  const [items, connections] = await Promise.all([
    bots.find({ userId: user.userId }).sort({ createdAt: -1 }).toArray(),
    vercelConnections.find({ userId: user.userId }).toArray(),
  ]);
  return Response.json({
    bots: items.map(publicBot),
    vercelConnected: connections.length > 0,
  });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "create-bot", 10)) return errorJson(429, "Too many bot creation attempts");

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorJson(400, "A valid Discord bot token is required");

  const { vercelConnections, bots } = await collections();
  const connection = await vercelConnections.findOne({ userId: user.userId }, { sort: { createdAt: -1 } });
  if (!connection) return errorJson(400, "Connect Vercel before creating a bot");

  const record = createBotRecord(user.userId, connection.id);
  const now = new Date();
  await bots.insertOne({ ...record, createdAt: now, updatedAt: now });
  const bot = await provisionBot(record.id, { botToken: parsed.data.botToken });
  return Response.json({ bot: publicBot(bot) }, { status: 201 });
}
