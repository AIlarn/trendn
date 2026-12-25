"use server";

// Contact form action - blueprint ch. 6.8.
// Zod at the boundary, honeypot, IP-hash rate limit, optional Turnstile
// (verified server-side, fail closed when configured).
import { headers } from "next/headers";
import { z } from "zod";
import { dbPublic } from "@/lib/db/public";
import { webEnv } from "@/lib/env";
import { hashIp } from "@/lib/security/crypto";
import { allow, clientIp, limiters } from "@/lib/security/ratelimit";
import { verifyTurnstile } from "@/lib/security/turnstile";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  message: z
    .string()
    .trim()
    .min(20)
    .max(2000)
    .refine((m) => (m.match(/https?:\/\//gi) ?? []).length <= 1, "Too many links"), // spam heuristic
  website: z.string().max(0), // honeypot: real users leave it empty
  "cf-turnstile-response": z.string().optional(),
});
export type ContactState = { ok?: boolean; error?: string };

export async function contactAction(_p: ContactState, form: FormData): Promise<ContactState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  // no field-level oracle for bots
  if (!parsed.success) return { error: "Please check the form and try again." };

  const h = await headers();
  const ip = clientIp(h);
  const ipH = hashIp(ip, webEnv().IP_HASH_SECRET);

  if (!(await allow(limiters.contact, ipH, false)))
    return { error: "Too many messages. Try again later." };
  if (!(await verifyTurnstile(parsed.data["cf-turnstile-response"] ?? "", ip)))
    return { error: "Verification failed." };

  const d = parsed.data;
  await dbPublic.contactMessage.create({
    data: {
      name: d.name,
      email: d.email,
      message: d.message,
      ipHash: ipH,
      deleteAfter: new Date(Date.now() + 90 * 86_400_000),
    },
  });
  return { ok: true }; // never echo input; never auto-email the submitted address
}
