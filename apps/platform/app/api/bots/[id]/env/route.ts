import { z } from "zod";
import { requireOwnedBot } from "@/lib/bots";
import { userEnvVars, triggerRuntimeRedeploy } from "@/lib/env-admin";
import { errorJson, isResponse, rateLimit, redactedError, requireApiUser } from "@/lib/http";
import { updateProjectEnv } from "@/lib/vercel";

const schema = z.object({
  key: z.string().regex(/^USER_[A-Z0-9_]{1,60}$/),
  value: z.string().max(4000),
  sensitive: z.boolean().default(false),
});

async function owned(userId: string, params: Promise<{ id: string }>) {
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
  const result = await owned(user.userId, context.params);
  if (!result?.bot.vercelProjectId) return errorJson(404, "Bot not found");
  return Response.json({ env: await userEnvVars(result.connection, result.bot.vercelProjectId) });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!rateLimit(user.userId, "env-write", 90)) return errorJson(429, "Too many environment writes");
  const result = await owned(user.userId, context.params);
  if (!result?.bot.vercelProjectId) return errorJson(404, "Bot not found");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorJson(400, "USER_* key and value are required", parsed.error?.issues);

  try {
    await updateProjectEnv(result.connection, result.bot.vercelProjectId, {
      key: parsed.data.key,
      value: parsed.data.value,
      type: parsed.data.sensitive ? "sensitive" : "plain",
    });
    const deployment = await triggerRuntimeRedeploy(result.connection, result.bot);
    return Response.json({ saved: true, deployment });
  } catch (error) {
    return errorJson(502, redactedError(error));
  }
}
