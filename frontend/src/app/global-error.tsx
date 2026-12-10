"use client";

import * as React from "react";
import { BRAND_NAME } from "@/lib/brand";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(`[${BRAND_NAME}] Global error:`, error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          backgroundColor: "#f8fafc",
          color: "#0f172a",
          padding: "24px",
        }}
      >
        <main
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "16px",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#047857",
              margin: "0 0 8px",
            }}
          >
            {BRAND_NAME}
          </p>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: "0 0 12px" }}>
            Unexpected application error
          </h1>
          <p style={{ fontSize: "14px", color: "#475569", margin: "0 0 24px" }}>
            We hit a problem rendering this view. Please reload to continue.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              backgroundColor: "#047857",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload page
          </button>
        </main>
      </body>
    </html>
  );
}
