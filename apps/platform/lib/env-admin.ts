import type { BotRecord, VercelConnection } from "./db";
import { collections } from "./db";
import { findProject, listProjectEnv, redeploy } from "./vercel";

export function publicEnvVars(items: Array<{ id?: string; key: string; value?: string; type?: string; target?: string[] | string }>) {
  return items
    .filter((item) => item.key.startsWith("USER_"))
    .map((item) => ({
      id: item.id,
      key: item.key,
      value: item.type === "sensitive" ? undefined : item.value,
      sensitive: item.type === "sensitive",
      target: item.target,
    }));
}

export async function triggerRuntimeRedeploy(connection: VercelConnection, bot: BotRecord) {
  if (!bot.vercelProjectId) throw new Error("Bot has no Vercel project");
  const project = await findProject(connection, bot.vercelProjectId);
  const deployment = await redeploy(
    connection,
    { id: bot.vercelProjectId, name: project?.name ?? bot.vercelProjectId },
    bot.lastDeploymentId,
  );
  const { bots } = await collections();
  await bots.updateOne({ id: bot.id }, { $set: { lastDeploymentId: deployment.id, lastDeploymentAt: new Date(), updatedAt: new Date() } });
  return deployment;
}

export async function userEnvVars(connection: VercelConnection, projectId: string) {
  return publicEnvVars(await listProjectEnv(connection, projectId));
}
