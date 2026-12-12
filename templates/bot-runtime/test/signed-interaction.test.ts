import { generateKeyPairSync, sign as ed25519Sign } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { CommandDef } from "@mini-bots/command-schema";
import { handleInteractions } from "../lib/runtime.js";

function keys() {
  const pair = generateKeyPairSync("ed25519");
  const publicDer = pair.publicKey.export({ type: "spki", format: "der" });
  return { ...pair, publicHex: Buffer.from(publicDer).subarray(-32).toString("hex") };
}

async function signedRequest(body: unknown, keyPair: ReturnType<typeof keys>) {
  const text = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = ed25519Sign(null, Buffer.from(timestamp + text), keyPair.privateKey).toString("hex");
  return new Request("https://runtime.test/api/interactions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-signature-ed25519": signature,
      "x-signature-timestamp": timestamp,
    },
    body: text,
  });
}

const command: CommandDef = {
  id: "hello",
  name: "hello",
  description: "Say hello",
  options: [{ name: "subject", description: "Subject", type: "string", required: false }],
  steps: [{ type: "reply", content: "Hello {user.name} {option.subject}", ephemeral: true }],
  components: [{ customId: "button1", steps: [{ type: "addRole", roleId: "role1", target: "self" }, { type: "reply", content: "Role added" }] }],
};

const dataStore = {
  async get() { return undefined; },
  async set() {},
};

const addedRoles: string[] = [];

const discordService = {
  async addRole(_guildId: string, userId: string, roleId: string) { addedRoles.push(`${userId}:${roleId}`); },
  async removeRole() {},
  async sendMessage() {},
};

describe("signed interaction path", () => {
  const keyPair = keys();

  beforeEach(() => {
    process.env.DISCORD_PUBLIC_KEY = keyPair.publicHex;
    process.env.DISCORD_APPLICATION_ID = "app1";
    process.env.DISCORD_BOT_TOKEN = "test-token";
  });

  it("answers a signed Discord PING without requiring MongoDB", async () => {
    const response = await handleInteractions(await signedRequest({ type: 1 }, keyPair), {
      loadCommands: async () => { throw new Error("must not load commands"); },
      dataStore,
      discordService,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ type: 1 });
  });

  it("verifies and executes a signed slash command", async () => {
    const interaction = {
      type: 2,
      id: "interaction1",
      token: "token1",
      guild_id: "guild1",
      user: { id: "user1", username: "Neo" },
      data: { type: 1, name: "hello", options: [{ name: "subject", type: 3, value: "builder" }] },
    };
    const response = await handleInteractions(await signedRequest(interaction, keyPair), {
      loadCommands: async () => [command],
      dataStore,
      discordService,
    });
    expect(response.status).toBe(200);
    const body = await response.json() as { type: number; data: { content: string; flags?: number } };
    expect(body.type).toBe(4);
    expect(body.data.content).toBe("Hello Neo builder");
    expect(body.data.flags).toBe(64);
  });

  it("executes a signed button component", async () => {
    addedRoles.length = 0;
    const interaction = {
      type: 3,
      id: "interaction2",
      token: "token2",
      guild_id: "guild1",
      member: { user: { id: "user1", username: "Neo" } },
      data: { custom_id: "c:hello:button1" },
    };
    const response = await handleInteractions(await signedRequest(interaction, keyPair), {
      loadCommands: async () => [command],
      dataStore,
      discordService,
    });
    expect(response.status).toBe(200);
    const body = await response.json() as { type: number; data: { content: string } };
    expect(body.type).toBe(4);
    expect(body.data.content).toBe("Role added");
    expect(addedRoles).toEqual(["user1:role1"]);
  });

  it("rejects an invalid signature", async () => {
    const request = await signedRequest({ type: 1 }, keyPair);
    request.headers.set("x-signature-ed25519", "00");
    const response = await handleInteractions(request, { dataStore, discordService });
    expect(response.status).toBe(401);
  });
});
