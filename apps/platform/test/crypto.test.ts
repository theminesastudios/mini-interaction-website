import { beforeEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, redactSecrets, safeCompare } from "../lib/crypto";

describe("platform encryption", () => {
  beforeEach(() => {
    process.env.PLATFORM_ENCRYPTION_KEY = "test-encryption-key";
  });

  it("round-trips AES-256-GCM encrypted secrets", () => {
    const encrypted = encryptSecret("runtime-secret");
    expect(encrypted).not.toContain("runtime-secret");
    expect(encrypted.split(".")).toHaveLength(3);
    expect(decryptSecret(encrypted)).toBe("runtime-secret");
  });

  it("fails authentication when the payload is tampered", () => {
    const encrypted = encryptSecret("runtime-secret");
    const parts = encrypted.split(".");
    parts[2] = parts[2].slice(0, -2) + (parts[2].endsWith("a") ? "b" : "a");
    expect(() => decryptSecret(parts.join("."))).toThrow();
  });

  it("compares values constant-time style and redacts secrets", () => {
    expect(safeCompare("a", "a")).toBe(true);
    expect(safeCompare("a", "b")).toBe(false);
    expect(redactSecrets("failed Bearer abc123456789 with mongodb+srv://user:pass@example/db")).not.toContain("abc123456789");
    expect(redactSecrets("Bot not found")).toBe("Bot not found");
    expect(redactSecrets("Discord rejected the bot token (401)")).toBe("Discord rejected the bot token (401)");
    expect(redactSecrets("failed Bot abcdefghij.klmn.opqrstuvwxyz")).toBe("failed Bot [redacted]");
  });
});
