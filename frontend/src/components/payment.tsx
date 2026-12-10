"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import axios from "axios";
import { loadStripe, Stripe, StripeElements } from "@stripe/stripe-js";
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  Calendar,
  CheckCircle,
  CreditCard,
  Info,
  Landmark,
  Loader2,
  Lock,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import {
  CheckoutSessionSummary,
  confirmCheckoutSession,
  getCheckoutSession,
} from "@/lib/api";
import { formatPaymentAmount, parseCheckoutId } from "@/lib/payment";
import { BRAND_NAME } from "@/lib/brand";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const CARD_MOUNT_TIMEOUT_MS = 4000;

export function isValidPublishableKey(
  key: string | undefined | null,
): key is string {
  if (typeof key !== "string") return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes("*") || trimmed.length < 32) return false;
  return trimmed.startsWith("pk_test_") || trimmed.startsWith("pk_live_");
}

export type PaymentUiState =
  | "creating"
  | "ready"
  | "requires_action"
  | "processing"
  | "succeeded"
  | "declined"
  | "verification_failed"
  | "expired session"
  | "slot taken (auto-refund)"
  | "underpaid/review";

type SummaryState = {
  checkoutId: string;
  itemType: CheckoutSessionSummary["type"];
  title: string;
  provider: string;
  amount: number;
  currency: string;
  description: string;
  backHref: string;
  successHref: string;
  successCtaLabel: string;
  clientSecret: string | null;
  publishableKey?: string;
};

type CheckoutDetails = Record<string, unknown>;

function getDetailString(
  details: CheckoutDetails,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = details[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return null;
}

function getDetailNumber(
  details: CheckoutDetails,
  keys: string[],
): number | null {
  for (const key of keys) {
    const value = details[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

function buildSummaryFromCheckout(
  checkoutId: string,
  checkout: CheckoutSessionSummary,
): SummaryState {
  const details = checkout.details ?? {};

  if (checkout.type === "MEAL_PLAN") {
    const durationDays = getDetailNumber(details, ["duration_days"]);
    return {
      checkoutId,
      itemType: checkout.type,
      title:
        getDetailString(details, ["plan_title", "title"]) ??
        checkout.type_label,
      provider:
        getDetailString(details, [
          "nutritionist",
          "nutritionist_username",
          "provider",
        ]) ?? "Nutritionist",
      amount: checkout.price,
      currency: checkout.currency,
      description: durationDays
        ? `${durationDays}-day nutritionist-designed meal plan.`
        : "Nutritionist-designed meal plan purchase.",
      backHref: "/marketplace",
      successHref: "/client/meal-plans",
      successCtaLabel: "Go to My Meal Plans",
      clientSecret: checkout.client_secret ?? null,
      publishableKey: checkout.publishable_key,
    };
  }

  if (checkout.type === "CONSULTATION") {
    const appointmentDate = getDetailString(details, ["appointment_date"]);
    const startTime = getDetailString(details, ["start_time"]);
    const endTime = getDetailString(details, ["end_time"]);
    const consultationType = getDetailString(details, ["consultation_type"]);
    const nutritionistId =
      getDetailString(details, ["nutritionist_id"]) ??
      getDetailNumber(details, ["nutritionist_id"])?.toString() ??
      null;

    return {
      checkoutId,
      itemType: checkout.type,
      title:
        consultationType === "plan_included"
          ? "Consultation + Plan"
          : checkout.type_label || "Consultation",
      provider:
        getDetailString(details, [
          "nutritionist_name",
          "nutritionist",
          "nutritionist_username",
          "provider",
        ]) ?? "Nutritionist",
      amount: checkout.price,
      currency: checkout.currency,
      description:
        appointmentDate && startTime && endTime
          ? `Scheduled for ${appointmentDate} from ${startTime} to ${endTime}.`
          : "Private nutrition consultation checkout.",
      backHref: nutritionistId
        ? `/consultations/schedule?id=${nutritionistId}`
        : "/consultations/nutritionists",
      successHref: "/client/consultations",
      successCtaLabel: "View My Consultations",
      clientSecret: checkout.client_secret ?? null,
      publishableKey: checkout.publishable_key,
    };
  }

  const planType = getDetailString(details, ["plan_type", "subscription_plan"]);
  return {
    checkoutId,
    itemType: checkout.type,
    title:
      planType === "yearly"
        ? "Yearly Pro"
        : planType === "monthly"
          ? "Monthly Pro"
          : checkout.type_label,
    provider: `${BRAND_NAME} Pro`,
    amount: checkout.price,
    currency: checkout.currency,
    description:
      planType === "yearly"
        ? "Annual Pro access billed once per year."
        : "Monthly Pro access billed once per month.",
    backHref: "/subscription",
    successHref: "/client/subscription",
    successCtaLabel: "Manage Subscription",
    clientSecret: checkout.client_secret ?? null,
    publishableKey: checkout.publishable_key,
  };
}

function formatCheckoutAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return formatPaymentAmount(amount);
  }
}

function getAxiosErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;

    const errors = error.response?.data?.errors;
    if (errors && typeof errors === "object") {
      const firstError = Object.values(errors)
        .flat()
        .find((value) => typeof value === "string");
      if (typeof firstError === "string") return firstError;
    }
  }
  return "We couldn't complete this payment. Please try again.";
}

