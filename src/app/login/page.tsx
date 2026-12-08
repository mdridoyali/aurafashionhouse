"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
} from "firebase/auth";
import { getFirebaseClientAuth, googleAuthProvider, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { useStore } from "@/components/providers/StoreProviders";

import { AuthShell, PasswordField } from "@/components/auth/AuthShell";
import { authMessage, exchangeFirebaseSession, safeNext } from "@/lib/auth/client-session";
import type { User } from "firebase/auth";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextPath = safeNext(sp.get("next"));
  const { refreshAuthAndCart, toast } = useStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);

  const exchangeSession = async (user: User) => {
    const session = await exchangeFirebaseSession(user);
    await refreshAuthAndCart();
    toast("Welcome back to AURA!");
    router.replace(nextPath ?? (session.role === "admin" || session.role === "moderator" ? "/dashboard" : "/account"));
    router.refresh();
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNeedsVerify(false);

    if (!isFirebaseClientConfigured()) {
      setError("Authentication is not configured yet. Please check environment settings.");
      return;
    }

    setLoading(true);
    try {
      const auth = getFirebaseClientAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setNeedsVerify(true);
      }
      await exchangeSession(cred.user);
    } catch (err) {
      setError(authMessage(err, "Could not sign in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    if (!isFirebaseClientConfigured()) {
      setError("Authentication is not configured yet.");
      return;
    }
    setLoading(true);
    try {
      const auth = getFirebaseClientAuth();
      const cred = await signInWithPopup(auth, googleAuthProvider);
      await exchangeSession(cred.user);
    } catch (err) {
      setError(authMessage(err, "Google sign-in failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const auth = getFirebaseClientAuth();
      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
        toast("Verification email sent!");
      }
    } catch {
      toast("Could not resend verification email right now.", "error");
    }
  };

  return (
    <AuthShell loading={loading ? "Signing you in…" : undefined}>
      <div className="space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">AURA Fashion House</p>
          <h1 className="text-3xl font-bold mt-2">Sign In</h1>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {needsVerify && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center justify-between gap-2">
            <span>Your email is not verified yet.</span>
            <button
              type="button"
              onClick={handleResendVerification}
              className="underline font-semibold shrink-0"
            >
              Resend link
            </button>
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-neutral-700 mb-1">Email</label>
            <input
              id="email"
              name="email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-700/30"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="password" className="text-xs font-medium text-neutral-700">Password</label>
              <Link href="/forgot-password" className="text-xs text-[#c2410c] hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordField value={password} onChange={setPassword} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-neutral-200 w-full" />
          <span className="bg-white px-3 text-xs text-neutral-400 uppercase">or</span>
          <div className="border-t border-neutral-200 w-full" />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full py-2.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-sm font-medium flex items-center justify-center gap-2"
        >
          Continue with Google
        </button>

        <p className="text-center text-xs text-neutral-600">
          New to AURA?{" "}
          <Link href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"} className="text-[#c2410c] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
