import { z } from "zod";
import { requireOwnedBot } from "@/lib/bots";
import { triggerRuntimeRedeploy } from "@/lib/env-admin";
import { errorJson, isResponse, rateLimit, redactedError, requireApiUser } from "@/lib/http";
import { deleteProjectEnv, listProjectEnv, updateProjectEnv } from "@/lib/vercel";

const schema = z.object({
  value: z.string().max(4000),
  sensitive: z.boolean().default(false),
});

async function owned(userId: string, context: { params: Promise<{ id: string; key: string }> }) {
  const params = await context.params;
  if (!/^USER_[A-Z0-9_]{1,60}$/.test(params.key)) return null;
  try {
    return { ...(await requireOwnedBot(userId, params.id)), key: params.key };
  } catch {
    return null;
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string; key: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "env-write", 90)) return errorJson(429, "Too many environment writes");
  const result = await owned(user.userId, context);
  if (!result?.bot.vercelProjectId) return errorJson(404, "Variable or bot not found");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorJson(400, "Invalid value", parsed.error?.issues);
  try {
    await updateProjectEnv(result.connection, result.bot.vercelProjectId, {
      key: result.key,
      value: parsed.data.value,
      type: parsed.data.sensitive ? "sensitive" : "plain",
    });
    const deployment = await triggerRuntimeRedeploy(result.connection, result.bot);
    return Response.json({ saved: true, deployment });
  } catch (error) {
    return errorJson(502, redactedError(error));
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; key: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const result = await owned(user.userId, context);
  if (!result?.bot.vercelProjectId) return errorJson(404, "Variable or bot not found");
  try {
    const env = await listProjectEnv(result.connection, result.bot.vercelProjectId);
    const item = env.find((candidate) => candidate.key === result.key);
    if (item?.id) await deleteProjectEnv(result.connection, result.bot.vercelProjectId, item.id);
    const deployment = await triggerRuntimeRedeploy(result.connection, result.bot);
    return Response.json({ deleted: true, deployment });
  } catch (error) {
    return errorJson(502, redactedError(error));
  }
}
