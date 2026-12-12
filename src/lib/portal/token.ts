import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Acesso ao portal: um token longo, guardado só na env PORTAL_TOKEN da Vercel.
 * O cookie guarda o hash do token (httpOnly), nunca o token em si.
 */
export const PORTAL_COOKIE = "larlink_portal";
export const PORTAL_MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

const digest = (v: string) => createHash("sha256").update(`larlink-portal:${v}`).digest();

export function portalConfigured(): boolean {
  return (process.env.PORTAL_TOKEN ?? "").length >= 32;
}

export function tokenMatches(token: string): boolean {
  if (!portalConfigured()) return false;
  return timingSafeEqual(digest(token.trim()), digest(process.env.PORTAL_TOKEN!));
}

export function cookieValue(): string {
  return digest(process.env.PORTAL_TOKEN!).toString("hex");
}

export async function hasPortalAccess(): Promise<boolean> {
  if (!portalConfigured()) return false;
  const v = (await cookies()).get(PORTAL_COOKIE)?.value ?? "";
  const expected = Buffer.from(cookieValue());
  const got = Buffer.from(v);
  return got.length === expected.length && timingSafeEqual(got, expected);
}
