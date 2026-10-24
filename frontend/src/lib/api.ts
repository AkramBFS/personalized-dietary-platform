import axios from "axios";
import { buildLoginRedirectUrl, isAuthRequiredError, withAuthHeader } from "./auth";
import { isPublicPageRoute } from "@/proxy";

const isBrowser = typeof window !== "undefined";
const rawUrl = isBrowser
  ? "/api/backend/"
  : (process.env.INTERNAL_DJANGO_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1/").replace(/\/?$/, "/");
export const API_BASE_URL = rawUrl.endsWith("/") ? rawUrl : `${rawUrl}/`;

export interface ApiEnvelope<T> {
  status: "success" | "error";
  data: T;
  message?: string;
}

export function unwrapResponse<T>(payload: ApiEnvelope<T> | T): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

export function resolveApiUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (/^(blob:|data:)/i.test(url)) return url;

  if (url.startsWith("/api/backend/media/")) {
    return url;
  }

  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      if (
        (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") &&
        parsed.pathname.includes("/media/")
      ) {
        const mediaIndex = parsed.pathname.indexOf("/media/");
        const rel = parsed.pathname.substring(mediaIndex + "/media/".length);
        return `/api/backend/media/${rel.replace(/^\/+/, "")}`;
      }
    } catch {
      // ignore
    }
    return url;
  }

  let normalizedPath = url.replace(/^\/+/, "");
  if (normalizedPath.startsWith("media/")) {
    normalizedPath = normalizedPath.slice("media/".length);
  }

  return `/api/backend/media/${normalizedPath}`;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

// Request Interceptor to enforce X-Requested-With and add auth header if available
api.interceptors.request.use(
  (config) => {
    if (config.headers) {
      config.headers["X-Requested-With"] = "XMLHttpRequest";
    }
    return withAuthHeader(config);
  },
  (error) => Promise.reject(error)
);

