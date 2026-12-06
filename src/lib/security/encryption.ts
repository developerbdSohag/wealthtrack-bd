import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getAesKey(): Buffer {
  const { ENCRYPTION_KEY } = getServerEnv();
  if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length < 16) {
    throw new Error(
      "ENCRYPTION_KEY is not configured (minimum 16 characters required for AES-256-GCM encryption)."
    );
  }
  return crypto.createHash("sha256").update(ENCRYPTION_KEY).digest();
}

export function isEncryptionConfigured(): boolean {
  const { ENCRYPTION_KEY } = getServerEnv();
  return Boolean(ENCRYPTION_KEY && ENCRYPTION_KEY.length >= 16);
}

/**
 * Encrypts sensitive personal strings (e.g., e-TIN) using AES-256-GCM.
 */
export function encryptSensitiveValue(plaintext: string): string {
  const key = getAesKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

/**
 * Decrypts values produced by encryptSensitiveValue.
 */
export function decryptSensitiveValue(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getAesKey();
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString("utf8");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
