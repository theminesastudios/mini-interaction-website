import { decryptSecret } from "./crypto";
import type { BotRecord } from "./db";
import { redactedError } from "./http";
import { runtimeUrl } from "./bots";

export async function runtimeAdminRequest(bot: BotRecord, path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(runtimeUrl(bot, path), {
    ...init,
    headers: {
      authorization: `Bearer ${decryptSecret(bot.encryptedRuntimeAdminSecret)}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(10_000),
  });
  return response;
}

export async function forwardRuntimeAdmin(bot: BotRecord, path: string, init: RequestInit = {}): Promise<Response> {
  try {
    const upstream = await runtimeAdminRequest(bot, path, init);
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
  } catch (error) {
    return Response.json({ error: redactedError(error) }, { status: 502 });
  }
}