function getWhatHappensNext(
  itemType: CheckoutSessionSummary["type"] | null,
  provider: string,
) {
  if (!itemType) return [];

  if (itemType === "MEAL_PLAN") {
    return [
      {
        icon: CheckCircle,
        title: "Plan Activated",
        body: "Your purchased plan is added to your client meal plans immediately after confirmation.",
      },
      {
        icon: Bell,
        title: "Nutritionist Notified",
        body: `${provider} is notified so they can follow up with any included consultations.`,
      },
      {
        icon: Calendar,
        title: "Access Starts Now",
        body: "Review the full day-by-day meal schedule right away in your dashboard.",
      },
    ];
  }

  if (itemType === "CONSULTATION") {
    return [
      {
        icon: CheckCircle,
        title: "Booking Confirmed",
        body: "Your selected time slot is reserved as soon as payment succeeds.",
      },
      {
        icon: Bell,
        title: "Nutritionist Notified",
        body: `${provider} receives your scheduled consultation immediately.`,
      },
      {
        icon: Calendar,
        title: "Session Ready",
        body: "Your appointment and video link appear in your Client Consultations page.",
      },
    ];
  }

  return [
    {
      icon: CheckCircle,
      title: `${BRAND_NAME} Pro Activated`,
      body: "AI meal photo calorie estimation unlocks immediately upon confirmation.",
    },
    {
      icon: Bell,
      title: "Receipt Recorded",
      body: "A downloadable receipt is stored inside your Client Invoices history.",
    },
    {
      icon: Calendar,
      title: "Billing Cycle Updated",
      body: "Your active Pro period reflects the monthly or annual plan selected.",
    },
  ];
}

interface PaymentFormSharedProps {
  summary: SummaryState;
  checkoutId: string;
  backHref: string;
  uiState: PaymentUiState;
  setUiState: (state: PaymentUiState) => void;
  statusMessage: string | null;
  setStatusMessage: (msg: string | null) => void;
  stripeUnavailable: boolean;
  markStripeUnavailable: (reason: string) => void;
}

interface PaymentFormViewProps extends PaymentFormSharedProps {
  stripe: Stripe | null;
  elements: StripeElements | null;
  canMountCardElement: boolean;
}

