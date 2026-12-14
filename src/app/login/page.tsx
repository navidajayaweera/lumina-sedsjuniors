"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { useLumina } from "@/lib/data/store";
import { sanitizeRedirectPath } from "@/lib/env";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading } = useLumina();

  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/submit");
  const callbackError = searchParams.get("error");

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(safeNext);
    }
  }, [authLoading, user, router, safeNext]);

  return (
    <div className="relative -mt-20 pb-20 pt-32 sm:-mt-24 sm:pt-36">
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-55"
      />
      <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
        {callbackError && (
          <div className="mx-auto mb-4 max-w-md rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-center text-xs text-rose-200">
            Authentication link expired or invalid. Please sign in again.
          </div>
        )}
        <AuthPanel
          redirectTo={safeNext}
          onAuthenticated={() => router.replace(safeNext)}
        />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-28 text-center text-sm text-slate-400">
          Loading sign-in portal...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
