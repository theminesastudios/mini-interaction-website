import { describe, expect, it } from "vitest";
import { commandDefSchema, commandToDiscordPayload, parseCommandDef, type CommandDef } from "../src/index.js";

const valid: CommandDef = {
  id: "hello",
  name: "hello",
  description: "Say hello",
  options: [{
    name: "name",
    description: "Who to greet",
    type: "string",
    required: false,
    choices: [{ name: "World", value: "world" }],
  }],
  steps: [
    { type: "if", left: "{option.name}", op: "eq", right: "world", then: [{ type: "setData", scope: "user", key: "greeted", value: "yes" }] },
    { type: "reply", content: "Hello {user.name}", ephemeral: true, buttons: [{ customId: "wave", label: "Wave" }] },
  ],
  components: [{ customId: "wave", steps: [{ type: "addRole", roleId: "123", target: "self" }] }],
};

describe("command schema", () => {
  it("accepts a valid command", () => {
    expect(parseCommandDef(valid)).toEqual(valid);
  });

  it("rejects invalid Discord command names", () => {
    expect(commandDefSchema.safeParse({ ...valid, name: "Hello!" }).success).toBe(false);
    expect(commandDefSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
  });

  it("requires at least one step and limits recursion shape", () => {
    expect(commandDefSchema.safeParse({ ...valid, steps: [] }).success).toBe(false);
    expect(commandDefSchema.safeParse({
      ...valid,
      steps: [{ type: "if", left: "a", op: "eq", right: "b", then: [{ type: "unknown" }] }],
    }).success).toBe(false);
  });

  it("maps options to Discord application command payloads", () => {
    const payload = commandToDiscordPayload(valid);
    expect(payload.type).toBe(1);
    expect(payload.options[0]).toMatchObject({ type: 3, required: false });
  });
});
