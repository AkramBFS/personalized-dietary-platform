import { describe, it, expect } from "vitest";
import { getUserFacingErrorMessage } from "./errorMessages";

describe("A2: getUserFacingErrorMessage central error mapper", () => {
  it("maps 401 and token/refresh technical strings to a friendly login prompt", () => {
    expect(
      getUserFacingErrorMessage({
        response: {
          status: 401,
          data: { detail: "Authentication credentials were not provided." },
        },
      })
    ).toBe("Please log in to continue.");

    expect(
      getUserFacingErrorMessage({
        response: {
          status: 401,
          data: {
            detail: "Given token not valid for any type of token",
            code: "token_not_valid",
          },
        },
      })
    ).toBe("Please log in to continue.");

    expect(
      getUserFacingErrorMessage(new Error("No refresh token available."))
    ).toBe("Please log in to continue.");
  });

  it("maps 403, 404 (including 'Invalid page.'), and 409 to friendly messages", () => {
    expect(
      getUserFacingErrorMessage({
        response: {
          status: 403,
          data: { detail: "You do not have permission to perform this action." },
        },
      })
    ).toBe("You do not have permission to perform this action.");

    expect(
      getUserFacingErrorMessage({
        response: {
          status: 404,
          data: { detail: "Invalid page." },
        },
      })
    ).toBe("The requested item could not be found.");

    expect(
      getUserFacingErrorMessage({
        response: {
          status: 409,
          data: { code: "CONFLICT" },
        },
      })
    ).toBe(
      "This item or time slot is no longer available. Please refresh and try again."
    );
  });

  it("extracts field validation messages for 400 and 422 responses without leaking technical strings", () => {
    const validationErr = {
      response: {
        status: 400,
        data: {
          status: "error",
          message: "Validation failed",
          errors: {
            email: ["A user with this email already exists."],
            password: ["Password must be at least 8 characters."],
          },
        },
      },
    };
    const msg = getUserFacingErrorMessage(validationErr);
    expect(msg).toContain("A user with this email already exists.");
    expect(msg).toContain("Password must be at least 8 characters.");
    expect(msg).not.toContain("Validation failed");
  });

  it("maps 429 rate-limit errors with Retry-After or throttle wait seconds to 'Too many attempts, try again in N seconds.'", () => {
    expect(
      getUserFacingErrorMessage({
        response: {
          status: 429,
          headers: { "retry-after": "45" },
          data: {
            detail: "Request was throttled. Expected available in 45 seconds.",
          },
        },
      })
    ).toBe("Too many attempts, try again in 45 seconds.");

    expect(
      getUserFacingErrorMessage({
        response: {
          status: 429,
          data: {
            message: "Request was throttled. Expected available in 12 seconds.",
          },
        },
      })
    ).toBe("Too many attempts, try again in 12 seconds.");
  });

  it("maps 5xx, HTML 500 pages, Axios status-code strings, Network Error, and timeouts to safe retry messages", () => {
    const technicalErrors = [
      {
        response: {
          status: 500,
          data: "<!DOCTYPE html><html><head><title>500 Internal Server Error</title></head><body>Traceback...</body></html>",
        },
      },
      new Error("Request failed with status code 502"),
      new Error("Network Error"),
      new Error("timeout of 10000ms exceeded"),
      new Error("Turnstile service error: TypeError: fetch failed"),
      new Error("Traceback (most recent call last): File 'views.py'"),
    ];

    for (const err of technicalErrors) {
      const result = getUserFacingErrorMessage(err);
      expect(result).not.toMatch(
        /500|502|DOCTYPE|Traceback|Request failed|Network Error|timeout of|fetch failed|TypeError/i
      );
      expect(result.length).toBeGreaterThan(10);
    }
  });

  it("handles both {error, code} and {status, message, code} payload shapes", () => {
    // Shape 1: { error, code }
    expect(
      getUserFacingErrorMessage({
        response: {
          status: 400,
          data: { error: "Specific safe user error", code: "INVALID_FIELD" },
        },
      })
    ).toBe("Specific safe user error");

    // Shape 2: { status, message, code }
    expect(
      getUserFacingErrorMessage({
        response: {
          status: 400,
          data: { status: "error", message: "Another safe user error", code: "INVALID_INPUT" },
        },
      })
    ).toBe("Another safe user error");
  });
});
