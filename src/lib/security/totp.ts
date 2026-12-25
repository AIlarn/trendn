// TOTP second factor - blueprint ch. 6.2.
import * as OTPAuth from "otpauth";

const mk = (secretB32: string, label = "admin") =>
  new OTPAuth.TOTP({
    issuer: "trendn.in",
    label,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretB32),
  });

export const newTotpSecret = (): string => new OTPAuth.Secret({ size: 20 }).base32;
export const totpUri = (secretB32: string, account: string): string => mk(secretB32, account).toString();

/** Returns the matched 30-second step number, or null. The caller MUST reject
 * a step that is <= the last accepted step stored on the user (stops replay
 * of a just-used code). */
export function verifyTotp(secretB32: string, token: string, nowMs = Date.now()): number | null {
  if (!/^\d{6}$/.test(token)) return null;
  // +/- 1 step for clock drift
  const delta = mk(secretB32).validate({ token, timestamp: nowMs, window: 1 });
  return delta === null ? null : Math.floor(nowMs / 30_000) + delta;
}

/** Current valid code - used ONLY by the sandbox demo login helper so a
 * reviewer without an authenticator app can still exercise the 2FA path. */
export function currentTotp(secretB32: string, nowMs = Date.now()): string {
  return mk(secretB32).generate({ timestamp: nowMs });
}
