import { NextResponse } from "next/server";
import { appUrl } from "@/lib/oauth";
import { clearSession } from "@/lib/session";

export async function POST(request: Request) {
  await clearSession();
  return NextResponse.redirect(`${appUrl(request)}/signin`);
}
