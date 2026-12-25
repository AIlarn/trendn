// Passwords (Argon2id) - blueprint ch. 6.2.
import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

// Argon2id is the library default algorithm. 64 MiB memory, 3 passes:
// tune upward until a login takes ~250-500 ms on your server.
const OPTS = { memoryCost: 65_536, timeCost: 3, parallelism: 1 } as const;

export const newPasswordSchema = z.string().min(14).max(128); // max length stops hash-DoS

export const hashPassword = (pw: string): Promise<string> => hash(pw, OPTS);

export async function verifyPassword(stored: string, pw: string): Promise<boolean> {
  try {
    return await verify(stored, pw);
  } catch {
    return false;
  }
}

// Equalise response time when the account does not exist (prevents user
// enumeration by timing).
let dummy: Promise<string> | undefined;
export async function burnVerifyTime(pw: string): Promise<void> {
  dummy ??= hashPassword("not-a-real-password-for-timing-only");
  await verifyPassword(await dummy, pw);
}
