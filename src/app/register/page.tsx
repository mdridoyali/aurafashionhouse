"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck, RefreshCw, Send } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { useStore } from "@/components/providers/StoreProviders";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuthAndCart, toast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isFirebaseClientConfigured()) {
      setError("Authentication is not configured yet.");
      return;
    }
    setLoading(true);
    try {
      const auth = getFirebaseClientAuth();
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });

      let sentOk = true;
      try {
        await sendEmailVerification(cred.user);
      } catch {
        sentOk = false;
      }

      const idToken = await cred.user.getIdToken(true);
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Registration failed.");

      await refreshAuthAndCart();
      setVerificationSent(true);
      if (sentOk) {
        toast("Account created! Verification email sent — check your inbox.");
      } else {
        toast("Account created! Click Resend Verification Email below.", "warning");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const auth = getFirebaseClientAuth();
      await auth.authStateReady();
      if (!auth.currentUser) {
        toast("Please sign in to resend verification link.", "error");
        return;
      }
      await sendEmailVerification(auth.currentUser);
      toast(`Verification email resent to ${email}!`);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Please wait a moment before resending.",
        "error"
      );
    } finally {
      setResending(false);
    }
  };

  const handleConfirmVerified = async () => {
    setChecking(true);
    try {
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
          await refreshAuthAndCart();
          toast("Email verified! Welcome to AURA.");
          router.push("/account");
          router.refresh();
          return;
        }
      }
      const res = await fetch("/api/auth/session", { method: "PATCH", cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.data?.user?.emailVerified) {
        await refreshAuthAndCart();
        toast("Email verified! Welcome to AURA.");
        router.push("/account");
        router.refresh();
        return;
      }
      toast(
        "Email is still unverified. Click the link in your inbox (or spam folder) first.",
        "warning"
      );
    } finally {
      setChecking(false);
    }
  };

  if (verificationSent) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="border border-neutral-200 rounded-2xl p-6 sm:p-8 bg-white shadow-sm space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-[#c2410c] flex items-center justify-center mx-auto">
            <MailCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              One Final Step
            </p>
            <h1 className="text-2xl font-bold mt-1">Verify Your Email</h1>
            <p className="text-sm text-neutral-600 mt-2">
              We sent a verification link to <strong>{email}</strong>. Click the link in your
              inbox (and check spam) to activate ordering on your account.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleConfirmVerified()}
              className="w-full py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
              {checking ? "Checking Verification..." : "I've Verified — Continue"}
            </button>

            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResend()}
              className="w-full py-2.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {resending ? "Resending..." : "Resend Verification Email"}
            </button>
          </div>

          <p className="text-xs text-neutral-500 pt-1">
            You can browse the store now, and verify before placing an order.{" "}
            <Link href="/account" className="text-[#c2410c] font-semibold hover:underline">
              Go to My Account →
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="border border-neutral-200 rounded-2xl p-6 sm:p-8 bg-white shadow-sm space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">AURA Fashion House</p>
          <h1 className="text-2xl font-bold mt-1">Create Account</h1>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Md. Arif Rahman"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-neutral-600">
          Already have an account?{" "}
          <Link href="/login" className="text-[#c2410c] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
