import { randomSecret } from "./crypto";

export function appUrl(request: Request): string {
  return process.env.APP_URL ?? new URL(request.url).origin;
}

export async function newState(): Promise<string> {
  return randomSecret(24);
}

export function discordAuthorizeUrl(clientId: string, redirectUri: string, state: string): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "identify");
  url.searchParams.set("state", state);
  return url.toString();
}

export function vercelInstallUrl(state: string): string {
  const configured = process.env.VERCEL_INTEGRATION_INSTALL_URL;
  const slug = process.env.VERCEL_INTEGRATION_SLUG;
  const base = configured ?? (slug ? `https://vercel.com/integrations/${slug}/new` : "https://vercel.com/integrations/console");
  const url = new URL(base);
  url.searchParams.set("state", state);
  return url.toString();
}
