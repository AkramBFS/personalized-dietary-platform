import { NextRequest, NextResponse } from "next/server";
import { buildForwardedHeaders, isCookieSecure } from "@/lib/proxyHeaders";

export const runtime = "nodejs";

const getDjangoBaseUrl = () => {
  const url =
    process.env.INTERNAL_DJANGO_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:8000/api/v1/";
  return url.endsWith("/") ? url : `${url}/`;
};

export const PUBLIC_BFF_GET_PATTERNS: readonly RegExp[] = [
  /^marketplace\/plans(?:\/\d+)?$/,
  /^marketplace\/nutritionists(?:\/\d+(?:\/availability)?)?$/,
  /^lookup\/(?:countries|goals|specializations|languages|activity-levels|diets|client\/subscriptions\/pricing)$/,
  /^client\/subscriptions\/pricing$/,
  /^nutritionist\/languages$/,
  /^blog(?:\/\d+)?$/,
  /^posts$/,
  /^health\/(?:live|redis)$/,
];

export const PUBLIC_BFF_POST_PATHS: readonly string[] = [
  "auth/register/client",
  "auth/register/nutritionist",
  "auth/login",
  "auth/token/refresh",
  "auth/logout",
];

export function isPublicBffRequest(method: string, subpath: string): boolean {
  const upperMethod = method.toUpperCase();
  const normalized = subpath.replace(/^\/+|\/+$/g, "");
  if (upperMethod === "OPTIONS") {
    return true;
  }
  if (upperMethod === "GET" || upperMethod === "HEAD") {
    return PUBLIC_BFF_GET_PATTERNS.some((pattern) => pattern.test(normalized));
  }
  if (upperMethod === "POST") {
    return PUBLIC_BFF_POST_PATHS.includes(normalized);
  }
  return false;
}

export function validateCsrf(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return true;
  }

  // 1. Check Origin or Referer header against host
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (host && originUrl.host !== host) {
        return false;
      }
    } catch {
      return false;
    }
  } else if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (host && refererUrl.host !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }

  // 2. Custom header requirement to block scriptless form posts
  const requestedWith = request.headers.get("x-requested-with");
  if (requestedWith !== "XMLHttpRequest") {
    return false;
  }

  return true;
}

async function handleProxyRequest(
  request: NextRequest,
  pathSegments: string[]
): Promise<NextResponse> {
  if (!validateCsrf(request)) {
    return NextResponse.json(
      {
        status: "error",
        error_code: "CSRF_FORBIDDEN",
        message: "Cross-site request forgery validation failed.",
      },
      { status: 403 }
    );
  }

  const djangoBase = getDjangoBaseUrl();
  const subpath = pathSegments.join("/");
  // Django DRF urls expect a trailing slash
  const trailingSlash = subpath.endsWith("/") ? "" : "/";
  const targetUrl = new URL(`${djangoBase}${subpath}${trailingSlash}`);

  // Forward query parameters
  request.nextUrl.searchParams.forEach((val, key) => {
    targetUrl.searchParams.append(key, val);
  });

  const accessToken = request.cookies.get("access_token")?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;
  const incomingAuth = request.headers.get("authorization");
  const method = request.method.toUpperCase();
  const isPublicRoute = isPublicBffRequest(method, subpath);

  if (!accessToken && !refreshToken && !incomingAuth && !isPublicRoute) {
    return NextResponse.json(
      {
        status: "error",
        message: "Authentication credentials were not provided.",
      },
      { status: 401 }
    );
  }

  const forwardedHeaders = buildForwardedHeaders(request);
  const headers: Record<string, string> = {
    "X-Requested-With": "XMLHttpRequest",
    ...forwardedHeaders,
  };

  if (incomingAuth) {
    headers["Authorization"] = incomingAuth;
  } else if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers["Content-Type"] = contentType;
  }

  let body: ArrayBuffer | undefined = undefined;
  if (!["GET", "HEAD"].includes(method)) {
    body = await request.arrayBuffer();
  }

  let upstreamResponse = await fetch(targetUrl.toString(), {
    method,
    headers,
    body,
  });

  let newAccessToken: string | null = null;
  let clearedStaleCookies = false;

  // Auto token refresh if upstream returned 401
  if (upstreamResponse.status === 401 && refreshToken) {
    try {
      const refreshUrl = new URL("auth/token/refresh/", djangoBase);
      const refreshRes = await fetch(refreshUrl.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...forwardedHeaders,
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        newAccessToken = refreshData.access;

        headers["Authorization"] = `Bearer ${newAccessToken}`;
        upstreamResponse = await fetch(targetUrl.toString(), {
          method,
          headers,
          body,
        });
      }
    } catch {
      // Refresh error ignored; will fall through
    }
  }

  // If a public GET/HEAD route still returned 401 due to a stale/expired token cookie,
  // retry unauthenticated and clear the stale cookies so anonymous browsing succeeds.
  if (
    upstreamResponse.status === 401 &&
    isPublicRoute &&
    (method === "GET" || method === "HEAD") &&
    headers["Authorization"]
  ) {
    const anonHeaders = { ...headers };
    delete anonHeaders["Authorization"];
    upstreamResponse = await fetch(targetUrl.toString(), {
      method,
      headers: anonHeaders,
    });
    clearedStaleCookies = true;
  }

  const responseBody = await upstreamResponse.arrayBuffer();
  const clientResponse = new NextResponse(responseBody, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
  });

  const respContentType = upstreamResponse.headers.get("content-type");
  if (respContentType) {
    clientResponse.headers.set("content-type", respContentType);
  }

  const secureCookie = isCookieSecure();

  if (newAccessToken) {
    clientResponse.cookies.set("access_token", newAccessToken, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
  } else if (
    clearedStaleCookies ||
    (upstreamResponse.status === 401 && (refreshToken || accessToken))
  ) {
    // Clear cookies if refresh failed or token was stale
    clientResponse.cookies.set("access_token", "", { path: "/", maxAge: 0 });
    clientResponse.cookies.set("refresh_token", "", { path: "/", maxAge: 0 });
    clientResponse.cookies.set("user_role", "", { path: "/", maxAge: 0 });
  }

  return clientResponse;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolved = await params;
  return handleProxyRequest(request, resolved.path || []);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolved = await params;
  return handleProxyRequest(request, resolved.path || []);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolved = await params;
  return handleProxyRequest(request, resolved.path || []);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolved = await params;
  return handleProxyRequest(request, resolved.path || []);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolved = await params;
  return handleProxyRequest(request, resolved.path || []);
}
