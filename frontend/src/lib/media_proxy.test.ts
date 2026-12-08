import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { resolveApiUrl } from "./api";
import { GET as mediaProxyGet } from "../app/api/backend/media/[...path]/route";

describe("resolveApiUrl Media Resolution", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns undefined for falsy inputs", () => {
    expect(resolveApiUrl(undefined)).toBeUndefined();
    expect(resolveApiUrl(null)).toBeUndefined();
    expect(resolveApiUrl("")).toBeUndefined();
  });

  it("preserves blob and data URLs", () => {
    expect(resolveApiUrl("blob:http://localhost:3000/123")).toBe("blob:http://localhost:3000/123");
    expect(resolveApiUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
  });

  it("routes relative storage paths through the /api/backend/media proxy", () => {
    expect(resolveApiUrl("profiles/clients/avatar.png")).toBe("/api/backend/media/profiles/clients/avatar.png");
    expect(resolveApiUrl("/media/profiles/clients/avatar.png")).toBe("/api/backend/media/profiles/clients/avatar.png");
    expect(resolveApiUrl("media/certifications/cert.pdf")).toBe("/api/backend/media/certifications/cert.pdf");
    expect(resolveApiUrl("default_avatar.png")).toBe("/api/backend/media/default_avatar.png");
  });

  it("normalizes localhost backend URLs to the same-origin proxy", () => {
    expect(resolveApiUrl("http://127.0.0.1:8000/media/plans/covers/c.jpg")).toBe(
      "/api/backend/media/plans/covers/c.jpg"
    );
    expect(resolveApiUrl("http://localhost:8000/media/profiles/clients/pic.png")).toBe(
      "/api/backend/media/profiles/clients/pic.png"
    );
  });

  it("preserves external third-party CDN URLs", () => {
    expect(resolveApiUrl("https://images.unsplash.com/photo-123")).toBe(
      "https://images.unsplash.com/photo-123"
    );
  });

  it("does not duplicate /api/backend/media if already present", () => {
    expect(resolveApiUrl("/api/backend/media/profiles/clients/avatar.png")).toBe(
      "/api/backend/media/profiles/clients/avatar.png"
    );
  });

  it("serves assigned-nutritionist client avatar via the Next proxy path with private Cache-Control", async () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(fakeJpeg, {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      }),
    );
    global.fetch = fetchSpy;

    const proxyPath = resolveApiUrl("profiles/clients/assigned_client_avatar.jpg");
    expect(proxyPath).toBe("/api/backend/media/profiles/clients/assigned_client_avatar.jpg");

    const req = new NextRequest(`http://localhost:3000${proxyPath}`, {
      method: "GET",
      headers: {
        cookie: "access_token=nutri_jwt_token; user_role=nutritionist",
      },
    });

    const res = await mediaProxyGet(req, {
      params: Promise.resolve({
        path: ["profiles", "clients", "assigned_client_avatar.jpg"],
      }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [targetUrl, init] = fetchSpy.mock.calls[0];
    expect(targetUrl).toBe(
      "http://127.0.0.1:8000/media/profiles/clients/assigned_client_avatar.jpg",
    );
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer nutri_jwt_token",
    );
  });
});
