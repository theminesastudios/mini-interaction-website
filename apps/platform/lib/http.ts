import { getSessionUser, type SessionUser } from "./session";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, init);
}

export function errorJson(status: number, message: string, details?: unknown): Response {
  return Response.json({ error: message, details }, { status });
}

export async function requireApiUser(): Promise<SessionUser | Response> {
  const user = await getSessionUser();
  if (!user) return errorJson(401, "Unauthorized");
  if (!process.env.MONGODB_URI) return errorJson(503, "Platform database is not configured");
  if (!rateLimit(user.userId, "api", 300)) return errorJson(429, "Too many requests");
  return user;
}

export function isResponse(value: unknown): value is Response {
  return value instanceof Response;
}

export function rateLimit(userId: string, key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(bucketKey);
  }
  const bucketKey = `${userId}:${key}`;
  const bucket = buckets.get(bucketKey);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

export function redactedError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown error";
  return message
    .replace(/Bot\s+[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{10,}/gi, "Bot [redacted]")
    .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "mongodb://[redacted]")
    .replace(/Bearer\s+[A-Za-z0-9._-]{10,}/gi, "Bearer [redacted]");
}
