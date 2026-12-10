import "./globals.css";
import type { Metadata } from "next";
import { Syne, Space_Grotesk } from "next/font/google";
import { bootstrapLookups } from "@/lib/lookups";
import { FloatingChatbot } from "@/components/dashboard/shared/FloatingChatbot";
import { ChatbotProvider } from "@/context/ChatbotContext";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import SmoothScrolling from "@/components/SmoothScrolling";
import { MotionProvider } from "@/components/MotionProvider";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    template: `%s | ${BRAND_NAME}`,
  },
  description:
    "SVMB helps you track nutrition with AI meal analysis, follow personalized meal plans, and connect with certified nutritionists.",
};

// Bootstrap lookup data on server startup
bootstrapLookups().catch((err) =>
  console.error("Failed to bootstrap lookups:", err),
);

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`min-h-dvh ${syne.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-dvh flex flex-col">
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          themes={["light", "dark", "special"]}
          enableSystem
          disableTransitionOnChange
        >
          <MotionProvider>
            <ChatbotProvider>
              <SmoothScrolling>
                <div className="flex min-h-dvh flex-col flex-grow">
                  {children}
                </div>
              </SmoothScrolling>
              <FloatingChatbot />
              <Toaster richColors closeButton position="bottom-right" />
            </ChatbotProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
