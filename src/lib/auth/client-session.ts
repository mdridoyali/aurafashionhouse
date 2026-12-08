import type { User } from "firebase/auth";

export function authMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "Incorrect email or password. If you signed up with Google, use Continue with Google, or reset your password.",
    "auth/wrong-password": "Incorrect email or password.", "auth/user-not-found": "Incorrect email or password.",
    "auth/email-already-in-use": "An account already exists. Please sign in or reset your password.",
    "auth/weak-password": "Choose a stronger password (at least 6 characters).",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Check your internet connection and try again.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/unauthorized-domain": "Sign-in is unavailable on this domain. Please contact support.",
    "auth/operation-not-allowed": "This sign-in method is unavailable. Please contact support.",
    "auth/user-disabled": "This account is disabled. Please contact support.",
  };
  return messages[code] ?? (error instanceof SessionError ? error.message : fallback);
}
class SessionError extends Error {}
export async function exchangeFirebaseSession(user: User) {
  const idToken = await user.getIdToken(true);
  const res = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) });
  const json = await res.json();
  if (!res.ok || !json.data?.user) throw new SessionError(json.error || "Could not establish your account session. Please sign in again.");
  return json.data.user as { role: string; emailVerified: boolean };
}
export function safeNext(path: string | null) {
  return path && /^\/(?![\/\\])/.test(path) && !/[\\\u0000-\u001f\u007f]/.test(path) && !/^\/(login|register|forgot-password)(?:[/?#]|$)/.test(path) ? path : null;
}
