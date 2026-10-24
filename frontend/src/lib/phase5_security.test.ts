import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { verifyTurnstileToken } from "./turnstile";
import nextConfig from "../../next.config";
import { validateCsrf } from "../app/api/backend/[...path]/route";


describe("Phase 5: Transport, Session & Bot Hardening", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.ALLOWED_TURNSTILE_HOSTNAMES;
  });

  describe("Phase 5C: Turnstile Server-Side Validation", () => {
    it("bypasses gracefully when TURNSTILE_SECRET_KEY is omitted in local dev", async () => {
      const result = await verifyTurnstileToken(null);
      expect(result.success).toBe(true);
    });

    it("rejects when TURNSTILE_SECRET_KEY is set but token is missing", async () => {
      process.env.TURNSTILE_SECRET_KEY = "test_secret_key";
      const result = await verifyTurnstileToken(null);
      expect(result.success).toBe(false);
      expect(result.error).toContain("missing");
    });

    it("verifies valid token and matches allowed hostnames", async () => {
      process.env.TURNSTILE_SECRET_KEY = "test_secret_key";
      process.env.ALLOWED_TURNSTILE_HOSTNAMES = "localhost,dieton.com";

      global.fetch = vi.fn().mockResolvedValue({
        json: async () => ({
          success: true,
          hostname: "localhost",
        }),
      } as unknown as Response);

      const result = await verifyTurnstileToken("valid_token", "127.0.0.1");
      expect(result.success).toBe(true);
    });

    it("rejects token with unauthorized hostname", async () => {
      process.env.TURNSTILE_SECRET_KEY = "test_secret_key";
      process.env.ALLOWED_TURNSTILE_HOSTNAMES = "dieton.com";

      global.fetch = vi.fn().mockResolvedValue({
        json: async () => ({
          success: true,
          hostname: "evil-phishing.com",
        }),
      } as unknown as Response);

      const result = await verifyTurnstileToken("valid_token", "127.0.0.1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("evil-phishing.com");
    });
  });

  describe("Phase 5D: Next.js Security Headers & CSP Configuration", () => {
    it("configures all critical security headers including HSTS, nosniff, DENY, and CSP", async () => {
      expect(typeof nextConfig.headers).toBe("function");

      const headerGroups = await nextConfig.headers!();
      expect(headerGroups.length).toBeGreaterThan(0);

      const globalHeaders = headerGroups[0].headers;
      const headerMap = new Map(globalHeaders.map((h: { key: string; value: string }) => [h.key, h.value]));

      const hsts = headerMap.get("Strict-Transport-Security");
      expect(hsts).toBe("max-age=300");
      expect(hsts).not.toContain("preload");
      expect(hsts).not.toContain("includeSubDomains");
      expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
      expect(headerMap.get("X-Frame-Options")).toBe("DENY");
      expect(headerMap.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(headerMap.get("Permissions-Policy")).toContain("camera=()");

      const csp = headerMap.get("Content-Security-Policy");
      expect(csp).toBeDefined();
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("challenges.cloudflare.com");
      expect(csp).toContain("js.stripe.com");
      expect(csp).toContain("frame-ancestors 'none'");
    });
  });

  describe("Phase 5B: BFF Anti-CSRF Validation", () => {
    it("permits safe HTTP methods unconditionally", () => {
      const getReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", { method: "GET" });
      expect(validateCsrf(getReq)).toBe(true);

      const headReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", { method: "HEAD" });
      expect(validateCsrf(headReq)).toBe(true);

      const optReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", { method: "OPTIONS" });
      expect(validateCsrf(optReq)).toBe(true);
    });

    it("rejects mutating requests from an untrusted cross-origin domain", () => {
      const postReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "https://evil-attacker.com",
          "x-requested-with": "XMLHttpRequest",
        },
      });
      expect(validateCsrf(postReq)).toBe(false);
    });

    it("rejects mutating requests with an untrusted referer header", () => {
      const putReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "PUT",
        headers: {
          host: "localhost:3000",
          referer: "https://phishing-site.org/malicious-form",
          "x-requested-with": "XMLHttpRequest",
        },
      });
      expect(validateCsrf(putReq)).toBe(false);
    });

    it("rejects mutating requests missing the X-Requested-With header even if same-origin", () => {
      const postReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
        },
      });
      expect(validateCsrf(postReq)).toBe(false);
    });

    it("permits mutating requests when origin matches host and X-Requested-With is present", () => {
      const postReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-requested-with": "XMLHttpRequest",
        },
      });
      expect(validateCsrf(postReq)).toBe(true);
    });
  });

  describe("Release 3: Trusted Proxy Client IP Forwarding & Cookie Security Flags", () => {
    beforeEach(() => {
      delete process.env.TRUSTED_PROXY_HOPS;
      delete process.env.TRUST_CF_CONNECTING_IP;
      delete process.env.COOKIE_SECURE;
    });

    it("strips spoofed X-Forwarded-For and CF-Connecting-IP when TRUSTED_PROXY_HOPS is 0", async () => {
      const { extractTrustedClientIp, buildForwardedHeaders } = await import("./proxyHeaders");
      const req = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "x-forwarded-for": "1.2.3.4, 5.6.7.8",
          "cf-connecting-ip": "9.9.9.9",
        },
      });
      expect(extractTrustedClientIp(req)).toBeUndefined();
      expect(buildForwardedHeaders(req)).toEqual({});
    });

    it("extracts the Nth hop from the right when TRUSTED_PROXY_HOPS > 0", async () => {
      const { extractTrustedClientIp, buildForwardedHeaders } = await import("./proxyHeaders");
      process.env.TRUSTED_PROXY_HOPS = "1";
      const req = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "GET",
        headers: {
          "x-forwarded-for": "198.51.100.1, 203.0.113.50",
        },
      });
      expect(extractTrustedClientIp(req)).toBe("203.0.113.50");
      expect(buildForwardedHeaders(req)).toEqual({
        "X-Forwarded-For": "203.0.113.50",
      });
    });

    it("rejects X-Forwarded-For shorter than TRUSTED_PROXY_HOPS or absent without trusting client value", async () => {
      const { extractTrustedClientIp, buildForwardedHeaders } = await import("./proxyHeaders");
      process.env.TRUSTED_PROXY_HOPS = "2";
      const shortReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "GET",
        headers: {
          "x-forwarded-for": "198.51.100.1",
        },
      });
      expect(extractTrustedClientIp(shortReq)).toBeUndefined();
      expect(buildForwardedHeaders(shortReq)).toEqual({});

      const absentReq = new NextRequest("http://localhost:3000/api/backend/client/profile/", {
        method: "GET",
      });
      expect(extractTrustedClientIp(absentReq)).toBeUndefined();
      expect(buildForwardedHeaders(absentReq)).toEqual({});
    });

    it("honors COOKIE_SECURE override for plain-HTTP VM vs HTTPS deployments", async () => {
      const { isCookieSecure } = await import("./proxyHeaders");
      process.env.COOKIE_SECURE = "false";
      expect(isCookieSecure()).toBe(false);

      process.env.COOKIE_SECURE = "true";
      expect(isCookieSecure()).toBe(true);
    });

    it("forwards HTTP 429 lockout message from Django through /api/auth/login", async () => {
      const { POST } = await import("../app/api/auth/login/route");
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({
          status: "error",
          error_code: "TOO_MANY_REQUESTS",
          message: "Too many failed login attempts. Account temporarily locked. Please try again in 30 minutes.",
        }),
      } as unknown as Response);

      const req = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "locked@example.com", password: "ValidPassword123!" }),
      });

      const res = await POST(req);
      const body = await res.json();
      expect(res.status).toBe(429);
      expect(body.error_code).toBe("TOO_MANY_REQUESTS");
      expect(body.message).toContain("Account temporarily locked");
    });
  });
});


