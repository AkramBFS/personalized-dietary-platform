import { InternalAxiosRequestConfig } from "axios";

export type UserRole = "client" | "nutritionist" | "high_admin";

export interface SessionUser {
  id?: number;
  role: UserRole;
  username?: string;
  email?: string;
}

const SESSION_USER_KEY = "svmb_user";
const LEGACY_SESSION_USER_KEY = "dieton_user";

// Helper strictly for extracting cookies on the client side
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  if (match) return match[2];
  return null;
}

// Interceptor utility injected into API definition
export function withAuthHeader(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  const token = getCookie("access_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}

function getSecurityFlags(): string {
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    return "; SameSite=Lax; Secure";
  }
  return "; SameSite=Lax";
}

export function setAccessToken(token: string) {
  if (typeof document !== "undefined") {
    document.cookie = `access_token=${token}; path=/; max-age=3600${getSecurityFlags()}`;
  }
}

export function setRefreshToken(token: string) {
  if (typeof document !== "undefined") {
    document.cookie = `refresh_token=${token}; path=/; max-age=604800${getSecurityFlags()}`; // 7 days
  }
}

export function setUserRoleCookie(role: string) {
  if (typeof document !== "undefined") {
    document.cookie = `user_role=${role}; path=/; max-age=604800${getSecurityFlags()}`;
  }
}

export function hasAccessToken(): boolean {
  return Boolean(getCookie("access_token"));
}

export function setSessionUser(user: SessionUser) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  window.localStorage.removeItem(LEGACY_SESSION_USER_KEY);
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  let raw = window.localStorage.getItem(SESSION_USER_KEY);
  if (!raw) {
    raw = window.localStorage.getItem(LEGACY_SESSION_USER_KEY);
    if (raw) {
      window.localStorage.setItem(SESSION_USER_KEY, raw);
      window.localStorage.removeItem(LEGACY_SESSION_USER_KEY);
    }
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as SessionUser;
    if (parsed?.role === "client" || parsed?.role === "nutritionist" || parsed?.role === "high_admin") {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

export async function clearAuthSession(callServerLogout: boolean = true) {
  if (callServerLogout && typeof document !== "undefined") {
    const refresh = getCookie("refresh_token");
    if (refresh) {
      try {
        const rawUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1/";
        const apiBase = rawUrl.endsWith("/") ? rawUrl : `${rawUrl}/`;
        const access = getCookie("access_token");
        await fetch(`${apiBase}auth/logout/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
            ...(access ? { Authorization: `Bearer ${access}` } : {}),
          },
          body: JSON.stringify({ refresh }),
        });
      } catch (err) {
        console.error("Failed to revoke token on server:", err);
      }
    }

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
    } catch {
      // Ignore BFF fetch error in tests
    }
  }

  if (typeof document !== "undefined") {
    const security = getSecurityFlags();
    document.cookie = `access_token=; path=/; max-age=0${security}`;
    document.cookie = `refresh_token=; path=/; max-age=0${security}`;
    document.cookie = `user_role=; path=/; max-age=0${security}`;
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_USER_KEY);
    window.localStorage.removeItem(LEGACY_SESSION_USER_KEY);
  }
}


function isSafeRelativeCandidate(value: string): boolean {
  if (!value.startsWith("/")) return false;
  if (value.startsWith("//") || value.startsWith("/\\")) return false;
  if (value.includes("\\")) return false;
  if (/[\x00-\x1f\x7f]/.test(value)) return false;

  try {
    const parsed = new URL(value, "http://localhost");
    if (parsed.origin !== "http://localhost") return false;
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return false;
    }
  } catch {
    return false;
  }

  return true;
}

/**
 * Validates a `next` redirect parameter as a strict same-origin relative path.
 * Rejects protocol-relative URLs (//evil.com), external URLs (https://evil.com),
 * schemes (javascript:, data:), backslashes (/\evil.com), and percent-encoded bypasses.
 */
export function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback: string = "/"
): string {
  if (!nextParam || typeof nextParam !== "string") {
    return fallback;
  }

  const trimmed = nextParam.trim();
  if (!trimmed || !isSafeRelativeCandidate(trimmed)) {
    return fallback;
  }

  let current = trimmed;
  for (let i = 0; i < 3; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (!isSafeRelativeCandidate(decoded)) {
        return fallback;
      }
      if (decoded === current) {
        break;
      }
      current = decoded;
    } catch {
      return fallback;
    }
  }

  return trimmed;
}

export function buildLoginRedirectUrl(currentPathWithSearch?: string): string {
  const raw =
    currentPathWithSearch ??
    (typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : "");
  const safe = sanitizeNextPath(raw, "");
  if (!safe || safe === "/" || safe.startsWith("/login")) {
    return "/login";
  }
  return `/login?next=${encodeURIComponent(safe)}`;
}

export function isAuthRequiredError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const errObj = error as {
    status?: number;
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: { code?: string; error_code?: string; message?: string };
    };
  };
  const status = errObj.response?.status ?? errObj.status;
  const code =
    errObj.response?.data?.code ??
    errObj.response?.data?.error_code ??
    errObj.code;
  if (status === 401 || code === "AUTH_REQUIRED" || code === "UNAUTHORIZED") {
    return true;
  }
  const msg = errObj.response?.data?.message ?? errObj.message ?? "";
  if (/no refresh token available/i.test(String(msg))) {
    return true;
  }
  return false;
}
