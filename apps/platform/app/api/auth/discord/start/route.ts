import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { appUrl, discordAuthorizeUrl, newState } from "@/lib/oauth";
import { oauthStateCookie } from "@/lib/session";

export async function GET(request: Request) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/signin?error=discord-not-configured", request.url));
  const state = await newState();
  const redirectUri = `${appUrl(request)}/api/auth/discord/callback`;
  (await cookies()).set(oauthStateCookie("discord"), state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return NextResponse.redirect(discordAuthorizeUrl(clientId, redirectUri, state));
}
