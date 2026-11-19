import { createHash } from "node:crypto";

const EMAIL_MAX_LEN = 254;
const LOCAL_MAX_LEN = 64;
const SOURCE_MAX_LEN = 40;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

const SOURCE_PATTERN = /^[a-z0-9:_-]*$/;

/** Best-effort per serverless instance; not shared across Vercel isolates. */
const rateLimitByIpHash = new Map<string, { count: number; windowStart: number }>();

const RFC5322_LITE =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (!email || email.length > EMAIL_MAX_LEN) {
    return null;
  }
  if (/[\s\u0000-\u001f\u007f]/.test(email)) {
    return null;
  }
  if (email.includes("..")) {
    return null;
  }

  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) {
    return null;
  }

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (local.length > LOCAL_MAX_LEN || !domain.includes(".")) {
    return null;
  }
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return null;
  }

  if (!RFC5322_LITE.test(email)) {
    return null;
  }

  return email;
}

export function hashIp(ip: string): string {
  const salt = process.env.NEWSLETTER_HASH_SALT ?? "fizzranked";
  return createHash("sha256").update(`${ip}${salt}`).digest("hex");
}

export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || null;
}

export function sanitizeSource(raw?: string): string {
  if (!raw) {
    return "web-home";
  }
  const cleaned = raw.trim().toLowerCase().slice(0, SOURCE_MAX_LEN);
  if (!cleaned || !SOURCE_PATTERN.test(cleaned)) {
    return "web-home";
  }
  return cleaned;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getRequestHost(headers: Headers): string | null {
  const forwardedHost = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    return forwardedHost.toLowerCase();
  }
  const host = headers.get("host")?.trim();
  return host ? host.toLowerCase() : null;
}

export function isOriginAllowed(origin: string, requestHost: string | null): boolean {
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const originHost = originUrl.host.toLowerCase();

  if (requestHost && originHost === requestHost) {
    return true;
  }

  if (originHost === "fizzranked.com" || originHost === "www.fizzranked.com") {
    return true;
  }

  if (originHost === "localhost" || originHost.startsWith("localhost:")) {
    return true;
  }

  if (originHost.endsWith(".vercel.app")) {
    return true;
  }

  return false;
}

/** Returns true if the request may proceed; false if rate limited. */
export function checkSubscribeRateLimit(ipHash: string): boolean {
  const now = Date.now();
  const entry = rateLimitByIpHash.get(ipHash);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitByIpHash.set(ipHash, { count: 1, windowStart: now });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }

  entry.count += 1;
  return true;
}

export function truncateHeader(value: string | null, max: number): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}