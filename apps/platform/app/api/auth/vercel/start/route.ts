import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { errorJson, requireApiUser, isResponse } from "@/lib/http";
import { newState, vercelInstallUrl } from "@/lib/oauth";
import { oauthStateCookie } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!process.env.VERCEL_INTEGRATION_SLUG && !process.env.VERCEL_INTEGRATION_INSTALL_URL) {
    return errorJson(503, "Vercel integration is not configured");
  }
  const state = await newState();
  (await cookies()).set(oauthStateCookie("vercel"), `${user.userId}:${state}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 900,
  });
  return NextResponse.redirect(vercelInstallUrl(state));
}