// Response Interceptor for handling token refresh via BFF
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if the error is a 401 and we haven't already retried this request
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Trigger token refresh through BFF
        await axios.post(
          "/api/auth/refresh",
          {},
          {
            withCredentials: true,
            headers: { "X-Requested-With": "XMLHttpRequest" },
          }
        );

        // Retry original request with same-origin credentials
        return api(originalRequest);
      } catch {
        // If refresh fails on a protected route, redirect to login
        if (
          typeof window !== "undefined" &&
          !isPublicPageRoute(window.location.pathname)
        ) {
          window.location.href = buildLoginRedirectUrl(
            `${window.location.pathname}${window.location.search}`,
          );
        }
        const authError = Object.assign(
          new Error("Please log in to continue."),
          {
            status: 401,
            code: "AUTH_REQUIRED",
            response: {
              status: 401,
              data: {
                status: "error",
                code: "AUTH_REQUIRED",
                message: "Please log in to continue.",
              },
            },
          },
        );
        return Promise.reject(authError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// ============================================
// Marketplace / Nutritionist API Services
// ============================================

export interface MarketplacePlanIngredient {
  name: string;
  amount: string;
  unit: string;
}

export interface MarketplacePlanMeal {
  name: string;
  notes: string;
  calories: number;
  ingredients: MarketplacePlanIngredient[];
}

export interface MarketplacePlanDayContent {
  day_index: number;
  breakfast: MarketplacePlanMeal;
  lunch: MarketplacePlanMeal;
  dinner: MarketplacePlanMeal;
  snacks: MarketplacePlanMeal;
  instructions: string;
}

export interface MarketplacePlanListItem {
  id: number;
  title: string;
  description: string;
  plan_type: "public-predefined" | string;
  status: "approved" | string;
  category?: "seasonal" | "predefined" | "personalized" | string;
  price: number;
  duration_days: number;
  free_consultations_per_week: number;
  rating_avg: number;
  cover_image_url: string | null;
  nutritionist_id: number;
  nutritionist_username: string;
  specialization_name?: string;
  created_at: string;
}

export interface MarketplacePlanDetail extends MarketplacePlanListItem {
  content_json: MarketplacePlanDayContent[];
  country_name?: string;
}

/** Preview-safe plan detail — only contains day-1 content. */
export type MarketplacePlanPreview = MarketplacePlanDetail;

export interface MarketplacePlanPurchasePayload {
  transaction_number: string;
  amount_paid: number;
}

export interface MarketplacePlanPurchaseResult {
  user_plan: {
    id: number;
    plan: number;
    plan_title: string;
    plan_cover: string | null;
    plan_duration: number;
    current_day_index: number;
    status: string;
    free_consultations_used: number;
    purchased_at: string;
  };
  transaction_number: string;
  net_earnings: number;
}

export interface MarketplacePlansPage {
  count: number;
  page: number;
  results: MarketplacePlanListItem[];
}

export interface MarketplacePlansParams {
  page?: number;
  page_size?: number;
  specialization_id?: number;
  min_price?: number;
  max_price?: number;
  sort?: "rating_desc" | "price_asc" | "price_desc" | "newest";
}

export interface MarketplaceNutritionistProfile {
  nutritionist_id: number;
  username?: string;
  bio?: string;
  years_experience?: number;
  consultation_price?: number;
  profile_photo_url?: string | null;
  specialization_name?: string;
  country_name?: string;
  languages?: string[];
  rating?: number;
  user?: {
    username?: string;
    email?: string;
  };
}

export interface SubscriptionPurchasePayload {
  plan_type: "monthly" | "yearly";
  amount_paid: number;
  transaction_number: string;
}

export interface CheckoutSessionCreatePayload {
  item_type: "MEAL_PLAN" | "CONSULTATION" | "SUBSCRIPTION";
  item_id: number | string;
  [key: string]: unknown;
}

export interface CheckoutSessionCreateResult {
  checkout_id: string;
  expires_at: string;
}

export interface CheckoutSessionSummary {
  checkout_id?: string;
  client_secret?: string | null;
  publishable_key?: string;
  type: "MEAL_PLAN" | "CONSULTATION" | "SUBSCRIPTION";
  type_label: string;
  price: number;
  currency: string;
  expires_at?: string;
  status?: string;
  details: Record<string, unknown>;
}

export function slugifyPlanTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function buildMarketplacePlanHref(plan: Pick<MarketplacePlanListItem, "id" | "title">): string {
  const slug = slugifyPlanTitle(plan.title);
  return `/marketplace/${plan.id}${slug ? `-${slug}` : ""}`;
}

export function parseMarketplacePlanIdFromSlug(slug: string): number | null {
  const match = slug.match(/^(\d+)(?:-|$)/);
  if (!match) return null;

  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * GET /marketplace/nutritionists/{id}/
 * Fetch a nutritionist's full profile
 */
export const getNutritionistProfile = async (id: string | number): Promise<MarketplaceNutritionistProfile> => {
  const response = await api.get(`marketplace/nutritionists/${id}/`);
  return unwrapResponse(response.data);
};

/**
 * GET /marketplace/nutritionists/{id}/availability/
 * Fetch available time slots for a specific date
 * @param id - Nutritionist ID
 * @param date - Date in YYYY-MM-DD format
 */
export const getNutritionistAvailability = async (id: string, date: string) => {
  const response = await api.get(`marketplace/nutritionists/${id}/availability/`, {
    params: { date }
  });
  return unwrapResponse(response.data);
};

export const PAYMENTS_UNAVAILABLE_MESSAGE =
  "Payments are currently unavailable. Please try again later.";

export function extractCheckoutErrorMessage(
  error: unknown,
  fallbackMessage = "Failed to create checkout session. Please try again.",
): string {
  if (error && typeof error === "object") {
    const maybeAxios = error as {
      status?: number;
      code?: string;
      message?: string;
      response?: {
        status?: number;
        data?: {
          code?: string;
          error_code?: string;
          message?: string;
          detail?: string;
          error?: { code?: string; message?: string } | string;
        };
      };
    };

    const status = maybeAxios.response?.status ?? maybeAxios.status;
    const data = maybeAxios.response?.data;
    const errorCode =
      data?.code ??
      data?.error_code ??
      (typeof data?.error === "object" ? data.error?.code : undefined) ??
      maybeAxios.code;

    if (status === 503 || errorCode === "PAYMENTS_UNAVAILABLE") {
      return PAYMENTS_UNAVAILABLE_MESSAGE;
    }

    if (
      status === 401 ||
      errorCode === "AUTH_REQUIRED" ||
      errorCode === "UNAUTHORIZED" ||
      isAuthRequiredError(error)
    ) {
      return "Please log in to continue.";
    }

    const serverMessage =
      data?.message ??
      data?.detail ??
      (typeof data?.error === "object" ? data.error?.message : undefined) ??
      (typeof data?.error === "string" ? data.error : undefined);

    if (typeof serverMessage === "string" && serverMessage.trim().length > 0) {
      if (/payments.*unavailable/i.test(serverMessage)) {
        return PAYMENTS_UNAVAILABLE_MESSAGE;
      }
      if (/no refresh token available/i.test(serverMessage)) {
        return "Please log in to continue.";
      }
      return serverMessage.trim();
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    if (/payments.*unavailable/i.test(error.message)) {
      return PAYMENTS_UNAVAILABLE_MESSAGE;
    }
    if (/no refresh token available/i.test(error.message)) {
      return "Please log in to continue.";
    }
    if (!/^Request failed with status code \d+$/i.test(error.message.trim())) {
      return error.message.trim();
    }
  }

  return fallbackMessage;
}

/**
 * POST /checkout/create/
 * Create a backend-owned checkout session.
 */
export const createCheckoutSession = async (
  payload: CheckoutSessionCreatePayload,
): Promise<CheckoutSessionCreateResult> => {
  try {
    const response = await api.post<ApiEnvelope<CheckoutSessionCreateResult> | CheckoutSessionCreateResult>(
      "checkout/create/",
      payload,
    );
    return unwrapResponse(response.data);
  } catch (error) {
    const message = extractCheckoutErrorMessage(
      error,
      "Failed to create checkout session. Please try again.",
    );
    const normalizedError = new Error(message) as Error & {
      status?: number;
      code?: string;
    };
    if (error && typeof error === "object") {
      const maybeAxios = error as {
        status?: number;
        code?: string;
        response?: { status?: number; data?: { code?: string } };
      };
      const status = maybeAxios.response?.status ?? maybeAxios.status;
      normalizedError.status = status;
      normalizedError.code =
        maybeAxios.response?.data?.code ??
        maybeAxios.code ??
        (status === 503
          ? "PAYMENTS_UNAVAILABLE"
          : status === 401 || isAuthRequiredError(error)
            ? "AUTH_REQUIRED"
            : undefined);
    }
    throw normalizedError;
  }
};

/**
 * GET /checkout/{checkoutId}/
 * Load checkout summary for the payment page.
 */
export const getCheckoutSession = async (checkoutId: string): Promise<CheckoutSessionSummary> => {
  const response = await api.get<ApiEnvelope<CheckoutSessionSummary> | CheckoutSessionSummary>(
    `checkout/${checkoutId}/`,
  );
  return unwrapResponse(response.data);
};

/**
 * POST /checkout/{checkoutId}/confirm/
 * Finalize a backend-owned checkout session.
 */
export const confirmCheckoutSession = async (
  checkoutId: string,
  payload: Record<string, unknown> & {
    transaction_number?: string;
    payment_method_id?: string;
    payment_intent_id?: string;
    token?: string;
  },
) => {
  const response = await api.post(`checkout/${checkoutId}/confirm/`, payload);
  return unwrapResponse(response.data);
};

/**
 * POST /client/consultations/book/
 * Book a consultation session
 */
export const bookConsultation = async (payload: {
  nutritionist_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  consultation_type: "advice_only" | "plan_included";
  user_plan_id?: number;
  is_free_from_plan: boolean;
  amount_paid?: number;
  transaction_number?: string;
}) => {
  const response = await api.post("client/consultations/book/", payload);
  return unwrapResponse(response.data);
};

// ============================================
// Nutritionist Directory (Marketplace List)
// ============================================

/**
 * Matches the exact shape returned by GET /marketplace/nutritionists/
 */
export interface NutritionistListItem {
  nutritionist_id: number;
  username: string;
  profile_photo_url: string | null;
  bio: string;
  years_experience: number;
  consultation_price: number;
  specialization_name: string;
  country_name: string;
  languages: string[];
  rating: number;
}

/**
 * GET /marketplace/nutritionists/
 * Fetch list of approved nutritionists for the public directory.
 */
export const getNutritionists = async (params?: {
  specialization_id?: number;
  language_id?: number;
  country_id?: number;
  sort?: string;
}) => {
  const response = await api.get("marketplace/nutritionists/", { params });
  return unwrapResponse(response.data);
};

/**
 * GET /marketplace/plans/
 * Fetch public marketplace plans with pagination and server-side filters.
 */
export const getMarketplacePlans = async (params?: MarketplacePlansParams): Promise<MarketplacePlansPage> => {
  const response = await api.get<ApiEnvelope<MarketplacePlansPage> | MarketplacePlansPage>("marketplace/plans/", {
    params,
  });
  return unwrapResponse(response.data);
};

/**
 * GET /marketplace/plans/{id}/
 * Fetch a single public marketplace plan detail.
 */
export const getMarketplacePlanDetail = async (id: number): Promise<MarketplacePlanDetail> => {
  const response = await api.get<ApiEnvelope<MarketplacePlanDetail> | MarketplacePlanDetail>(`marketplace/plans/${id}/`);
  return unwrapResponse(response.data);
};

/**
 * GET /api/marketplace/plans/{id}/preview  (Next.js Route Handler)
 * Returns plan detail with content_json trimmed to day 1 only for security.
 */
export const getMarketplacePlanPreview = async (id: number): Promise<MarketplacePlanPreview> => {
  // Use absolute URL or relative if on same origin. Axios handles this.
  // We use axios directly instead of the 'api' instance to avoid Django interceptors
  // and hitting the Next.js API route instead.
  const response = await axios.get<MarketplacePlanPreview>(`/api/marketplace/plans/${id}/preview`);
  return response.data;
};

/**
 * POST /marketplace/plans/{id}/purchase/
 * Purchase a public marketplace plan.
 */
export const purchaseMarketplacePlan = async (
  id: number,
  payload: MarketplacePlanPurchasePayload,
): Promise<MarketplacePlanPurchaseResult> => {
  const response = await api.post<
    ApiEnvelope<MarketplacePlanPurchaseResult> | MarketplacePlanPurchaseResult
  >(`marketplace/plans/${id}/purchase/`, payload);
  return unwrapResponse(response.data);
};

/**
 * POST /client/subscriptions/purchase/
 * Purchase a premium subscription using a simulated payment payload.
 */
export const purchaseClientSubscription = async (
  payload: SubscriptionPurchasePayload,
): Promise<{ status?: string; message?: string; subscription?: unknown }> => {
  const response = await api.post<
    ApiEnvelope<{ status?: string; message?: string; subscription?: unknown }> | {
      status?: string;
      message?: string;
      subscription?: unknown;
    }
  >("/lookup/client/subscriptions/purchase/", payload);
  return unwrapResponse(response.data);
};

// ============================================
// Nutritionist Invoices API
// ============================================

export interface NutritionistInvoice {
  id: number;
  transaction_number: string;
  total_paid: number;
  item_type: string;
  created_at: string;
  // Change these to match the API response you logged
  client_username: string; 
  nutritionist_username: string;
  net_earnings?: number;
  commission_rate?: number;
}

/**
 * GET /nutritionist/invoices/
 * List nutritionist's invoices
 */
export const getNutritionistInvoices = async (): Promise<NutritionistInvoice[]> => {
  const response = await api.get("nutritionist/invoices/");
  return unwrapResponse(response.data);
};

/**
 * GET /invoices/{id}/
 * Fetch full invoice details (shared with client if endpoint is same)
 * Note: If nutritionist uses a different endpoint, change it here.
 * Based on the request, nutritionist might use the same detailed view as client.
 */
export const getInvoiceDetail = async (id: number): Promise<NutritionistInvoice> => {
  const response = await api.get(`client/invoices/${id}/`);
  return unwrapResponse(response.data);
};

// ============================================
// Blog API
// ============================================

export interface BlogPost {
  id: number;
  admin_username: string;
  title: string;
  content: string;
  category?: string;
  created_at: string;
}

export const getBlogPosts = async (): Promise<BlogPost[]> => {
  const response = await api.get('blog/');
  return unwrapResponse(response.data);
};

export const getBlogPost = async (id: number): Promise<BlogPost> => {
  const response = await api.get(`blog/${id}/`);
  return unwrapResponse(response.data);
};

export function buildBlogPostHref(post: Pick<BlogPost, "id" | "title">): string {
  const slug = slugifyPlanTitle(post.title);
  return `/blog/${post.id}${slug ? `-${slug}` : ""}`;
}

export function parseBlogPostIdFromSlug(slug: string): number | null {
  const match = slug.match(/^(\d+)(?:-|$)/);
  if (!match) return null;

  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ============================================
// Community API
// ============================================

export interface CommunityComment {
  id: number;
  author_username: string;
  content: string;
  image_url?: string | null;
  created_at: string;
}

export interface CommunityPost {
  id: number;
  author_username: string;
  content: string;
  image_url: string | null;
  status: string;
  is_approved: boolean;
  created_at: string;
  comments: CommunityComment[];
}

export const getCommunityPosts = async (): Promise<CommunityPost[]> => {
  const response = await api.get('posts/');
  return unwrapResponse(response.data);
};

export const deleteCommunityPost = async (id: number): Promise<void> => {
  await api.delete(`client/posts/${id}/`);
};

export interface CreateCommentPayload {
  content: string;
  image?: File | null;
}

export const postComment = async (postId: number, payload: CreateCommentPayload): Promise<CommunityComment> => {
  const formData = new FormData();
  formData.append("content", payload.content);
  if (payload.image) {
    formData.append("image", payload.image);
  }
  const response = await api.post(`posts/${postId}/comments/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrapResponse(response.data);
};
