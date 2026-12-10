import type { Metadata } from "next";
import { Suspense } from "react";
import Login from "@/components/auth/login";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your SVMB account.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}
