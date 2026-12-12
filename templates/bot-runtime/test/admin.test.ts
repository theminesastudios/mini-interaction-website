import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CommandDef } from "@mini-bots/command-schema";

const mocks = vi.hoisted(() => ({
  upsertCommandDefinition: vi.fn(async () => {}),
  loadCommandDefinitions: vi.fn(async () => [] as CommandDef[]),
  syncCommandDefinitions: vi.fn(async () => ({})),
}));

vi.mock("../lib/runtime.js", () => ({
  deleteCommandDefinition: vi.fn(async () => true),
  invalidateCommandCacheGlobally: vi.fn(async () => {}),
  loadCommandDefinitions: mocks.loadCommandDefinitions,
  syncCommandDefinitions: mocks.syncCommandDefinitions,
  upsertCommandDefinition: mocks.upsertCommandDefinition,
}));

vi.mock("../lib/db.js", () => ({
  getDatabase: vi.fn(async () => ({ command: vi.fn(async () => ({ ok: 1 })) })),
}));

import { handleCommandsIndex } from "../lib/admin.js";

const command: CommandDef = {
  id: "hello",
  name: "hello",
  description: "Say hello",
  options: [],
  steps: [{ type: "reply", content: "Hello" }],
};

describe("admin command API", () => {
  beforeEach(() => {
    process.env.RUNTIME_ADMIN_SECRET = "secret";
    mocks.upsertCommandDefinition.mockClear();
    mocks.loadCommandDefinitions.mockResolvedValue([command]);
  });

  it("accepts a valid command and syncs it", async () => {
    const response = await handleCommandsIndex(new Request("https://runtime.test/api/admin/commands", {
      method: "POST",
      headers: { authorization: "Bearer secret", "content-type": "application/json" },
      body: JSON.stringify(command),
    }));

    expect(response.status).toBe(200);
    expect(mocks.upsertCommandDefinition).toHaveBeenCalledWith(command);
    expect(mocks.syncCommandDefinitions).toHaveBeenCalledWith([command]);
  });
});
