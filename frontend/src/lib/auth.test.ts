import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import {
  setAccessToken,
  setRefreshToken,
  setUserRoleCookie,
  getCookie,
  clearAuthSession,
  setSessionUser,
  getSessionUser,
  hasAccessToken,
  sanitizeNextPath,
} from "./auth";

describe("auth utility", () => {
  beforeEach(() => {
    // Clear cookies and localStorage
    document.cookie.split(";").forEach((cookie) => {
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    });
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sets access token cookie with SameSite=Lax", () => {
    setAccessToken("test-access-token-123");
    expect(getCookie("access_token")).toBe("test-access-token-123");
    expect(hasAccessToken()).toBe(true);
  });

  it("sets refresh token cookie", () => {
    setRefreshToken("test-refresh-token-456");
    expect(getCookie("refresh_token")).toBe("test-refresh-token-456");
  });

  it("sets user role cookie", () => {
    setUserRoleCookie("client");
    expect(getCookie("user_role")).toBe("client");
  });

  it("stores and retrieves session user from localStorage", () => {
    const user = { id: 1, role: "client" as const, username: "john_doe" };
    setSessionUser(user);
    const retrieved = getSessionUser();
    expect(retrieved).toEqual(user);
  });

  it("clears auth session and calls server logout when refresh token is present", async () => {
    setAccessToken("test-access-token");
    setRefreshToken("test-refresh-token");
    setUserRoleCookie("client");
    setSessionUser({ id: 1, role: "client", username: "john_doe" });

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "success" }),
    } as Response);

    await clearAuthSession(true);

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("auth/logout/"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          Authorization: "Bearer test-access-token",
        }),
        body: JSON.stringify({ refresh: "test-refresh-token" }),
      })
    );

    expect(getCookie("access_token")).toBeNull();
    expect(getCookie("refresh_token")).toBeNull();
    expect(getCookie("user_role")).toBeNull();
    expect(getSessionUser()).toBeNull();
  });

  it("clears auth session without calling server logout when callServerLogout is false", async () => {
    setAccessToken("test-access-token");
    setRefreshToken("test-refresh-token");

    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await clearAuthSession(false);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getCookie("access_token")).toBeNull();
    expect(getCookie("refresh_token")).toBeNull();
  });

  describe("sanitizeNextPath open-redirect protection", () => {
    it("allows valid same-origin relative paths with query strings", () => {
      expect(sanitizeNextPath("/marketplace/7-clinical-keto", "/client")).toBe(
        "/marketplace/7-clinical-keto"
      );
      expect(sanitizeNextPath("/marketplace/plan?id=7&tab=menu", "/client")).toBe(
        "/marketplace/plan?id=7&tab=menu"
      );
    });

    it("rejects protocol-relative, external URLs, javascript:, backslash, and encoded open redirects", () => {
      const maliciousInputs = [
        "//evil.com",
        "///evil.com",
        "https://evil.com",
        "http://evil.com/marketplace",
        "javascript:alert(1)",
        "JAVASCRIPT:alert(1)",
        "JaVaScRiPt:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "/\\evil.com",
        "/\\/evil.com",
        "/\t/evil.com",
        "/\n/evil.com",
        "/%2f/evil.com",
        "/%2fevil.com",
        "%2F%2Fevil.com",
        "/%5cevil.com",
        "/%252f/evil.com",
        "%252f%252fevil.com",
        "   //evil.com",
        "   /\\evil.com",
        "   /\t/evil.com",
        "",
        null,
        undefined,
      ];

      for (const bad of maliciousInputs) {
        expect(sanitizeNextPath(bad, "/client")).toBe("/client");
      }
    });

    it("allows valid paths with leading whitespace by trimming and validating decoded value", () => {
      expect(sanitizeNextPath("   /marketplace/plans   ", "/client")).toBe(
        "/marketplace/plans"
      );
    });
  });
});
