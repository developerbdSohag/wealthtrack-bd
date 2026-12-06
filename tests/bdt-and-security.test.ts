import { describe, expect, it, beforeAll } from "vitest";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import {
  decryptSensitiveValue,
  encryptSensitiveValue,
  hashToken,
} from "@/lib/security/encryption";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { escapeRegex, stripMongoOperators } from "@/lib/security/sanitize";

describe("BDT Formatters & Security Utilities", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key-32-characters-min";
  });

  it("formats BDT amounts using Lakh and Crore grouping", () => {
    expect(formatBDT(1_00_00_000)).toBe("৳1,00,00,000");
    expect(formatBDT(-5_50_000)).toBe("-৳5,50,000");
    expect(formatCompactBDT(1_00_00_000)).toBe("৳1.00 Cr");
    expect(formatCompactBDT(5_00_000)).toBe("৳5.00 L");
  });

  it("strips MongoDB operator keys and dotted paths recursively", () => {
    const dirty = {
      name: "Sohag",
      $where: "1===1",
      nested: {
        $gt: 0,
        "user.role": "admin",
        safeField: "ok",
      },
    };
    expect(stripMongoOperators(dirty)).toEqual({
      name: "Sohag",
      nested: { safeField: "ok" },
    });
    expect(escapeRegex("a+b(c)?")).toBe("a\\+b\\(c\\)\\?");
  });

  it("encrypts and decrypts sensitive values with AES-256-GCM", () => {
    const tin = "123456789012";
    const encrypted = encryptSensitiveValue(tin);
    expect(encrypted).not.toContain(tin);
    expect(decryptSensitiveValue(encrypted)).toBe(tin);
    expect(hashToken("sample")).toHaveLength(64);
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, { limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit(key, { limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    const third = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});
