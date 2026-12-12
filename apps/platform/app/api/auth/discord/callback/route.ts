import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { collections } from "@/lib/db";
import { appUrl } from "@/lib/oauth";
import { oauthStateCookie, setSession } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = (await cookies()).get(oauthStateCookie("discord"))?.value;
  if (!code || !state || !expected || state !== expected) {
    return NextResponse.redirect(`${appUrl(request)}/signin?error=oauth_state`);
  }
  (await cookies()).delete(oauthStateCookie("discord"));

  const redirectUri = `${appUrl(request)}/api/auth/discord/callback`;
  const tokenResponse = await fetch("https://discord.com/api/v10/oauth2/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID ?? "",
      client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });
  if (!tokenResponse.ok) return NextResponse.redirect(`${appUrl(request)}/signin?error=discord_token`);
  const token = await tokenResponse.json() as { access_token: string };

  const userResponse = await fetch("https://discord.com/api/v10/users/@me", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!userResponse.ok) return NextResponse.redirect(`${appUrl(request)}/signin?error=discord_user`);
  const discordUser = await userResponse.json() as { id: string; username: string; global_name?: string; avatar?: string };

  const { users } = await collections();
  const now = new Date();
  const name = discordUser.global_name ?? discordUser.username;
  const avatar = discordUser.avatar ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png` : undefined;
  await users.updateOne(
    { discordId: discordUser.id },
    {
      $set: { name, avatar, updatedAt: now },
      $setOnInsert: { id: crypto.randomUUID(), discordId: discordUser.id, createdAt: now },
    },
    { upsert: true },
  );
  const user = await users.findOne({ discordId: discordUser.id });
  if (!user) throw new Error("Failed to create user");
  await setSession({ userId: user.id, discordId: user.discordId, name: user.name, avatar: user.avatar });
  return NextResponse.redirect(`${appUrl(request)}/`);
}
