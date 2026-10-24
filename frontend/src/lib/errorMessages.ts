import { AI_ERROR_MESSAGES } from "./client/aiErrors";

export const DEFAULT_USER_FACING_ERROR =
  "Something went wrong. Please try again.";
export const NETWORK_ERROR_MESSAGE =
  "Unable to connect to the server. Please check your connection and try again.";
export const SERVER_UNAVAILABLE_MESSAGE =
  "Service is temporarily unavailable. Please try again shortly.";
export const PAYMENTS_UNAVAILABLE_MESSAGE =
  "Payments are currently unavailable. Please try again later.";

const CODE_MESSAGE_MAP: Record<string, string> = {
  PAYMENTS_UNAVAILABLE: PAYMENTS_UNAVAILABLE_MESSAGE,
  PAYMENT_GATEWAY_ERROR: PAYMENTS_UNAVAILABLE_MESSAGE,
  PAYMENT_VERIFICATION_FAILED: "We could not verify this payment",
  PAYMENT_INTENT_REQUIRED: "We could not verify this payment",
  TRANSACTION_ALREADY_USED: "We could not verify this payment",
  AUTH_REQUIRED: "Please log in to continue.",
  UNAUTHORIZED: "Please log in to continue.",
  token_not_valid: "Please log in to continue.",
  ACCOUNT_PENDING_APPROVAL: "Your account is pending approval.",
  ACCOUNT_REJECTED:
    "Your account application was rejected. Please contact support for details.",
  ACCOUNT_BANNED:
    "Your account has been suspended. Please contact support.",
  ACCOUNT_SUSPENDED:
    "Your account has been suspended. Please contact support.",
  CSRF_FORBIDDEN: "You do not have permission to perform this action.",
  PERMISSION_DENIED: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested item could not be found.",
  SLOT_UNAVAILABLE:
    "This item or time slot is no longer available. Please refresh and try again.",
  CONFLICT:
    "This item or time slot is no longer available. Please refresh and try again.",
  BOT_VERIFICATION_FAILED:
    "Security verification failed. Please refresh the page and try again.",
  NUTRITION_API_UNAVAILABLE:
    "Nutrition calculation is temporarily unavailable. Please try again shortly.",
  NUTRITION_API_ERROR:
    "Unable to calculate nutrition data for the detected ingredients.",
  IMAGE_READ_ERROR: "Could not load segmented image.",
  ...AI_ERROR_MESSAGES,
};

const TECHNICAL_PATTERNS: readonly RegExp[] = [
  /no refresh token available/i,
  /authentication credentials were not provided/i,
  /given token not valid for any type of token/i,
  /token is invalid or expired/i,
  /token_not_valid/i,
  /^request failed with status code \d+$/i,
  /status code \d{3}/i,
  /^network error$/i,
  /failed to fetch/i,
  /fetch failed/i,
  /load failed/i,
  /err_network/i,
  /econnaborted/i,
  /econnrefused/i,
  /etimedout/i,
  /enotfound/i,
  /timeout of \d+\s*ms exceeded/i,
  /<!doctype/i,
  /<html[\s>]/i,
  /<body[\s>]/i,
  /\b50\d\s+(internal server error|bad gateway|service unavailable|gateway time-?out)/i,
  /^invalid page\.?$/i,
  /traceback \(most recent call last\)/i,
  /errordetail\s*\(/i,
  /\b(typeerror|referenceerror|syntaxerror|rangeerror|urierror)\s*:/i,
  /\b(psycopg2|operationalerror|integrityerror|programmingerror|validationerror|stripeerror|invalidrequesterror)\b/i,
  /turnstile service error/i,
  /turnstile hostname/i,
  /invalid paymentintent id or stripe error/i,
  /could not calculate nutrition:/i,
  /failed to process image:/i,
  /could not read segmented image:/i,
  /^validation failed\.?$/i,
  /^error$/i,
];

export function isTechnicalErrorString(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function extractRetrySeconds(
  data: Record<string, unknown> | undefined,
  headers: Record<string, unknown> | { get?: (name: string) => string | null } | undefined,
  rawMessage: string
): number | null {
  if (data) {
    const direct = data.retry_after ?? data.wait;
    if (typeof direct === "number" && Number.isFinite(direct) && direct > 0) {
      return Math.ceil(direct);
    }
    if (typeof direct === "string" && /^\d+(\.\d+)?$/.test(direct.trim())) {
      const parsed = Math.ceil(Number(direct.trim()));
      if (parsed > 0) return parsed;
    }
  }

  if (headers) {
    let headerVal: unknown;
    if (typeof (headers as { get?: (name: string) => string | null }).get === "function") {
      headerVal = (headers as { get: (name: string) => string | null }).get("retry-after");
    } else {
      const rec = headers as Record<string, unknown>;
      headerVal = rec["retry-after"] ?? rec["Retry-After"];
    }
    if (typeof headerVal === "number" && Number.isFinite(headerVal) && headerVal > 0) {
      return Math.ceil(headerVal);
    }
    if (typeof headerVal === "string" && /^\d+(\.\d+)?$/.test(headerVal.trim())) {
      const parsed = Math.ceil(Number(headerVal.trim()));
      if (parsed > 0) return parsed;
    }
  }

  if (rawMessage) {
    const match =
      rawMessage.match(/in\s+(\d+)\s*seconds?/i) ??
      rawMessage.match(/(\d+)\s*seconds?/i);
    if (match && match[1]) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.ceil(parsed);
      }
    }
  }

  return null;
}

