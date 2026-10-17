import { NextRequest } from "next/server";

/**
 * Determines whether authentication cookies should carry the `Secure` attribute.
 * - Defaults to `true` when `NODE_ENV === "production"`, `false` in development/test.
 * - Can be explicitly overridden via `COOKIE_SECURE=true` or `COOKIE_SECURE=false`
 *   (e.g., `COOKIE_SECURE=false` for a plain-HTTP VM demo running a production build).
 */
export function isCookieSecure(): boolean {
  const raw = process.env.COOKIE_SECURE;
  if (raw !== undefined && raw.trim() !== "") {
    return raw.trim().toLowerCase() === "true";
  }
  return process.env.NODE_ENV === "production";
}

/**
 * Safely extracts the client IP address ONLY when a trusted reverse proxy
 * sits in front of Next.js (`TRUSTED_PROXY_HOPS > 0`).
 *
 * - When `TRUSTED_PROXY_HOPS <= 0` (default), ignores client-supplied
 *   `X-Forwarded-For` and `CF-Connecting-IP` headers to prevent IP spoofing.
 * - When `TRUSTED_PROXY_HOPS > 0`, selects the hop `N` positions from the right
 *   of `X-Forwarded-For` (or `CF-Connecting-IP` if `TRUST_CF_CONNECTING_IP=true`).
 */
export function extractTrustedClientIp(request: NextRequest): string | undefined {
  const trustedHops = parseInt(process.env.TRUSTED_PROXY_HOPS || "0", 10);
  if (!Number.isFinite(trustedHops) || trustedHops <= 0) {
    return undefined;
  }

  if (process.env.TRUST_CF_CONNECTING_IP?.trim().toLowerCase() === "true") {
    const cfIp = request.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) {
      return cfIp;
    }
  }

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const hops = xff
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    if (hops.length > 0) {
      const idx = Math.max(0, hops.length - trustedHops);
      return hops[idx];
    }
  }

  return undefined;
}

/**
 * Builds outbound proxy headers for forwarding the verified client IP to Django.
 * Never copies an untrusted client-supplied `X-Forwarded-For` header.
 */
export function buildForwardedHeaders(request: NextRequest): Record<string, string> {
  const clientIp = extractTrustedClientIp(request);
  if (!clientIp) {
    return {};
  }
  return {
    "X-Forwarded-For": clientIp,
  };
}
