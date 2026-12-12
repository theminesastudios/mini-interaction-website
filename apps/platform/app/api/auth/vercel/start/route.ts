import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireApiUser, isResponse } from "@/lib/http";
import { newState, vercelInstallUrl } from "@/lib/oauth";
import { oauthStateCookie } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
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
