import { z } from "zod";
import { publicBot, requireOwnedBot } from "@/lib/bots";
import { triggerRuntimeRedeploy } from "@/lib/env-admin";
import { errorJson, isResponse, rateLimit, redactedError, requireApiUser } from "@/lib/http";
import { collections } from "@/lib/db";
import { deleteProject, upsertProjectEnv } from "@/lib/vercel";

const patchSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  botToken: z.string().min(20).max(200).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "settings-write", 45)) return errorJson(429, "Too many settings writes");
  const { id } = await context.params;
  try {
    const { bot, connection } = await requireOwnedBot(user.userId, id);
    const parsed = patchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorJson(400, "Invalid settings input", parsed.error?.issues);
    const { bots } = await collections();
    if (parsed.data.name) {
      await bots.updateOne({ id: bot.id }, { $set: { name: parsed.data.name, updatedAt: new Date() } });
    }
    let deployment;
    if (parsed.data.botToken) {
      if (!bot.vercelProjectId) throw new Error("Bot project is missing");
      const validation = await fetch("https://discord.com/api/v10/applications/@me", {
        headers: { authorization: `Bot ${parsed.data.botToken}` },
      });
      if (!validation.ok) return errorJson(400, `Discord rejected the bot token (${validation.status})`);
      const application = await validation.json() as { id?: string };
      if (application.id !== bot.applicationId) return errorJson(400, "That token belongs to a different Discord application");
      await upsertProjectEnv(connection, bot.vercelProjectId, {
        key: "DISCORD_BOT_TOKEN",
        value: parsed.data.botToken,
        type: "sensitive",
      });
      deployment = await triggerRuntimeRedeploy(connection, bot);
    }
    const updated = await bots.findOne({ id: bot.id });
    return Response.json({ bot: updated ? publicBot(updated) : null, deployment });
  } catch (error) {
    if (error instanceof Error && error.message === "Bot not found") return errorJson(404, "Bot not found");
    return errorJson(502, redactedError(error));
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await context.params;
  try {
    const { bot, connection } = await requireOwnedBot(user.userId, id);
    const body = await request.json().catch(() => ({})) as { deleteProject?: boolean; botToken?: string; confirm?: string };
    if (body.confirm !== bot.name) return errorJson(400, "Type the bot name to confirm deletion");

    if (body.botToken) {
      await fetch("https://discord.com/api/v10/applications/@me", {
        method: "PATCH",
        headers: { authorization: `Bot ${body.botToken}`, "content-type": "application/json" },
        body: JSON.stringify({ interactions_endpoint_url: null }),
      }).catch(() => undefined);
    }
    if (body.deleteProject && bot.vercelProjectId) await deleteProject(connection, bot.vercelProjectId);
    const { bots } = await collections();
    await bots.deleteOne({ id: bot.id, userId: user.userId });
    return Response.json({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Bot not found") return errorJson(404, "Bot not found");
    return errorJson(502, redactedError(error));
  }
}
