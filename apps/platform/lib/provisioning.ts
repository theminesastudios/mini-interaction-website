import { decryptSecret, encryptSecret, randomSecret, redactSecrets } from "./crypto";
import { collections, type BotRecord, type ProvisionStepState, type VercelConnection } from "./db";
import { runtimeTemplateFiles } from "./runtime-template";
import {
  createDeployment,
  createProject,
  findProject,
  getDeployment,
  listProjectEnv,
  upsertProjectEnv,
  type VercelDeploymentFile,
} from "./vercel";

const STEP_LABELS: Array<[string, string]> = [
  ["validate-token", "Validate Discord bot token"],
  ["create-project", "Create Vercel project"],
  ["write-env", "Write runtime environment variables"],
  ["database", "Connect MongoDB Atlas"],
  ["deploy", "Deploy bot runtime"],
  ["discord-endpoint", "Configure Discord interactions endpoint"],
  ["health", "Run health check"],
];

export function initialSteps(): ProvisionStepState[] {
  return STEP_LABELS.map(([id, label]) => ({ id, label, status: "pending", updatedAt: new Date() }));
}

async function updateBot(botId: string, update: Record<string, unknown>) {
  const { bots } = await collections();
  await bots.updateOne({ id: botId }, { $set: { ...update, updatedAt: new Date() } });
}

async function updateStep(bot: BotRecord, stepId: string, patch: Partial<ProvisionStepState>) {
  const provisioning = bot.provisioning.map((step) => step.id === stepId
    ? { ...step, ...patch, updatedAt: new Date() }
    : step);
  await updateBot(bot.id, { provisioning });
  bot.provisioning = provisioning as ProvisionStepState[];
}

function step(bot: BotRecord, id: string): ProvisionStepState {
  return bot.provisioning.find((candidate) => candidate.id === id) ?? { id, label: id, status: "pending", updatedAt: new Date() };
}

async function failStep(bot: BotRecord, stepId: string, error: unknown): Promise<void> {
  await updateStep(bot, stepId, { status: "error", detail: redactSecrets(error instanceof Error ? error.message : "Unknown error") });
  await updateBot(bot.id, { status: "error" });
}

async function getBotAndConnection(botId: string) {
  const { bots, vercelConnections } = await collections();
  const bot = await bots.findOne({ id: botId });
  if (!bot) throw new Error("Bot not found");
  const connection = await vercelConnections.findOne({ id: bot.vercelConnectionId, userId: bot.userId });
  if (!connection) throw new Error("Vercel connection not found");
  return { bot, connection };
}

type DiscordApplication = {
  id: string;
  verify_key: string;
  name: string;
  icon?: string | null;
};

async function validateDiscordToken(token: string): Promise<DiscordApplication> {
  const response = await fetch("https://discord.com/api/v10/applications/@me", {
    headers: { authorization: `Bot ${token}` },
  });
  if (!response.ok) throw new Error(`Discord rejected the bot token (${response.status})`);
  return await response.json() as DiscordApplication;
}

function projectName(applicationId: string): string {
  return `mini-bot-${applicationId}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 52);
}

async function templateFiles(): Promise<VercelDeploymentFile[]> {
  return runtimeTemplateFiles.map((file) => ({ file: file.file, data: Buffer.from(file.data, "utf8").toString("base64"), encoding: "base64" as const }));
}

function avatarUrl(application: DiscordApplication): string | undefined {
  return application.icon ? `https://cdn.discordapp.com/avatars/${application.id}/${application.icon}.png` : undefined;
}

async function ensureMongo(connection: VercelConnection, projectId: string): Promise<boolean> {
  const env = await listProjectEnv(connection, projectId);
  return env.some((item) => item.key === "MONGODB_URI");
}

