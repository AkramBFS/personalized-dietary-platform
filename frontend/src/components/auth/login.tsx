"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Eye, EyeOff, Home, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "../layout/logo";
import { loginSchema } from "@/lib/constants";
import {
  hasAccessToken,
  sanitizeNextPath,
  setSessionUser,
} from "@/lib/auth";
import { getProfileIdentity } from "@/lib/profile";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BRAND_NAME } from "@/lib/brand";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

function getRoleDashboard(role: string): string | null {
  if (role === "client") return "/client";
  if (role === "nutritionist") return "/nutritionist";
  if (role === "high_admin") return "/admin";
  return null;
}

export default function LoginPage() {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>(
    {},
  );
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  const rawNextParam =
    searchParams?.get("next") ??
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("next")
      : null);
  const safeNextForRegister = sanitizeNextPath(rawNextParam, "");
  const registerHref =
    safeNextForRegister && safeNextForRegister !== "/"
      ? `/register?next=${encodeURIComponent(safeNextForRegister)}`
      : "/register";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect users who already have an active session
  useEffect(() => {
    if (!hasAccessToken()) return;
    let active = true;
    void (async () => {
      const identity = await getProfileIdentity();
      if (!active || !identity) return;
      const roleDashboard = getRoleDashboard(identity.role);
      if (roleDashboard) {
        router.replace(sanitizeNextPath(rawNextParam, roleDashboard));
      }
    })();
    return () => {
      active = false;
    };
  }, [rawNextParam, router]);

  // Conditionally mount Cloudflare Turnstile when configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !mounted) return;
    const container = turnstileContainerRef.current;
    if (!container) return;

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileContainerRef.current) {
        return;
      }
      if (turnstileWidgetIdRef.current) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
      const widgetTheme = resolvedTheme === "light" ? "light" : "dark";
      turnstileWidgetIdRef.current = window.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          theme: widgetTheme,
          callback: (token) => setTurnstileToken(token),
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
        },
      );
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const scriptId = "cf-turnstile-script";
      let script = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = scriptId;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", renderWidget);
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.remove(turnstileWidgetIdRef.current);
          turnstileWidgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [mounted, resolvedTheme]);

  const validateSingleField = (field: "email" | "password", nextVal: string) => {
    const candidate = {
      email: field === "email" ? nextVal : email,
      password: field === "password" ? nextVal : password,
    };
    const parsed = loginSchema.safeParse(candidate);
    if (parsed.success) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    } else {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors((prev) => ({ ...prev, [field]: fieldErrors[field]?.[0] }));
    }
  };

  // Preserve Playwright invariant: button disabled while required fields are empty
  const isSubmitDisabled =
    !email.trim() ||
    !password ||
    isLoading ||
    (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    const result = loginSchema.safeParse({ email: email.trim(), password });

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const requestBody: {
        email: string;
        password: string;
        turnstile_token?: string;
      } = {
        email: result.data.email,
        password: result.data.password,
      };
      if (turnstileToken) {
        requestBody.turnstile_token = turnstileToken;
      }

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify(requestBody),
      });

      const resData = await response.json();
      if (!response.ok || resData.status === "error") {
        const errorObj = new Error(resData.message || "Invalid credentials");
        Object.assign(errorObj, {
          response: { status: response.status, data: resData },
        });
        throw errorObj;
      }

      const user = resData.data.user;

      setSessionUser({
        id: user.id,
        role: user.role,
        username: user.username,
        email: user.email,
      });

      const roleDashboard = getRoleDashboard(user.role);

      if (!roleDashboard) {
        toast.error(
          "We couldn't determine your dashboard. Please contact support.",
        );
      } else {
        const destination = sanitizeNextPath(rawNextParam, roleDashboard);
        router.push(destination);
      }
    } catch (error: unknown) {
      console.error("Login failed", error);
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken("");
      }

      const response =
        error && typeof error === "object" && "response" in error
          ? (
              error as {
                response?: {
                  status?: number;
                  data?: {
                    code?: string;
                    error_code?: string;
                    message?: string;
                  };
                };
              }
            ).response
          : undefined;
      const errorCode =
        response?.data?.code ||
        response?.data?.error_code ||
        response?.data?.message;

      if (
        response?.status === 403 &&
        (errorCode === "ACCOUNT_PENDING_APPROVAL" ||
          errorCode === "Your account is pending approval.")
      ) {
        router.push("/register/pending");
      } else if (
        response?.status === 403 &&
        errorCode === "ACCOUNT_REJECTED"
      ) {
        const msg =
          "Your account application was rejected. Please contact support for details.";
        setErrors({ form: msg });
        toast.error(msg);
      } else if (response?.status === 401) {
        setErrors({ email: "Invalid credentials" });
      } else if (response?.status === 429) {
        const lockoutMsg = getUserFacingErrorMessage(
          error,
          "Too many failed login attempts. Please try again later.",
        );
        setErrors({ email: lockoutMsg });
        toast.error(lockoutMsg);
      } else {
        const msg = getUserFacingErrorMessage(
          error,
          "Login failed. Please check your details and try again.",
        );
        setErrors({ form: msg });
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const activeTheme =
    theme === "special" ? "special" : (resolvedTheme ?? "light");

  let bgImage = "/branding/login-bg.jpg";
  let divImage = "/branding/login-div.jpg";

  if (mounted) {
    if (activeTheme === "special") {
      bgImage = "/branding/login-bg2.png";
      divImage = "/branding/login-div2.png";
    } else if (activeTheme === "dark") {
      bgImage = "/branding/login-bg3.png";
      divImage = "/branding/login-div3.png";
    }
  }

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden px-4 py-16">
      <div
        key={bgImage}
        className="absolute inset-0 -z-10 transition-opacity duration-500"
      >
        <Image
          src={bgImage}
          alt=""
          fill
          priority
          className="object-cover"
        />
      </div>

      <div className="fixed top-4 right-4 z-50 flex items-center gap-3 sm:top-6 sm:right-6">
        <Link
          href="/"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/85 backdrop-blur-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Back to Home"
          title="Back to Home"
        >
          <Home className="h-4 w-4 text-foreground" aria-hidden="true" />
        </Link>
        <div className="rounded-full border border-border bg-card/85 p-1 backdrop-blur-md">
          <ThemeToggle />
        </div>
      </div>

      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-lg md:h-[600px] md:flex-row">
        <div
          className="relative hidden md:block md:w-2/5 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `url('${divImage}')`,
            backgroundBlendMode: "overlay",
          }}
          aria-hidden="true"
        />

        <div className="flex w-full flex-col justify-center p-6 sm:p-10 md:w-3/5">
          <div className="mb-6">
            <Link
              href="/"
              aria-label={`${BRAND_NAME} Home`}
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Logo />
            </Link>
          </div>

          <div className="mb-7">
            <h1 className="font-display text-3xl font-bold tracking-tight text-card-foreground sm:text-4xl">
              {BRAND_NAME} account
            </h1>
            <p className="mt-1.5 text-base text-muted-foreground">
              Sign in to continue to your workspace
            </p>
          </div>

          {errors.form ? (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {errors.form}
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-foreground"
              >
                Email
              </label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmail(val);
                  if (touched.email) validateSingleField("email", val);
                }}
                onBlur={() => {
                  setTouched((prev) => ({ ...prev, email: true }));
                  if (email.trim()) validateSingleField("email", email.trim());
                }}
                placeholder="example@email.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                className="h-11"
              />
              {errors.email ? (
                <p
                  id="login-email-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-foreground"
                >
                  Password
                </label>
                <Link
                  href="/faq"
                  className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-brand hover:underline"
                >
                  Need help signing in?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPassword(val);
                    if (touched.password) validateSingleField("password", val);
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, password: true }));
                    if (password) validateSingleField("password", password);
                  }}
                  placeholder="........"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-md"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p
                  id="login-password-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors.password}
                </p>
              ) : null}
            </div>

            {TURNSTILE_SITE_KEY ? (
              <div className="pt-1">
                <div ref={turnstileContainerRef} />
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={isSubmitDisabled}
              className="h-11 w-full text-base font-semibold"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>

            <div className="pt-2 text-center text-sm text-muted-foreground">
              New to {BRAND_NAME}?{" "}
              <Link
                href={registerHref}
                className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
              >
                Create an account
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
