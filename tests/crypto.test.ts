import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { decrypt, encrypt, hashIp } from "@/lib/security/crypto";

const key = randomBytes(32).toString("base64");

describe("crypto", () => {
  it("round-trips", () => expect(decrypt(encrypt("secret", key, "a"), key, "a")).toBe("secret"));
  it("rejects wrong AAD (value moved to another context)", () => {
    expect(() => decrypt(encrypt("secret", key, "a"), key, "b")).toThrow();
  });
  it("rejects tampered ciphertext", () => {
    const parts = encrypt("secret", key, "a").split(".");
    parts[3] = Buffer.from("tampered").toString("base64url");
    expect(() => decrypt(parts.join("."), key, "a")).toThrow();
  });
  it("ip hash changes by day and by ip", () => {
    const s = "x".repeat(32);
    expect(hashIp("1.1.1.1", s, new Date("2026-12-01"))).not.toBe(
      hashIp("1.1.1.1", s, new Date("2026-12-02")),
    );
    expect(hashIp("1.1.1.1", s)).not.toBe(hashIp("1.1.1.2", s));
  });
});