async function provisionBotLocked(botId: string, input: { botToken?: string } = {}): Promise<BotRecord> {
  const { bot, connection } = await getBotAndConnection(botId);
  try {
    let validatedApplication: DiscordApplication | undefined;
    async function requireValidatedToken(): Promise<DiscordApplication> {
      if (!input.botToken) throw new Error("A Discord bot token is required for this step");
      if (!validatedApplication) {
        validatedApplication = await validateDiscordToken(input.botToken);
        if (bot.applicationId && bot.applicationId !== validatedApplication.id) {
          throw new Error("This Discord bot token belongs to a different application");
        }
      }
      return validatedApplication;
    }
    if (step(bot, "validate-token").status !== "complete") {
      await updateStep(bot, "validate-token", { status: "running" });
      const application = await requireValidatedToken();
      await updateBot(bot.id, {
        applicationId: application.id,
        publicKey: application.verify_key,
        name: application.name,
        avatar: avatarUrl(application),
      });
      bot.applicationId = application.id;
      bot.name = application.name;
      await updateStep(bot, "validate-token", { status: "complete" });
    }

    if (!bot.applicationId || !bot.publicKey) throw new Error("Discord application details are missing; restart provisioning with the bot token");

    if (step(bot, "create-project").status !== "complete") {
      await updateStep(bot, "create-project", { status: "running" });
      const project = await createProject(connection, projectName(bot.applicationId));
      await updateBot(bot.id, { vercelProjectId: project.id });
      bot.vercelProjectId = project.id;
      await updateStep(bot, "create-project", { status: "complete", detail: project.name });
    }
    if (!bot.vercelProjectId) throw new Error("Vercel project id is missing");

    if (step(bot, "write-env").status !== "complete") {
      await updateStep(bot, "write-env", { status: "running" });
      const adminSecret = decryptSecret(bot.encryptedRuntimeAdminSecret);
      await requireValidatedToken();
      await Promise.all([
        upsertProjectEnv(connection, bot.vercelProjectId, { key: "DISCORD_BOT_TOKEN", value: input.botToken, type: "sensitive" }),
        upsertProjectEnv(connection, bot.vercelProjectId, { key: "DISCORD_PUBLIC_KEY", value: bot.publicKey, type: "plain" }),
        upsertProjectEnv(connection, bot.vercelProjectId, { key: "DISCORD_APPLICATION_ID", value: bot.applicationId, type: "plain" }),
        upsertProjectEnv(connection, bot.vercelProjectId, { key: "RUNTIME_ADMIN_SECRET", value: adminSecret, type: "sensitive" }),
      ]);
      await updateStep(bot, "write-env", { status: "complete" });
    }

    if (step(bot, "database").status !== "complete") {
      const marketplaceUrl = process.env.VERCEL_MONGODB_MARKETPLACE_URL ?? "https://vercel.com/marketplace/mongodbatlas/atlas";
      await updateStep(bot, "database", {
        status: "running",
        detail: "Checking for MONGODB_URI",
      });
      if (!(await ensureMongo(connection, bot.vercelProjectId))) {
        await updateStep(bot, "database", {
          status: "waiting",
          detail: "Add MongoDB Atlas from the Vercel Marketplace and connect it to this project; the platform will continue automatically when MONGODB_URI appears.",
        });
        await updateBot(bot.id, { status: "waiting", marketplaceUrl });
        return (await getBotAndConnection(bot.id)).bot;
      }
      await updateStep(bot, "database", { status: "complete" });
    }

    if (step(bot, "deploy").status !== "complete") {
      const retryErroredDeployment = step(bot, "deploy").status === "error";
      await updateStep(bot, "deploy", { status: "running", detail: "Creating deployment" });
      const project = { id: bot.vercelProjectId, name: projectName(bot.applicationId) };
      let deploymentId = bot.lastDeploymentId;
      if (!deploymentId || retryErroredDeployment) {
        const deployment = await createDeployment(connection, project, await templateFiles());
        deploymentId = deployment.id;
        await updateBot(bot.id, { lastDeploymentId: deployment.id, lastDeploymentAt: new Date() });
      }
      const deployment = await getDeployment(connection, deploymentId!);
      if (deployment.readyState === "ERROR" || deployment.readyState === "CANCELED") throw new Error(deployment.error?.message ?? `Vercel deployment ${deployment.readyState.toLowerCase()}`);
      if (deployment.readyState !== "READY") {
        await updateStep(bot, "deploy", { status: "waiting", detail: `Deployment is ${deployment.readyState.toLowerCase()}` });
        await updateBot(bot.id, { status: "waiting" });
        return (await getBotAndConnection(bot.id)).bot;
      }
      const productionAlias = deployment.alias?.filter((alias) => alias.endsWith(".vercel.app")).sort((a, b) => a.length - b.length)[0];
      const productionUrl = `https://${(productionAlias ?? deployment.url).replace(/^https?:\/\//, "")}`;
      await updateBot(bot.id, { productionUrl });
      bot.productionUrl = productionUrl;
      await updateStep(bot, "deploy", { status: "complete", detail: productionUrl });
    }
    if (!bot.productionUrl) throw new Error("Production URL is missing");

    if (step(bot, "discord-endpoint").status !== "complete") {
      await updateStep(bot, "discord-endpoint", { status: "running" });
      await requireValidatedToken();
      const endpoint = `${bot.productionUrl}/api/interactions`;
      const response = await fetch("https://discord.com/api/v10/applications/@me", {
        method: "PATCH",
        headers: { authorization: `Bot ${input.botToken}`, "content-type": "application/json" },
        body: JSON.stringify({ interactions_endpoint_url: endpoint }),
      });
      if (!response.ok) throw new Error(`Discord endpoint validation failed (${response.status})`);
      await updateStep(bot, "discord-endpoint", { status: "complete", detail: endpoint });
    }

    if (step(bot, "health").status !== "complete") {
      await updateStep(bot, "health", { status: "running" });
      const health = await fetch(`${bot.productionUrl}/api/admin/health`, {
        headers: { authorization: `Bearer ${decryptSecret(bot.encryptedRuntimeAdminSecret)}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!health.ok) throw new Error(`Runtime health check failed (${health.status})`);
      const body = await health.json() as { database?: boolean; discordTokenValid?: boolean };
      if (!body.database || !body.discordTokenValid) {
        await updateStep(bot, "health", { status: "waiting", detail: "Runtime is deployed but database or Discord validation is not ready yet" });
        await updateBot(bot.id, { status: "waiting" });
        return (await getBotAndConnection(bot.id)).bot;
      }
      await updateStep(bot, "health", { status: "complete" });
    }

    await updateBot(bot.id, { status: "live" });
    return (await getBotAndConnection(bot.id)).bot;
  } catch (error) {
    const running = bot.provisioning.find((candidate) => candidate.status === "running") ?? bot.provisioning.find((candidate) => candidate.status !== "complete");
    await failStep(bot, running?.id ?? "validate-token", error);
    return (await getBotAndConnection(bot.id)).bot;
  }
}

export async function provisionBot(botId: string, input: { botToken?: string } = {}): Promise<BotRecord> {
  const { bots } = await collections();
  const lockUntil = new Date(Date.now() + 30_000);
  const lock = await bots.updateOne(
    {
      id: botId,
      $or: [
        { provisioningLockUntil: { $exists: false } },
        { provisioningLockUntil: { $lt: new Date() } },
      ],
    },
    { $set: { provisioningLockUntil: lockUntil } },
  );
  if (!lock.matchedCount) return (await getBotAndConnection(botId)).bot;
  try {
    return await provisionBotLocked(botId, input);
  } finally {
    await bots.updateOne({ id: botId }, { $unset: { provisioningLockUntil: "" } }).catch(() => undefined);
  }
}

export function createBotRecord(userId: string, connectionId: string): Omit<BotRecord, "createdAt" | "updatedAt"> {
  return {
    id: crypto.randomUUID(),
    userId,
    vercelConnectionId: connectionId,
    name: "New Discord bot",
    encryptedRuntimeAdminSecret: encryptSecret(randomSecret()),
    status: "provisioning",
    provisioning: initialSteps(),
  };
}