function PaymentFormView({
  summary,
  checkoutId,
  backHref,
  uiState,
  setUiState,
  statusMessage,
  setStatusMessage,
  stripeUnavailable,
  markStripeUnavailable,
  stripe,
  elements,
  canMountCardElement,
}: PaymentFormViewProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();

  const [cardholderName, setCardholderName] = useState("");
  const [cardError, setCardError] = useState<string | null>(null);
  const [confirmedIntentId, setConfirmedIntentId] = useState<string | null>(
    null,
  );
  const [cardMounted, setCardMounted] = useState(false);

  const cardElementOptions = useMemo(() => {
    const isLight = resolvedTheme === "light";
    return {
      style: {
        base: {
          color: isLight ? "#0f172a" : "#f1f5f9",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSmoothing: "antialiased",
          fontSize: "16px",
          "::placeholder": {
            color: isLight ? "#64748b" : "#94a3b8",
          },
        },
        invalid: {
          color: "#ef4444",
          iconColor: "#ef4444",
        },
      },
    };
  }, [resolvedTheme]);

  const handleCardReady = useCallback(() => {
    setCardMounted(true);
  }, []);

  useEffect(() => {
    if (stripeUnavailable || cardMounted || !canMountCardElement) return;
    const timer = setTimeout(() => {
      markStripeUnavailable("CardElement did not mount within timeout.");
    }, CARD_MOUNT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [stripeUnavailable, cardMounted, canMountCardElement, markStripeUnavailable]);

  const confirmLabel = `Confirm Payment - ${formatCheckoutAmount(summary.amount, summary.currency)}`;
  const isSubmitting = uiState === "processing";
  const isPayDisabled =
    isSubmitting || stripeUnavailable || !stripe || !elements || !cardMounted;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!checkoutId || !summary || isSubmitting || uiState === "succeeded")
      return;

    if (stripeUnavailable || !stripe || !elements) {
      markStripeUnavailable("Stripe Elements unavailable on submit.");
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      markStripeUnavailable("CardElement instance missing on submit.");
      return;
    }

    if (!summary.clientSecret) {
      setUiState("verification_failed");
      setStatusMessage("We could not verify this payment");
      return;
    }

    setUiState("processing");
    setStatusMessage(null);
    setCardError(null);

    const { error: confirmError, paymentIntent } =
      await stripe.confirmCardPayment(summary.clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: cardholderName.trim() || undefined,
          },
        },
      });

    if (confirmError) {
      if (confirmError.code === "authentication_required") {
        setUiState("requires_action");
        setStatusMessage(
          confirmError.message ||
            "Additional authentication required (3D Secure).",
        );
      } else if (
        confirmError.code === "card_declined" ||
        Boolean((confirmError as { decline_code?: string }).decline_code) ||
        confirmError.type === "card_error"
      ) {
        setUiState("declined");
        setStatusMessage(
          confirmError.message ||
            "Your card was declined. Please try another card.",
        );
      } else {
        setUiState("verification_failed");
        setStatusMessage("We could not verify this payment");
      }
      return;
    }

    if (!paymentIntent) {
      setUiState("verification_failed");
      setStatusMessage("We could not verify this payment");
      return;
    }

    if (paymentIntent.status === "requires_action") {
      setUiState("requires_action");
      setStatusMessage(
        "Additional 3D Secure authentication required by your bank.",
      );
      return;
    }

    if (paymentIntent.status !== "succeeded" || !paymentIntent.id) {
      setUiState("declined");
      setStatusMessage(
        "Your card was declined. Please verify your card details or try another card.",
      );
      return;
    }

    const paymentIntentId = paymentIntent.id;

    try {
      const response = await confirmCheckoutSession(checkoutId, {
        payment_intent_id: paymentIntentId,
      });

      const resData =
        (response as { data?: { status?: string }; status?: string }).data ||
        response;
      if (resData?.status === "needs_review") {
        setUiState("underpaid/review");
        setStatusMessage(
          "Payment received but requires review due to amount discrepancy.",
        );
      } else {
        setConfirmedIntentId(paymentIntentId);
        setUiState("succeeded");
        setStatusMessage(
          "Payment confirmed successfully. Your access is now active.",
        );
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const respStatus = error.response?.status;
        const respData = error.response?.data;
        const code = respData?.code;
        const msg = respData?.message;

        if (respStatus === 410 || code === "SESSION_EXPIRED") {
          setUiState("expired session");
          setStatusMessage(
            msg || "Checkout session has expired. Please start again.",
          );
        } else if (
          respStatus === 409 &&
          (respData?.status === "conflict_refunded" ||
            code === "SLOT_CONFLICT_REFUNDED" ||
            code === "SLOT_ALREADY_BOOKED" ||
            code === "SLOT_UNAVAILABLE")
        ) {
          setUiState("slot taken (auto-refund)");
          setStatusMessage(
            msg ||
              "Consultation slot was taken before confirmation. Your payment was automatically refunded.",
          );
        } else if (
          code === "PAYMENT_UNDERPAID" ||
          code === "PAYMENT_UNDER_REVIEW" ||
          respData?.status === "needs_review"
        ) {
          setUiState("underpaid/review");
          setStatusMessage(
            msg ||
              "Payment amount discrepancy detected. Flagged for administrative review.",
          );
        } else if (code === "card_declined" || Boolean(respData?.decline_code)) {
          setUiState("declined");
          setStatusMessage(
            "Your card was declined. Please verify your card details or try another card.",
          );
        } else {
          setUiState("verification_failed");
          setStatusMessage("We could not verify this payment");
        }
      } else {
        setUiState("verification_failed");
        setStatusMessage("We could not verify this payment");
      }
    }
  };

  return (
    <div
      className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
      data-testid="payment-form"
    >
      <div className="mb-7 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 className="text-xl font-bold text-card-foreground sm:text-2xl">
            Payment Details
          </h2>
        </div>
        <div className="flex gap-2 text-muted-foreground" aria-hidden="true">
          <CreditCard className="h-5 w-5" />
          <Landmark className="h-5 w-5" />
        </div>
      </div>

      {stripeUnavailable ? (
        <div
          data-testid="state-card-unavailable"
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-bg p-4 text-sm text-warning-foreground"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Card form unavailable, payments are not configured
            </p>
            <p className="mt-1 text-xs opacity-90">
              The secure card entry form could not be loaded. Please try again
              later or contact support.
            </p>
          </div>
        </div>
      ) : null}

      {uiState === "processing" ? (
        <div
          data-testid="state-processing"
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/10 p-4 text-sm text-foreground"
        >
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand" />
          <div>
            <p className="font-semibold">Processing Payment...</p>
            <p className="text-xs text-muted-foreground">
              Confirming your payment with Stripe and activating your order.
            </p>
          </div>
        </div>
      ) : null}

      {uiState === "requires_action" ? (
        <div
          data-testid="state-requires-action"
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-bg p-4 text-sm text-warning-foreground"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Additional Authentication Required (3D Secure)
            </p>
            <p className="mt-1 text-xs">
              {statusMessage ||
                "Your card issuer requires identity verification. Please complete the on-screen 3DS prompt to finish payment."}
            </p>
          </div>
        </div>
      ) : null}

      {uiState === "declined" ? (
        <div
          data-testid="state-declined"
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Payment Declined</p>
            <p className="mt-1 text-xs">
              {statusMessage ||
                "Your card was declined. Please verify your card details or try another card."}
            </p>
            <button
              type="button"
              onClick={() => {
                setUiState("ready");
                setStatusMessage(null);
              }}
              className="mt-2.5 text-xs font-semibold underline hover:no-underline"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : null}

      {uiState === "verification_failed" ? (
        <div
          data-testid="state-verification-failed"
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">
              {statusMessage || "We could not verify this payment"}
            </p>
            <p className="mt-1 text-xs">
              Please refresh the page or start a new checkout session if the
              issue persists.
            </p>
            <button
              type="button"
              onClick={() => {
                setUiState("ready");
                setStatusMessage(null);
              }}
              className="mt-2.5 text-xs font-semibold underline hover:no-underline"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : null}

      {uiState === "expired session" ? (
        <div
          data-testid="state-expired-session"
          className="mb-6 flex flex-col items-center gap-3 rounded-xl border border-warning/30 bg-warning-bg p-6 text-center"
        >
          <AlertCircle className="h-8 w-8 text-warning" aria-hidden="true" />
          <h3 className="text-lg font-bold text-foreground">
            Checkout Session Expired
          </h3>
          <p className="max-w-md text-sm text-muted-foreground">
            {statusMessage ||
              "The checkout window has lapsed. Please start a new checkout session."}
          </p>
          <Button asChild className="mt-2">
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Start New Checkout
            </Link>
          </Button>
        </div>
      ) : null}

      {uiState === "slot taken (auto-refund)" ? (
        <div
          data-testid="state-slot-taken"
          className="mb-6 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center"
        >
          <AlertTriangle
            className="h-8 w-8 text-destructive"
            aria-hidden="true"
          />
          <h3 className="text-lg font-bold text-foreground">
            Slot No Longer Available — Refund Issued
          </h3>
          <p className="max-w-md text-sm text-muted-foreground">
            {statusMessage ||
              "Another client booked this consultation slot before completion. Your payment was automatically refunded by Stripe."}
          </p>
          <Button asChild className="mt-2">
            <Link href="/consultations/nutritionists">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Choose Another Slot
            </Link>
          </Button>
        </div>
      ) : null}

      {uiState === "underpaid/review" ? (
        <div
          data-testid="state-underpaid-review"
          className="mb-6 flex flex-col items-center gap-3 rounded-xl border border-warning/30 bg-warning-bg p-6 text-center"
        >
          <Info className="h-8 w-8 text-warning" aria-hidden="true" />
          <h3 className="text-lg font-bold text-foreground">
            Payment Under Administrative Review
          </h3>
          <p className="max-w-md text-sm text-muted-foreground">
            {statusMessage ||
              "Your payment was recorded and is being verified by our billing team."}
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            Order Reference: {checkoutId}
          </p>
          <Button asChild className="mt-2">
            <Link href={summary.successHref}>Return to Dashboard</Link>
          </Button>
        </div>
      ) : null}

      {uiState === "succeeded" ? (
        <div
          data-testid="state-succeeded"
          className="mb-6 flex flex-col gap-4 rounded-xl border border-success/30 bg-success-bg p-6 text-sm text-foreground"
        >
          <div className="flex items-start gap-3">
            <CheckCircle
              className="mt-0.5 h-6 w-6 shrink-0 text-success"
              aria-hidden="true"
            />
            <div>
              <p className="text-lg font-bold text-foreground">
                Payment Confirmed!
              </p>
              <p className="mt-1 text-muted-foreground">
                {statusMessage ||
                  "Your payment was verified and your access is now active."}
              </p>
              {confirmedIntentId ? (
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  Payment Reference: {confirmedIntentId}
                </p>
              ) : null}
            </div>
          </div>
          <div>
            <Button
              type="button"
              onClick={() => router.push(summary.successHref)}
            >
              {summary.successCtaLabel}
            </Button>
          </div>
        </div>
      ) : null}

      {uiState !== "succeeded" &&
      uiState !== "expired session" &&
      uiState !== "slot taken (auto-refund)" &&
      uiState !== "underpaid/review" ? (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label
              className="block text-sm font-semibold text-foreground"
              htmlFor="cardholderName"
            >
              Cardholder Name
            </label>
            <Input
              id="cardholderName"
              placeholder="Name as it appears on card"
              type="text"
              autoComplete="cc-name"
              value={cardholderName}
              onChange={(event) => setCardholderName(event.target.value)}
              disabled={isSubmitting || stripeUnavailable}
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-foreground">
              Card Information
            </span>
            <div className="w-full rounded-lg border border-input bg-background px-3.5 py-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-ring/40">
              {!stripeUnavailable && canMountCardElement ? (
                <CardElement
                  options={cardElementOptions}
                  onReady={handleCardReady}
                  onChange={(event) => {
                    setCardError(event.error ? event.error.message : null);
                  }}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Card input unavailable
                </p>
              )}
            </div>
            {cardError ? (
              <p role="alert" className="text-xs text-destructive">
                {cardError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(backHref)}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Go Back
            </Button>
            <Button
              type="submit"
              disabled={isPayDisabled}
              isLoading={isSubmitting}
              className="w-full sm:w-auto"
            >
              {!isSubmitting ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : null}
              {isSubmitting ? "Processing Payment..." : confirmLabel}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function StripeConnectedPaymentForm(props: PaymentFormSharedProps) {
  const stripe = useStripe();
  const elements = useElements();
  return (
    <PaymentFormView
      {...props}
      stripe={stripe}
      elements={elements}
      canMountCardElement={true}
    />
  );
}

export default function SecurePayment() {
  const searchParams = useSearchParams();
  const checkoutId = useMemo(
    () => parseCheckoutId(searchParams),
    [searchParams],
  );
  const [summary, setSummary] = useState<SummaryState | null>(null);
  const [uiState, setUiState] = useState<PaymentUiState>("creating");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [stripeUnavailable, setStripeUnavailable] = useState(false);
  const hasLoggedUnavailableRef = useRef(false);

  const markStripeUnavailable = useCallback((reason: string) => {
    setStripeUnavailable(true);
    if (!hasLoggedUnavailableRef.current) {
      hasLoggedUnavailableRef.current = true;
      console.warn(
        `[Payment] Card form unavailable, payments are not configured (${reason})`,
      );
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadContext = async () => {
      if (!checkoutId) {
        setSummary(null);
        setUiState("declined");
        setStatusMessage(
          "This payment link is invalid or missing its checkout ID.",
        );
        return;
      }

      setUiState("creating");
      setStatusMessage(null);
      setStripeUnavailable(false);
      hasLoggedUnavailableRef.current = false;

      try {
        const checkout = await getCheckoutSession(checkoutId);
        if (!isActive) return;

        if (checkout.status === "expired") {
          setUiState("expired session");
          setStatusMessage(
            "This checkout session has expired. Please start again.",
          );
          return;
        }

        const builtSummary = buildSummaryFromCheckout(checkoutId, checkout);
        setSummary(builtSummary);
        if (!isValidPublishableKey(builtSummary.publishableKey)) {
          markStripeUnavailable("publishable key missing or malformed.");
        }
        setUiState("ready");
      } catch (error: unknown) {
        if (!isActive) return;
        setSummary(null);

        if (
          axios.isAxiosError(error) &&
          (error.response?.status === 410 ||
            error.response?.data?.code === "SESSION_EXPIRED")
        ) {
          setUiState("expired session");
          setStatusMessage(
            error.response?.data?.message ||
              "This checkout session has expired.",
          );
        } else {
          setUiState("declined");
          setStatusMessage(getAxiosErrorMessage(error));
        }
      }
    };

    void loadContext();

    return () => {
      isActive = false;
    };
  }, [checkoutId, markStripeUnavailable]);

  const activePublishableKey = summary?.publishableKey;
  const stripePromise = useMemo<Promise<Stripe | null> | null>(() => {
    if (!isValidPublishableKey(activePublishableKey)) {
      return null;
    }
    return loadStripe(activePublishableKey).catch(() => null);
  }, [activePublishableKey]);

  useEffect(() => {
    if (!stripePromise) return;
    let active = true;
    stripePromise
      .then((instance) => {
        if (active && !instance) {
          markStripeUnavailable("loadStripe resolved to null.");
        }
      })
      .catch(() => {
        if (active) {
          markStripeUnavailable("loadStripe rejected.");
        }
      });
    return () => {
      active = false;
    };
  }, [stripePromise, markStripeUnavailable]);

  const backHref = summary?.backHref ?? "/marketplace";
  const nextSteps = useMemo(
    () =>
      getWhatHappensNext(
        summary?.itemType ?? null,
        summary?.provider || "your provider",
      ),
    [summary?.itemType, summary?.provider],
  );

  if (uiState === "creating") {
    return (
      <div
        className="mx-auto w-full max-w-6xl px-6 pt-28 pb-20"
        data-testid="state-creating"
      >
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="text-sm text-muted-foreground">
            Initializing secure checkout session...
          </p>
        </div>
      </div>
    );
  }

  if (!checkoutId || (!summary && uiState !== "expired session")) {
    return (
      <div className="mx-auto w-full max-w-xl px-6 pt-32 pb-20">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-4">
          <AlertCircle
            className="mx-auto h-10 w-10 text-destructive"
            aria-hidden="true"
          />
          <h1 className="font-display text-2xl font-bold text-card-foreground">
            Payment unavailable
          </h1>
          <p className="text-sm text-muted-foreground">
            {statusMessage ||
              "This payment link is invalid or missing its checkout ID."}
          </p>
          <Button asChild className="mt-2">
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go Back
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 text-foreground">
      <div className="mb-10 max-w-2xl space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          {BRAND_NAME} Checkout
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Secure Payment
        </h1>
        <p className="text-base text-muted-foreground">
          Complete your purchase securely. Card details are encrypted directly
          by Stripe and never stored on {BRAND_NAME} servers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Order Summary & Next Steps */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {summary ? (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-2.5 border-b border-border pb-4">
                <Receipt className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="text-xl font-bold text-card-foreground">
                  Order Summary
                </h2>
              </div>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Product
                  </dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {summary.title}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Provider
                  </dt>
                  <dd className="mt-0.5 text-foreground">{summary.provider}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Details
                  </dt>
                  <dd className="mt-0.5 text-muted-foreground">
                    {summary.description}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-border pt-4">
                  <dt className="text-sm font-semibold text-foreground">
                    Total Due
                  </dt>
                  <dd className="font-display text-2xl font-bold tabular-nums text-brand">
                    {formatCheckoutAmount(summary.amount, summary.currency)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {summary ? (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2.5">
                <Info className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="text-lg font-bold text-card-foreground">
                  What Happens Next
                </h2>
              </div>
              <ul className="space-y-4">
                {nextSteps.map((step) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <step.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-foreground">
                        {step.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {step.body}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Right: Payment Form + Security Guarantees */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {summary && stripePromise ? (
            <Elements stripe={stripePromise}>
              <StripeConnectedPaymentForm
                summary={summary}
                checkoutId={checkoutId}
                backHref={backHref}
                uiState={uiState}
                setUiState={setUiState}
                statusMessage={statusMessage}
                setStatusMessage={setStatusMessage}
                stripeUnavailable={stripeUnavailable}
                markStripeUnavailable={markStripeUnavailable}
              />
            </Elements>
          ) : summary ? (
            <PaymentFormView
              summary={summary}
              checkoutId={checkoutId}
              backHref={backHref}
              uiState={uiState}
              setUiState={setUiState}
              statusMessage={statusMessage}
              setStatusMessage={setStatusMessage}
              stripeUnavailable={true}
              markStripeUnavailable={markStripeUnavailable}
              stripe={null}
              elements={null}
              canMountCardElement={false}
            />
          ) : (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              {uiState === "expired session" ? (
                <div
                  data-testid="state-expired-session"
                  className="flex flex-col items-center gap-3 rounded-xl border border-warning/30 bg-warning-bg p-6 text-center"
                >
                  <AlertCircle
                    className="h-8 w-8 text-warning"
                    aria-hidden="true"
                  />
                  <h3 className="text-lg font-bold text-foreground">
                    Checkout Session Expired
                  </h3>
                  <p className="max-w-md text-sm text-muted-foreground">
                    {statusMessage ||
                      "The checkout window has lapsed. Please start a new checkout session."}
                  </p>
                  <Button asChild className="mt-2">
                    <Link href={backHref}>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Start New Checkout
                    </Link>
                  </Button>
                </div>
              ) : null}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col items-center rounded-xl border border-border bg-muted/40 p-4 text-center">
              <ShieldCheck
                className="mb-1.5 h-5 w-5 text-brand"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-foreground">
                Encrypted Checkout
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                Processed securely by Stripe
              </span>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-border bg-muted/40 p-4 text-center">
              <BadgeCheck
                className="mb-1.5 h-5 w-5 text-brand"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-foreground">
                Verified Totals
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                Locked to your order quote
              </span>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-border bg-muted/40 p-4 text-center">
              <Receipt
                className="mb-1.5 h-5 w-5 text-brand"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-foreground">
                Instant Receipt
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                Saved to your invoice history
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
