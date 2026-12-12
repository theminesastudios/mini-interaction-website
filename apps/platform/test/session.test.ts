import { describe, expect, it } from "vitest";
import { decodeSession, encodeSession } from "../lib/session";

describe("session decoding", () => {
  it("returns null instead of throwing when SESSION_SECRET is missing", () => {
    delete process.env.SESSION_SECRET;
    expect(decodeSession("malformed.signature")).toBeNull();
  });

  it("round-trips a signed session when configured", () => {
    process.env.SESSION_SECRET = "test-session-secret";
    const user = { userId: "user", discordId: "discord", name: "Neo" };
    expect(decodeSession(encodeSession(user))).toEqual(user);
  });
});
