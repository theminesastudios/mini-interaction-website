import type { VercelConnection } from "./db";

const API = "https://api.vercel.com";

type TokenCacheEntry = { token: string; expiresAt: number };
const tokenCache = new Map<string, TokenCacheEntry>();

export type VercelDeploymentFile = {
  file: string;
  data: string;
  encoding?: "base64";
};

function integrationCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.VERCEL_INTEGRATION_CLIENT_ID;
  const clientSecret = process.env.VERCEL_INTEGRATION_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Vercel integration credentials are not configured");
  return { clientId, clientSecret };
}

export async function exchangeVercelCode(code: string, redirectUri: string) {
  const { clientId, clientSecret } = integrationCredentials();
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri });
  const response = await fetch(`${API}/v2/oauth/access_token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) throw new Error(`Vercel code exchange failed (${response.status})`);
  return await response.json() as {
    access_token: string;
    installation_id?: string;
    user_id?: string;
    team_id?: string | null;
    expires_in?: number;
  };
}

export async function getInstallationToken(connection: VercelConnection): Promise<string> {
  const cached = tokenCache.get(connection.installationId);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const { clientId, clientSecret } = integrationCredentials();
  const response = await fetch(`${API}/v2/oauth/access_token`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      installation_id: connection.installationId,
    }),
  });
  if (!response.ok) throw new Error(`Vercel token request failed (${response.status})`);
  const data = await response.json() as { access_token: string; expires_in?: number };
  tokenCache.set(connection.installationId, {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  });
  return data.access_token;
}

export async function vercelApi<T>(
  connection: VercelConnection,
  path: string,
  init: RequestInit & { query?: Record<string, string | undefined> } = {},
): Promise<T> {
  const token = await getInstallationToken(connection);
  const url = new URL(`${API}${path}`);
  if (connection.teamId) url.searchParams.set("teamId", connection.teamId);
  for (const [key, value] of Object.entries(init.query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) {
    let code = "";
    try {
      const body = await response.clone().json() as { error?: { code?: string } };
      code = body.error?.code ? ` ${body.error.code}` : "";
    } catch {}
    throw new Error(`Vercel API ${response.status}${code}`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function findProject(connection: VercelConnection, name: string) {
  try {
    return await vercelApi<{ id: string; name: string }>(connection, `/v9/projects/${encodeURIComponent(name)}`);
  } catch {
    return null;
  }
}

export async function createProject(connection: VercelConnection, name: string) {
  const existing = await findProject(connection, name);
  if (existing) return existing;
  return vercelApi<{ id: string; name: string }>(connection, "/v11/projects", {
    method: "POST",
    body: JSON.stringify({
      name,
      framework: null,
      publicSource: false,
      ssoProtection: null,
    }),
  });
}

export type ProjectEnv = {
  id?: string;
  key: string;
  value?: string;
  type?: string;
  target?: string[] | string;
};

export async function upsertProjectEnv(connection: VercelConnection, projectId: string, env: ProjectEnv) {
  return vercelApi(connection, `/v10/projects/${encodeURIComponent(projectId)}/env`, {
    method: "POST",
    query: { upsert: "true" },
    body: JSON.stringify({
      key: env.key,
      value: env.value,
      type: env.type ?? "plain",
      target: env.target ?? ["production", "preview", "development"],
    }),
  });
}

export async function updateProjectEnv(connection: VercelConnection, projectId: string, env: ProjectEnv) {
  const existing = await listProjectEnv(connection, projectId);
  const matches = existing.filter((item) => item.key === env.key && item.id);
  if (!matches.length) return upsertProjectEnv(connection, projectId, env);
  return Promise.all(matches.map((item) => vercelApi(connection, `/v9/projects/${encodeURIComponent(projectId)}/env/${encodeURIComponent(item.id!)}`, {
    method: "PATCH",
    body: JSON.stringify({
      key: env.key,
      value: env.value,
      type: env.type ?? "plain",
      target: env.target ?? ["production", "preview", "development"],
    }),
  })));
}

export async function listProjectEnv(connection: VercelConnection, projectId: string): Promise<ProjectEnv[]> {
  const data = await vercelApi<{ envs?: ProjectEnv[] } | ProjectEnv[]>(connection, `/v10/projects/${encodeURIComponent(projectId)}/env`);
  return Array.isArray(data) ? data : data.envs ?? [];
}

export async function deleteProjectEnv(connection: VercelConnection, projectId: string, envIdOrKey: string) {
  return vercelApi(connection, `/v10/projects/${encodeURIComponent(projectId)}/env/${encodeURIComponent(envIdOrKey)}`, {
    method: "DELETE",
  });
}

export async function createDeployment(
  connection: VercelConnection,
  project: { id: string; name: string },
  files: VercelDeploymentFile[],
) {
  return vercelApi<{ id: string; url: string; readyState?: string; alias?: string[] }>(connection, "/v13/deployments", {
    method: "POST",
    query: { forceNew: "1", skipAutoDetectionConfirmation: "1" },
    body: JSON.stringify({
      name: project.name,
      project: project.id,
      target: "production",
      files,
      projectSettings: { framework: null },
    }),
  });
}

export async function getDeployment(connection: VercelConnection, idOrUrl: string) {
  return vercelApi<{ id: string; url: string; readyState: string; createdAt?: number; alias?: string[]; error?: { message?: string } }>(
    connection,
    `/v13/deployments/${encodeURIComponent(idOrUrl)}`,
  );
}

export async function redeploy(connection: VercelConnection, project: { id: string; name: string }, deploymentId?: string) {
  return vercelApi<{ id: string; url: string; readyState?: string; alias?: string[] }>(connection, "/v13/deployments", {
    method: "POST",
    query: { forceNew: "1", skipAutoDetectionConfirmation: "1" },
    body: JSON.stringify({
      name: project.name,
      project: project.id,
      target: "production",
      deploymentId,
      projectSettings: { framework: null },
    }),
  });
}

export async function listDeployments(connection: VercelConnection, projectId: string, limit = 20) {
  const data = await vercelApi<{ deployments?: unknown[] }>(connection, "/v6/deployments", {
    query: { projectId, limit: String(limit) },
  });
  return data.deployments ?? [];
}

export async function deleteProject(connection: VercelConnection, projectId: string) {
  return vercelApi(connection, `/v9/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
}
