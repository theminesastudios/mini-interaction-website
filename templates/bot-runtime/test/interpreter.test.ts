import { describe, expect, it } from "vitest";
import type { CommandDef } from "@mini-bots/command-schema";
import { executeCommandSteps, renderTemplate, type RuntimeDataStore } from "../lib/interpreter.js";

function store(values: Record<string, string> = {}): RuntimeDataStore & { values: Record<string, string> } {
  return {
    values,
    async get(scope, key, ids) {
      return values[`${scope}:${scope === "user" ? ids.userId : ids.guildId}:${key}`];
    },
    async set(scope, key, value, ids) {
      values[`${scope}:${scope === "user" ? ids.userId : ids.guildId}:${key}`] = value;
    },
  };
}

const discord = {
  calls: [] as unknown[],
  async addRole(...args: unknown[]) { this.calls.push(["addRole", ...args]); },
  async removeRole(...args: unknown[]) { this.calls.push(["removeRole", ...args]); },
  async sendMessage(...args: unknown[]) { this.calls.push(["sendMessage", ...args]); },
};

const facts = {
  userId: "u1",
  userName: "Neo",
  guildId: "g1",
  options: { name: "world", amount: 7 },
  env: { USER_WELCOME_TEXT: "welcome home", DISCORD_BOT_TOKEN: "secret" },
};

const base: CommandDef = {
  id: "cmd",
  name: "hello",
  description: "hello",
  options: [],
  steps: [],
};

describe("step interpreter", () => {
  it("renders user, option, data and USER env variables", async () => {
    const data = store({ "user:u1:color": "red" });
    await expect(renderTemplate("{user.name}:{option.name}:{data.user.color}:{env.USER_WELCOME_TEXT}:{env.DISCORD_BOT_TOKEN}", facts, data))
      .resolves.toBe("Neo:world:red:welcome home:");
  });

  it("executes reply, if and setData", async () => {
    const data = store();
    const command: CommandDef = { ...base, steps: [
      { type: "if", left: "{option.amount}", op: "gt", right: "5", then: [{ type: "setData", scope: "user", key: "big", value: "yes" }] },
      { type: "reply", content: "big={data.user.big}", ephemeral: true },
    ] };
    const result = await executeCommandSteps(command, command.steps, facts, { data, discord });
    expect(data.values["user:u1:big"]).toBe("yes");
    expect(result).toMatchObject({ kind: "reply", ephemeral: true });
    expect((result as unknown as { data: { content: string } }).data.content).toBe("big=yes");
  });

  it("executes false branches and role steps", async () => {
    discord.calls = [];
    const command: CommandDef = { ...base, steps: [
      { type: "if", left: "a", op: "eq", right: "b", then: [{ type: "reply", content: "bad" }], else: [{ type: "addRole", roleId: "r1", target: "self" }] },
      { type: "reply", content: "ok" },
    ] };
    const result = await executeCommandSteps(command, command.steps, facts, { data: store(), discord });
    expect(discord.calls).toEqual([["addRole", "g1", "u1", "r1"]]);
    expect(result.kind).toBe("reply");
  });

  it("enforces the step and REST limits", async () => {
    await expect(executeCommandSteps(base, Array.from({ length: 26 }, () => ({ type: "setData", scope: "user", key: "x", value: "y" }) as never), facts, { data: store(), discord })).rejects.toThrow("Step limit");
    await expect(executeCommandSteps(base, Array.from({ length: 6 }, () => ({ type: "sendMessage", channelId: "c", content: "x" }) as never), facts, { data: store(), discord })).rejects.toThrow("REST call limit");
  });
});
