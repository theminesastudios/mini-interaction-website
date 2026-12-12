import { collections, type BotRecord, type VercelConnection } from "./db";

export function publicBot(bot: BotRecord) {
  const { encryptedRuntimeAdminSecret, ...safe } = bot;
  void encryptedRuntimeAdminSecret;
  return safe;
}

export async function getOwnedBot(userId: string, botId: string) {
  const { bots, vercelConnections } = await collections();
  const bot = await bots.findOne({ id: botId, userId });
  if (!bot) return {};
  const connection = await vercelConnections.findOne({ id: bot.vercelConnectionId, userId });
  return { bot, connection: connection ?? undefined };
}

export async function requireOwnedBot(userId: string, botId: string): Promise<{ bot: BotRecord; connection: VercelConnection }> {
  const { bot, connection } = await getOwnedBot(userId, botId);
  if (!bot || !connection) throw new Error("Bot not found");
  return { bot, connection };
}

export function runtimeUrl(bot: BotRecord, path: string): string {
  if (!bot.productionUrl) throw new Error("Bot has no production URL");
  return `${bot.productionUrl}${path}`;
}
