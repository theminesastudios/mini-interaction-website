import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { collections } from "@/lib/db";
import { appUrl } from "@/lib/oauth";
import { getSessionUser, oauthStateCookie } from "@/lib/session";
import { exchangeVercelCode } from "@/lib/vercel";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await getSessionUser();
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const configurationId = url.searchParams.get("configurationId") ?? undefined;
  const teamId = url.searchParams.get("teamId") ?? undefined;
  const expected = (await cookies()).get(oauthStateCookie("vercel"))?.value;
  const [expectedUserId, expectedState] = expected?.split(":", 2) ?? [];

  if (!user || !code || !state || expectedUserId !== user.userId || expectedState !== state) {
    return NextResponse.redirect(`${appUrl(request)}/?vercel=state_error`);
  }
  (await cookies()).delete(oauthStateCookie("vercel"));

  const redirectUri = `${appUrl(request)}/api/auth/vercel/callback`;
  let exchanged;
  try {
    exchanged = await exchangeVercelCode(code, redirectUri);
  } catch {
    return NextResponse.redirect(`${appUrl(request)}/?vercel=exchange_failed`);
  }
  const installationId = exchanged.installation_id ?? configurationId;
  if (!installationId) return NextResponse.redirect(`${appUrl(request)}/?vercel=missing_installation`);

  const { vercelConnections } = await collections();
  const now = new Date();
  await vercelConnections.updateOne(
    { userId: user.userId, installationId },
    {
      $set: {
        teamId: exchanged.team_id ?? teamId,
        updatedAt: now,
      },
      $setOnInsert: {
        id: crypto.randomUUID(),
        userId: user.userId,
        installationId,
        createdAt: now,
      },
    },
    { upsert: true },
  );

  return NextResponse.redirect(`${appUrl(request)}/?vercel=connected`);
}
