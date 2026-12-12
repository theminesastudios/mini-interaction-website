import { describe, expect, it, vi } from "vitest";
import type { CommandDef } from "@mini-bots/command-schema";
import { syncCommandDefinitions } from "../lib/runtime.js";

const command: CommandDef = {
  id: "hello",
  name: "hello",
  description: "Say hello",
  options: [],
  steps: [{ type: "reply", content: "Hello" }],
};

describe("syncCommandDefinitions", () => {
  it("syncs globally and to current guilds for fast propagation", async () => {
    process.env.DISCORD_APPLICATION_ID = "app1";
    process.env.DISCORD_BOT_TOKEN = "test-token";
    const calls: string[] = [];
    const fetchImplementation = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/users/@me/guilds?limit=200")) {
        return Response.json([{ id: "guild1" }]);
      }
      return Response.json([]);
    });

    await syncCommandDefinitions([command], fetchImplementation as typeof fetch);

    expect(calls).toContain("https://discord.com/api/v10/applications/app1/commands");
    expect(calls).toContain("https://discord.com/api/v10/applications/app1/guilds/guild1/commands");
  });
});
