import { attachDatabasePool } from "@vercel/functions";
import { MongoClient, type Db } from "mongodb";

const globalMongo = globalThis as typeof globalThis & {
  __miniBotMongoClient?: Promise<MongoClient>;
};

export function getMongoClient(uri = process.env.MONGODB_URI): Promise<MongoClient> {
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (!globalMongo.__miniBotMongoClient) {
    const client = new MongoClient(uri, {
      maxPoolSize: 3,
      serverSelectionTimeoutMS: 3000,
    });
    attachDatabasePool(client);
    globalMongo.__miniBotMongoClient = client.connect();
  }
  return globalMongo.__miniBotMongoClient;
}

export async function getDatabase(uri?: string): Promise<Db> {
  const client = await getMongoClient(uri);
  return client.db();
}

export async function closeMongoForTests(): Promise<void> {
  if (!globalMongo.__miniBotMongoClient) return;
  const client = await globalMongo.__miniBotMongoClient;
  await client.close();
  delete globalMongo.__miniBotMongoClient;
}
