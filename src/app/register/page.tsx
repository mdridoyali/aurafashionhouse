"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck, RefreshCw, Send } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { useStore } from "@/components/providers/StoreProviders";

import { AuthShell, PasswordField } from "@/components/auth/AuthShell";
import { authMessage, exchangeFirebaseSession, safeNext } from "@/lib/auth/client-session";

function RegisterForm() {
  const router = useRouter();
  const nextPath = safeNext(useSearchParams().get("next")) ?? "/account";
  const { refreshAuthAndCart, toast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [sentOk, setSentOk] = useState(false);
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
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password).catch(async (err: unknown) => {
        if (typeof err !== "object" || err === null || !("code" in err) || err.code !== "auth/email-already-in-use") throw err;
        const existing = await signInWithEmailAndPassword(auth, email.trim(), password);
        return existing;
      });
      if (!cred.user.displayName) await updateProfile(cred.user, { displayName: name.trim() });

      setVerificationSent(true);
      if (!cred.user.emailVerified) {
        try { await sendEmailVerification(cred.user); setSentOk(true); }
        catch { setSentOk(false); }
      }
      await exchangeFirebaseSession(cred.user);
      await refreshAuthAndCart();
      if (cred.user.emailVerified) { router.replace(nextPath); router.refresh(); return; }
      toast("Account ready. Verify your email to place orders.");
    } catch (err) {
      setError(authMessage(err, "Could not complete registration. Sign in or try again."));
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
      setSentOk(true);
      toast(`Verification email resent to ${email}!`);
    } catch (err) {
      toast(
        authMessage(err, "Please wait a moment before resending."),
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
          await exchangeFirebaseSession(auth.currentUser);
          await refreshAuthAndCart();
          toast("Email verified! Welcome to AURA.");
          router.replace(nextPath);
          router.refresh();
          return;
        }
      }
      const res = await fetch("/api/auth/session", { method: "PATCH", cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.data?.user?.emailVerified) {
        await refreshAuthAndCart();
        toast("Email verified! Welcome to AURA.");
        router.replace(nextPath);
        router.refresh();
        return;
      }
      toast(
        "Email is still unverified. Click the link in your inbox (or spam folder) first.",
        "warning"
      );
    } catch (err) {
      toast(authMessage(err, "Could not check verification. Please try again or sign in."), "error");
    } finally {
      setChecking(false);
    }
  };

  if (verificationSent) {
    return (
      <AuthShell signup loading={loading ? "Creating your account…" : checking ? "Checking verification…" : resending ? "Sending verification email…" : undefined}>
        <div className="space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-[#c2410c] flex items-center justify-center mx-auto">
            <MailCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              One Final Step
            </p>
            <h1 className="text-3xl font-bold mt-2">Verify Your Email</h1>
            <p className="text-sm text-neutral-600 mt-2">
              {sentOk ? "We sent a verification link to" : "Request a verification link for"} <strong>{email}</strong>. Click the link in your
              inbox (and check spam) to activate ordering on your account.
            </p>
          </div>

          {error && <p role="alert" className="text-sm text-red-700">{error} <Link href="/login" className="underline">Sign in again</Link></p>}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleConfirmVerified()}
              className="w-full py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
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
      </AuthShell>
    );
  }

  return (
    <AuthShell signup loading={loading ? "Creating your account…" : checking ? "Checking verification…" : resending ? "Sending verification email…" : undefined}>
      <div className="space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">AURA Fashion House</p>
          <h1 className="text-3xl font-bold mt-2">Create Account</h1>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-neutral-700 mb-1">Full Name</label>
            <input
              id="name" name="name" autoComplete="name" type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Md. Arif Rahman"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-700/30"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-neutral-700 mb-1">Email</label>
            <input
              id="email" name="email" autoComplete="email" type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-700/30"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-neutral-700 mb-1">Password</label>
            <PasswordField signup value={password} onChange={setPassword} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-neutral-600">
          Already have an account?{" "}
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="text-[#c2410c] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function RegisterPage() { return <Suspense fallback={<p className="p-12 text-center">Loading…</p>}><RegisterForm /></Suspense>; }
