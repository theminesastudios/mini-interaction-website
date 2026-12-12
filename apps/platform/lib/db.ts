import { attachDatabasePool } from "@vercel/functions";
import { MongoClient, type Db } from "mongodb";

export type PlatformUser = {
  id: string;
  discordId: string;
  name: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type VercelConnection = {
  id: string;
  userId: string;
  teamId?: string;
  installationId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ProvisionStepState = {
  id: string;
  label: string;
  status: "pending" | "running" | "waiting" | "complete" | "error";
  detail?: string;
  updatedAt: Date;
};

export type BotRecord = {
  id: string;
  userId: string;
  vercelConnectionId: string;
  vercelProjectId?: string;
  productionUrl?: string;
  applicationId?: string;
  publicKey?: string;
  name: string;
  avatar?: string;
  encryptedRuntimeAdminSecret: string;
  status: "provisioning" | "waiting" | "live" | "error";
  provisioning: ProvisionStepState[];
  lastDeploymentId?: string;
  lastDeploymentAt?: Date;
  marketplaceUrl?: string;
  provisioningLockUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
};

const globalMongo = globalThis as typeof globalThis & {
  __platformMongoClient?: Promise<MongoClient>;
};

export function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (!globalMongo.__platformMongoClient) {
    const client = new MongoClient(uri, { maxPoolSize: 5 });
    attachDatabasePool(client);
    globalMongo.__platformMongoClient = client.connect();
  }
  return globalMongo.__platformMongoClient;
}

export async function platformDb(): Promise<Db> {
  return (await getMongoClient()).db(process.env.PLATFORM_DATABASE ?? "mini_bot_platform");
}

export async function collections() {
  const db = await platformDb();
  return {
    users: db.collection<PlatformUser>("users"),
    vercelConnections: db.collection<VercelConnection>("vercelConnections"),
    bots: db.collection<BotRecord>("bots"),
  };
}
