/**
 * @vitest-environment jsdom
 */
/* eslint-disable @next/next/no-img-element */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();

if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof globalThis.IntersectionObserver;
}

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/marketplace/7-clinical-keto",
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => <img alt={String(props.alt ?? "")} />,
}));

import * as api from "@/lib/api";
import SingleMarketPlacePlanComponent from "./SingleMarketPlacePlanComponent";
import LoginPage from "./auth/login";

const MOCK_PLAN: api.MarketplacePlanDetail = {
  id: 7,
  title: "Clinical Keto Protocol",
  description: "14-day ketogenic meal plan.",
  plan_type: "public-predefined",
  status: "approved",
  category: "predefined",
  price: 49.99,
  duration_days: 14,
  nutritionist_id: 2,
  nutritionist_username: "dr_smith",
  specialization_name: "Clinical Nutrition",
  country_name: "Algeria",
  cover_image_url: null,
  rating_avg: 4.8,
  free_consultations_per_week: 1,
  created_at: "2026-10-01T00:00:00Z",
  content_json: [],
};

describe("A1: Logged-out plan purchase prompt & safe login next redirect", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockSearchParams = new URLSearchParams();
    window.history.pushState({}, "", "/marketplace/7-clinical-keto");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows 'Log in to purchase this plan' with a Log in / Register button to /login?next=<path> and never shows 'No refresh token available'", async () => {
    vi.spyOn(api, "getMarketplacePlanPreview").mockResolvedValue(MOCK_PLAN);
    vi.spyOn(api, "getNutritionistProfile").mockResolvedValue({
      nutritionist_id: 2,
      username: "dr_smith",
      bio: "Clinical specialist",
      specialization_name: "Clinical Nutrition",
      country_name: "Algeria",
    } as unknown as api.MarketplaceNutritionistProfile);

    // Simulate createCheckoutSession failing with 401 when refresh returned "No refresh token available."
    const unauthorizedErr = Object.assign(new Error("No refresh token available."), {
      status: 401,
      code: "AUTH_REQUIRED",
      response: {
        status: 401,
        data: { status: "error", message: "No refresh token available." },
      },
    });
    vi.spyOn(api, "createCheckoutSession").mockRejectedValue(unauthorizedErr);

    render(<SingleMarketPlacePlanComponent slug="7-clinical-keto" />);

    const purchaseBtn = await screen.findByRole("button", { name: /Purchase Plan/i });
    fireEvent.click(purchaseBtn);

    await waitFor(() => {
      expect(screen.getByText(/Log in to purchase this plan/i)).toBeTruthy();
    });

    expect(screen.queryByText(/No refresh token available/i)).toBeNull();

    const loginRegisterLink = screen.getByRole("link", { name: /Log in \/ Register/i });
    expect(loginRegisterLink.getAttribute("href")).toBe(
      "/login?next=%2Fmarketplace%2F7-clinical-keto"
    );
  });

  it("returns user to valid relative next path after login, and rejects open-redirect next URLs", async () => {
    mockSearchParams = new URLSearchParams("next=/marketplace/7-clinical-keto");
    window.history.pushState({}, "", "/login?next=%2Fmarketplace%2F7-clinical-keto");

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: "success",
        data: {
          user: {
            id: 42,
            role: "client",
            username: "demo_client",
            email: "client@example.com",
          },
        },
      }),
    } as Response);

    const { unmount } = render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText("example@email.com"), {
      target: { value: "client@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("........"), {
      target: { value: "ValidPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign in/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/marketplace/7-clinical-keto");
    });

    unmount();
    mockPush.mockReset();

    // Now test malicious open-redirect next=//evil.com
    mockSearchParams = new URLSearchParams("next=//evil.com");
    window.history.pushState({}, "", "/login?next=//evil.com");

    render(<LoginPage />);
    fireEvent.change(screen.getByPlaceholderText("example@email.com"), {
      target: { value: "client@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("........"), {
      target: { value: "ValidPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign in/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/client");
    });
  });
});
