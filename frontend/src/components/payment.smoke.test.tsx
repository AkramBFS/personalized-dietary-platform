import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import SecurePayment from "./payment";
import * as api from "@/lib/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams("checkout_id=session-test-uuid"),
}));

const mockConfirmCardPayment = vi.fn();
const mockLoadStripe = vi.fn();
let mockStripeInstance: unknown = {
  confirmCardPayment: (...args: unknown[]) => mockConfirmCardPayment(...args),
};
let mockAutoReady = true;

vi.mock("@stripe/stripe-js", () => ({
  loadStripe: (...args: unknown[]) => mockLoadStripe(...args),
}));

vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => <div data-testid="stripe-elements">{children}</div>,
  CardElement: ({ onReady }: { onReady?: () => void }) => {
    React.useEffect(() => {
      if (mockAutoReady) {
        onReady?.();
      }
    }, [onReady]);
    return <div data-testid="stripe-card-element" />;
  },
  useStripe: () => mockStripeInstance,
  useElements: () => ({
    getElement: vi.fn().mockReturnValue({}),
  }),
}));

const VALID_TEST_PK = "pk_test_51MockValidPublishableKeyForUnitTests000001";

describe("SecurePayment smoke, PCI compliance, and UI states test", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockConfirmCardPayment.mockReset();
    mockAutoReady = true;
    mockStripeInstance = {
      confirmCardPayment: (...args: unknown[]) => mockConfirmCardPayment(...args),
    };
    mockLoadStripe.mockReset();
    mockLoadStripe.mockResolvedValue(mockStripeInstance);
    vi.spyOn(api, "getCheckoutSession").mockResolvedValue({
      checkout_id: "session-test-uuid",
      client_secret: "pi_real_123_secret_abc",
      publishable_key: VALID_TEST_PK,
      type: "MEAL_PLAN",
      type_label: "Weight Loss Meal Plan",
      price: 49.99,
      currency: "USD",
      details: {
        title: "Weight Loss Meal Plan",
        duration_days: 14,
        nutritionist_username: "Dr. Smith",
      },
    });
  });

  it("renders order summary and tokenized Stripe CardElement without raw card inputs or sandbox selectors", async () => {
    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
      expect(screen.getByText("Weight Loss Meal Plan")).toBeDefined();
    });

    // Verify tokenized CardElement is rendered
    expect(screen.getByTestId("stripe-card-element")).toBeDefined();

    // Verify sandbox token selector is REMOVED
    expect(screen.queryByText(/Sandbox Test Selector/i)).toBeNull();
    expect(screen.queryByText(/Test Visa 4242/i)).toBeNull();
    expect(screen.queryByText(/Test Mastercard 5555/i)).toBeNull();

    // Crucial PCI-DSS SAQ-A check: ensure NO raw card number or CVV inputs exist in DOM
    const rawCardInputs = document.querySelectorAll(
      'input[id="cardNumber"], input[name="cardNumber"], input[id="cvc"], input[name="cvc"], input[id="expiry"], input[name="expiry"]'
    );
    expect(rawCardInputs.length).toBe(0);
  });

  it("renders succeeded state when payment and confirmation succeed", async () => {
    mockConfirmCardPayment.mockResolvedValue({
      paymentIntent: { id: "pi_succeeded_999", status: "succeeded" },
    });

    vi.spyOn(api, "confirmCheckoutSession").mockResolvedValue({
      status: "success",
      data: { status: "confirmed", checkout_id: "session-test-uuid" },
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    const form = screen.getByTestId("payment-form").querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByTestId("state-succeeded")).toBeDefined();
      expect(screen.getByText("Payment Confirmed!")).toBeDefined();
    });
  });

  it("renders declined state when card confirmation fails with card_declined", async () => {
    mockConfirmCardPayment.mockResolvedValue({
      error: { code: "card_declined", decline_code: "generic_decline", message: "Your card was declined by bank." },
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    const form = screen.getByTestId("payment-form").querySelector("form");
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByTestId("state-declined")).toBeDefined();
      expect(screen.getByText("Your card was declined by bank.")).toBeDefined();
    });
  });

  it("renders requires_action state when 3D Secure authentication is needed", async () => {
    mockConfirmCardPayment.mockResolvedValue({
      error: { code: "authentication_required", message: "Authentication required by card issuer." },
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    const form = screen.getByTestId("payment-form").querySelector("form");
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByTestId("state-requires-action")).toBeDefined();
      expect(screen.getByText(/3D Secure/i)).toBeDefined();
    });
  });

  it("renders expired session state when session is expired on load", async () => {
    vi.spyOn(api, "getCheckoutSession").mockResolvedValue({
      checkout_id: "session-test-uuid",
      status: "expired",
      type: "MEAL_PLAN",
      type_label: "Weight Loss Meal Plan",
      price: 49.99,
      currency: "USD",
      details: {},
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByTestId("state-expired-session")).toBeDefined();
      expect(screen.getByText(/Checkout Session Expired/i)).toBeDefined();
    });
  });

  it("never calls confirmCheckoutSession unless stripe.confirmCardPayment returned a real succeeded paymentIntent", async () => {
    mockStripeInstance = null;
    const confirmSpy = vi.spyOn(api, "confirmCheckoutSession").mockResolvedValue({
      status: "success",
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    const form = screen.getByTestId("payment-form").querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("shows 'Card form unavailable, payments are not configured', disables Pay, and logs one console line (without key value) when publishable_key is malformed or missing", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const badKey = "sk_test_51WrongPrefixKeyShouldNeverBePrinted000001";
    vi.spyOn(api, "getCheckoutSession").mockResolvedValue({
      checkout_id: "session-test-uuid",
      client_secret: "pi_real_123_secret_abc",
      publishable_key: badKey,
      type: "MEAL_PLAN",
      type_label: "Weight Loss Meal Plan",
      price: 49.99,
      currency: "USD",
      details: {},
    });

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText(/Card form unavailable, payments are not configured/i)).toBeDefined();
    });

    const submitButton = screen.getByRole("button", { name: /Confirm Payment/i }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = warnSpy.mock.calls[0].join(" ");
    expect(loggedMessage).not.toContain(badKey);
  });

  it("shows 'Card form unavailable, payments are not configured' and disables Pay when CardElement does not mount within timeout", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockAutoReady = false;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    await act(async () => {
      vi.advanceTimersByTime(50);
    });
    await act(async () => {
      vi.advanceTimersByTime(4500);
    });

    expect(screen.getByText(/Card form unavailable, payments are not configured/i)).toBeDefined();
    const submitButton = screen.getByRole("button", { name: /Confirm Payment/i }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("maps PAYMENT_VERIFICATION_FAILED and amount/ownership mismatch errors to 'We could not verify this payment' and never shows raw server message or Payment Declined", async () => {
    mockConfirmCardPayment.mockResolvedValue({
      paymentIntent: { id: "pi_succeeded_999", status: "succeeded" },
    });

    const rawServerString = "Test payment tokens are not accepted in production mode.";
    const axiosErr = new AxiosError(
      "Request failed with status code 400",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          status: "error",
          code: "PAYMENT_VERIFICATION_FAILED",
          message: rawServerString,
        },
      }
    );
    vi.spyOn(api, "confirmCheckoutSession").mockRejectedValue(axiosErr);

    render(<SecurePayment />);

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeDefined();
    });

    const form = screen.getByTestId("payment-form").querySelector("form");
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByText("We could not verify this payment")).toBeDefined();
    });

    expect(screen.queryByText("Payment Declined")).toBeNull();
    expect(screen.queryByText(rawServerString)).toBeNull();
  });
});
