"use client";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";

export function AuthShell({ children, loading, signup = false }: { children: ReactNode; loading?: string; signup?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (loading && !el.open) el.showModal();
    if (!loading && el.open) el.close();
  }, [loading]);
  return <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
    <div className="grid md:grid-cols-2 rounded-3xl overflow-hidden border border-neutral-200 shadow-xl bg-white">
      <aside className="relative overflow-hidden bg-neutral-950 text-white p-8 sm:p-12 flex flex-col justify-between gap-12">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-orange-700/25 blur-3xl pointer-events-none" />
        <div className="relative"><Link href="/" className="text-xs tracking-[.35em] font-semibold">AURA / FASHION HOUSE</Link><div className="mt-12 text-orange-300"><Sparkles size={28}/></div><h2 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">Style starts<br/>with you.</h2><p className="mt-4 text-sm leading-relaxed text-neutral-300">{signup ? "Create your account and discover your next wardrobe favorites." : "Welcome back. Your next favorite look is waiting."}</p></div>
        <div className="relative flex flex-wrap gap-4 text-xs text-neutral-300"><span className="flex items-center gap-2"><ShieldCheck size={16}/> Secure account</span><span className="flex items-center gap-2"><ShoppingBag size={16}/> Effortless shopping</span></div>
      </aside>
      <div className="p-6 sm:p-10 self-center">{children}</div>
    </div>
    <dialog ref={dialog} onCancel={e=>e.preventDefault()} className="fixed m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl backdrop:bg-neutral-950/65 backdrop:backdrop-blur-sm" aria-labelledby="auth-loading-title">
      <div className="relative mx-auto mb-5 h-16 w-16"><div className="absolute inset-0 rounded-full border-4 border-orange-100 border-t-[#c2410c] motion-safe:animate-spin"/><div className="absolute inset-0 grid place-items-center text-lg font-bold">A</div></div>
      <h2 id="auth-loading-title" className="font-semibold text-xl">{loading || "Please wait"}</h2><p className="mt-2 text-sm text-neutral-500" role="status">Securely processing your request.</p>
    </dialog>
  </section>;
}
export function PasswordField({ value, onChange, signup = false }: { value: string; onChange: (value: string)=>void; signup?: boolean }) {
  const [visible,setVisible] = useState(false);
  return <div className="relative"><input id="password" name="password" type={visible ? "text" : "password"} required minLength={signup ? 6 : undefined} autoComplete={signup ? "new-password" : "current-password"} value={value} onChange={e=>onChange(e.target.value)} placeholder={signup ? "At least 6 characters" : "Enter your password"} className="w-full rounded-xl border border-neutral-300 px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-orange-700/30"/><button type="button" onClick={()=>setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500">{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>;
}