function extractFieldValidationMessages(data: Record<string, unknown>): string | null {
  const fieldContainer =
    data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)
      ? (data.errors as Record<string, unknown>)
      : data;

  const skipKeys = new Set([
    "status",
    "code",
    "error_code",
    "message",
    "detail",
    "errors",
    "error",
  ]);

  const messages: string[] = [];

  for (const [key, val] of Object.entries(fieldContainer)) {
    if (skipKeys.has(key)) continue;

    if (Array.isArray(val)) {
      for (const item of val) {
        if (typeof item === "string" && !isTechnicalErrorString(item)) {
          messages.push(item.trim());
        }
      }
    } else if (typeof val === "string" && !isTechnicalErrorString(val)) {
      messages.push(val.trim());
    }
  }

  if (messages.length > 0) {
    return messages.join(" ");
  }

  return null;
}

/**
 * Central mapper converting any caught frontend/Axios/BFF error into safe,
 * user-facing copy without ever exposing raw technical strings, stack traces,
 * DRF/SimpleJWT/Axios defaults, or HTML error pages.
 */
export function getUserFacingErrorMessage(
  error: unknown,
  fallbackMessage: string = DEFAULT_USER_FACING_ERROR
): string {
  if (!error) {
    return fallbackMessage;
  }

  if (typeof error === "string") {
    if (/no refresh token available|authentication credentials|given token not valid|token_not_valid/i.test(error)) {
      return "Please log in to continue.";
    }
    if (/payments.*unavailable/i.test(error)) {
      return PAYMENTS_UNAVAILABLE_MESSAGE;
    }
    if (/network error|failed to fetch|fetch failed|timeout of \d+/i.test(error)) {
      return NETWORK_ERROR_MESSAGE;
    }
    if (!isTechnicalErrorString(error)) {
      return error.trim();
    }
    return fallbackMessage;
  }

  if (typeof error === "object") {
    const errObj = error as {
      status?: number;
      code?: string;
      message?: string;
      response?: {
        status?: number;
        headers?: Record<string, unknown> | { get?: (name: string) => string | null };
        data?: unknown;
      };
    };

    const status = errObj.response?.status ?? errObj.status;
    const rawData = errObj.response?.data;
    const dataObj =
      rawData && typeof rawData === "object" && !Array.isArray(rawData)
        ? (rawData as Record<string, unknown>)
        : undefined;

    const nestedError =
      dataObj?.error && typeof dataObj.error === "object"
        ? (dataObj.error as Record<string, unknown>)
        : undefined;

    const errorCode = String(
      dataObj?.code ??
        dataObj?.error_code ??
        nestedError?.code ??
        errObj.code ??
        ""
    ).trim();

    const rawServerText = String(
      dataObj?.message ??
        dataObj?.detail ??
        nestedError?.message ??
        (typeof dataObj?.error === "string" ? dataObj.error : undefined) ??
        (typeof rawData === "string" ? rawData : undefined) ??
        errObj.message ??
        ""
    ).trim();

    // 1. Check explicit error_code mapping first (except RATE_LIMITED which needs seconds)
    if (errorCode && errorCode !== "RATE_LIMITED" && CODE_MESSAGE_MAP[errorCode]) {
      return CODE_MESSAGE_MAP[errorCode];
    }

    // 2. Check 401 / auth technical strings
    if (
      status === 401 ||
      /no refresh token available|authentication credentials were not provided|given token not valid/i.test(
        rawServerText
      )
    ) {
      return "Please log in to continue.";
    }

    // 3. Check 429 rate limiting
    if (status === 429 || errorCode === "RATE_LIMITED") {
      const waitSeconds = extractRetrySeconds(
        dataObj,
        errObj.response?.headers,
        rawServerText
      );
      if (waitSeconds !== null) {
        return `Too many attempts, try again in ${waitSeconds} seconds.`;
      }
      if (rawServerText && !isTechnicalErrorString(rawServerText) && !/request was throttled/i.test(rawServerText)) {
        return rawServerText;
      }
      return "Too many attempts, please try again shortly.";
    }

    // 4. Check 503 payments unavailable
    if (
      status === 503 &&
      (errorCode === "PAYMENTS_UNAVAILABLE" || /payments.*unavailable/i.test(rawServerText))
    ) {
      return PAYMENTS_UNAVAILABLE_MESSAGE;
    }

    // 5. Check 403 Forbidden
    if (status === 403) {
      if (rawServerText && !isTechnicalErrorString(rawServerText)) {
        return rawServerText;
      }
      return "You do not have permission to perform this action.";
    }

    // 6. Check 404 Not Found (including "Invalid page.")
    if (status === 404) {
      if (
        rawServerText &&
        !isTechnicalErrorString(rawServerText) &&
        !/^not found\.?$/i.test(rawServerText)
      ) {
        return rawServerText;
      }
      return "The requested item could not be found.";
    }

    // 7. Check 409 Conflict
    if (status === 409) {
      if (rawServerText && !isTechnicalErrorString(rawServerText)) {
        return rawServerText;
      }
      return "This item or time slot is no longer available. Please refresh and try again.";
    }

    // 8. Check 400 / 422 Validation
    if (status === 400 || status === 422) {
      if (dataObj) {
        const fieldMsg = extractFieldValidationMessages(dataObj);
        if (fieldMsg) {
          return fieldMsg;
        }
      }
      if (rawServerText && !isTechnicalErrorString(rawServerText)) {
        return rawServerText;
      }
      return "Please check your input and try again.";
    }

    // 9. Check 5xx server errors
    if (typeof status === "number" && status >= 500) {
      return fallbackMessage !== DEFAULT_USER_FACING_ERROR
        ? fallbackMessage
        : SERVER_UNAVAILABLE_MESSAGE;
    }

    // 10. Check network / timeout errors when no HTTP status is present
    const errMsg = errObj.message ?? "";
    if (
      errCodeIsNetwork(errorCode) ||
      /network error|failed to fetch|fetch failed|timeout of \d+|econnaborted|err_network/i.test(
        errMsg
      )
    ) {
      return fallbackMessage !== DEFAULT_USER_FACING_ERROR
        ? fallbackMessage
        : NETWORK_ERROR_MESSAGE;
    }

    // 11. Safe non-technical server or Error message
    if (rawServerText && !isTechnicalErrorString(rawServerText)) {
      return rawServerText;
    }
  }

  return fallbackMessage;
}

function errCodeIsNetwork(code: string): boolean {
  return ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND"].includes(
    code.toUpperCase()
  );
}
