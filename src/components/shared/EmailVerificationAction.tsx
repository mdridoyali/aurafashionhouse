"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck, RefreshCw, Send } from "lucide-react";
import { sendEmailVerification } from "firebase/auth";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { useStore } from "@/components/providers/StoreProviders";

export function EmailVerificationAction({
  email,
  onVerified,
  compact = false,
}: {
  email: string;
  onVerified?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const { refreshAuthAndCart, toast } = useStore();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [needsRelogin, setNeedsRelogin] = useState(false);

  const handleSend = async () => {
    if (!isFirebaseClientConfigured()) {
      toast("Firebase client auth is not configured.", "error");
      return;
    }
    setSending(true);
    setNeedsRelogin(false);
    try {
      const auth = getFirebaseClientAuth();
      await auth.authStateReady();
      if (!auth.currentUser) {
        setNeedsRelogin(true);
        toast("Please sign in again to resend the verification email.", "info");
        return;
      }
      await sendEmailVerification(auth.currentUser);
      toast(`Verification email sent to ${email}. Please check inbox & spam!`);
    } catch (err) {
      toast(
        err instanceof Error
          ? err.message
          : "Could not send verification email right now. Try again shortly.",
        "error"
      );
    } finally {
      setSending(false);
    }
  };

  const handleCheckVerified = async () => {
    setChecking(true);
    try {
      if (isFirebaseClientConfigured()) {
        const auth = getFirebaseClientAuth();
        await auth.authStateReady();
        if (auth.currentUser) {
          await auth.currentUser.reload();
          if (auth.currentUser.emailVerified) {
            const idToken = await auth.currentUser.getIdToken(true);
            await fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ idToken }),
            });
          }
        }
      }

      const res = await fetch("/api/auth/session", { method: "PATCH", cache: "no-store" });
      const json = await res.json();
      await refreshAuthAndCart();
      router.refresh();

      if (res.ok && json.data?.user?.emailVerified) {
        toast("Email verified successfully! You can now place your order.");
        onVerified?.();
      } else {
        toast(
          "Your email is not verified yet. Please open the verification link in your inbox.",
          "warning"
        );
      }
    } catch {
      toast("Could not check verification status.", "error");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-amber-300 bg-amber-50/90 text-amber-950 ${
        compact ? "p-4 space-y-2.5" : "p-5 space-y-3"
      }`}
    >
      <div className="flex items-start gap-3">
        <MailCheck className="w-5 h-5 text-[#c2410c] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold">Email Verification Required</p>
          <p className="text-amber-900/90">
            Your account (<span className="font-semibold">{email}</span>) is not verified yet.
            Please verify your email to unlock ordering.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          disabled={sending}
          onClick={() => void handleSend()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? "Sending..." : "Send Verification Email"}
        </button>

        <button
          type="button"
          disabled={checking}
          onClick={() => void handleCheckVerified()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-amber-300 hover:bg-amber-100/70 text-amber-950 text-xs font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
          {checking ? "Checking..." : "I've Verified — Refresh Status"}
        </button>

        {needsRelogin && (
          <Link
            href="/login?next=/checkout"
            className="text-xs font-semibold text-[#c2410c] underline"
          >
            Sign in again to resend
          </Link>
        )}
      </div>
    </div>
  );
}
