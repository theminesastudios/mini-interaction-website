import { createHash, timingSafeEqual } from "node:crypto";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function constantTimeEqual(left: string, right: string): boolean {
  const a = digest(left);
  const b = digest(right);
  return timingSafeEqual(a, b);
}

export function isAdminAuthorized(request: Request, secret = process.env.RUNTIME_ADMIN_SECRET): boolean {
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(/\s+/, 2);
  return scheme?.toLowerCase() === "bearer" && Boolean(token) && constantTimeEqual(token, secret);
}

export function requireAdmin(request: Request): Response | null {
  if (isAdminAuthorized(request)) return null;
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
