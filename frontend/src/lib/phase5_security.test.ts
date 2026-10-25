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
      expect(result.error).toMatch(/security verification failed/i);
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

    it("allows anonymous GET to /marketplace, plan detail, and /consultations/nutritionists in proxy.ts while redirecting /client dashboards to /login", async () => {
      const { proxy, config } = await import("../proxy");

      for (const publicPath of [
        "/marketplace",
        "/marketplace/12-mediterranean-reset",
        "/consultations/nutritionists",
        "/consultations/nutritionists/7",
      ]) {
        const req = new NextRequest(`http://localhost:3000${publicPath}`, {
          method: "GET",
        });
        const res = proxy(req);
        expect(res.status).toBe(200);
        expect(res.headers.get("location")).toBeNull();
      }

      expect(config.matcher).not.toContain("/marketplace/:path*");
      expect(config.matcher).not.toContain("/consultations/nutritionists/:path*");

      for (const protectedPath of [
        "/client",
        "/client/profile",
        "/client/subscription",
        "/nutritionist",
        "/admin",
      ]) {
        const req = new NextRequest(`http://localhost:3000${protectedPath}`, {
          method: "GET",
        });
        const res = proxy(req);
        expect(res.status).toBe(307);
        expect(res.headers.get("location")).toBe("http://localhost:3000/login");
      }
    });

    it("allows anonymous GET to public marketplace/lookup BFF API routes without cookies and rejects protected BFF routes with 401", async () => {
      const { GET: bffGet, isPublicBffRequest } = await import(
        "../app/api/backend/[...path]/route"
      );
      const { GET: previewGet } = await import(
        "../app/api/marketplace/plans/[id]/preview/route"
      );

      expect(isPublicBffRequest("GET", "marketplace/plans")).toBe(true);
      expect(isPublicBffRequest("GET", "marketplace/plans/5")).toBe(true);
      expect(isPublicBffRequest("GET", "marketplace/nutritionists")).toBe(true);
      expect(isPublicBffRequest("GET", "marketplace/nutritionists/3")).toBe(true);
      expect(isPublicBffRequest("GET", "marketplace/nutritionists/3/availability")).toBe(true);
      expect(isPublicBffRequest("GET", "lookup/specializations")).toBe(true);
      expect(isPublicBffRequest("GET", "client/profile")).toBe(false);
      expect(isPublicBffRequest("GET", "posts")).toBe(false);
      expect(isPublicBffRequest("GET", "health/redis")).toBe(false);
      expect(isPublicBffRequest("GET", "health/live")).toBe(false);

      global.fetch = vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("marketplace/plans/5/")) {
          return new Response(
            JSON.stringify({
              status: "success",
              data: {
                id: 5,
                title: "Public Plan",
                content_json: [{ day_index: 1 }, { day_index: 2 }],
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({ status: "success", data: { results: [] } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      });

      const plansReq = new NextRequest(
        "http://localhost:3000/api/backend/marketplace/plans",
        { method: "GET" },
      );
      const plansRes = await bffGet(plansReq, {
        params: Promise.resolve({ path: ["marketplace", "plans"] }),
      });
      expect(plansRes.status).toBe(200);

      const nutritionistsReq = new NextRequest(
        "http://localhost:3000/api/backend/marketplace/nutritionists",
        { method: "GET" },
      );
      const nutritionistsRes = await bffGet(nutritionistsReq, {
        params: Promise.resolve({ path: ["marketplace", "nutritionists"] }),
      });
      expect(nutritionistsRes.status).toBe(200);

      const previewReq = new NextRequest(
        "http://localhost:3000/api/marketplace/plans/5/preview",
        { method: "GET" },
      );
      const previewRes = await previewGet(previewReq, {
        params: Promise.resolve({ id: "5" }),
      });
      expect(previewRes.status).toBe(200);
      const previewBody = await previewRes.json();
      expect(previewBody.content_json).toHaveLength(1);

      // Protected BFF route without cookies is rejected with 401 at the BFF edge
      for (const blockedPath of [
        ["client", "profile"],
        ["posts"],
        ["health", "redis"],
      ]) {
        const blockedReq = new NextRequest(
          `http://localhost:3000/api/backend/${blockedPath.join("/")}`,
          { method: "GET" },
        );
        const blockedRes = await bffGet(blockedReq, {
          params: Promise.resolve({ path: blockedPath }),
        });
        expect(blockedRes.status).toBe(401);
      }
    });

    it("resolves role-aware dashboard back-arrow target on client profile page", async () => {
      const { getRoleDashboardPath } = await import(
        "../app/(main)/(dashboards)/client/profile/page"
      );
      expect(getRoleDashboardPath("client")).toBe("/client");
      expect(getRoleDashboardPath("nutritionist")).toBe("/nutritionist");
      expect(getRoleDashboardPath("high_admin")).toBe("/admin");
      expect(getRoleDashboardPath(undefined)).toBe("/client");
    });

    it("surfaces a clear payments unavailable message when createCheckoutSession receives 503 PAYMENTS_UNAVAILABLE", async () => {
      const apiModule = await import("./api");
      const {
        createCheckoutSession,
        extractCheckoutErrorMessage,
        PAYMENTS_UNAVAILABLE_MESSAGE,
      } = apiModule;

      const axios503Error = Object.assign(
        new Error("Request failed with status code 503"),
        {
          isAxiosError: true,
          response: {
            status: 503,
            data: {
              status: "error",
              code: "PAYMENTS_UNAVAILABLE",
              message: "Payment processing is currently unavailable.",
            },
          },
        },
      );

      expect(extractCheckoutErrorMessage(axios503Error)).toBe(
        PAYMENTS_UNAVAILABLE_MESSAGE,
      );

      vi.spyOn(apiModule.default, "post").mockRejectedValueOnce(axios503Error);

      await expect(
        createCheckoutSession({ item_type: "SUBSCRIPTION", item_id: 1 }),
      ).rejects.toThrow(PAYMENTS_UNAVAILABLE_MESSAGE);
    });
  });
});


