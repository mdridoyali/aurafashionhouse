import Link from "next/link";
import { Plus } from "lucide-react";
export function HomeFaq({ inside, outside }: { inside: number; outside: number }) {
  const questions = [
    ["What are the delivery charges?", `Delivery inside Dhaka is ৳${inside} and outside Dhaka is ৳${outside}.`],
    ["Which payment methods do you accept?", "We accept Cash on Delivery (COD), bKash and Nagad across Bangladesh."],
    ["How do I pay with bKash or Nagad?", "Select your payment method at checkout and follow the merchant payment instructions. Enter your sender number and transaction ID for verification."],
    ["Can I exchange an item if the size does not fit?", "Unworn items with tags intact can be exchanged for another size within 7 days of delivery from your order details page."],
    ["How can I track my order?", "Open Track Order from the store menu and follow the instructions to view your order status."],
  ];
  return <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-[1fr_2fr] gap-8" aria-labelledby="home-faq-title">
    <div><p className="text-xs uppercase tracking-widest font-semibold text-[#c2410c]">Here to help</p><h2 id="home-faq-title" className="mt-3 text-3xl font-bold tracking-tight">Frequently asked questions</h2><p className="mt-3 text-sm text-neutral-600">Everything you need to know before your next AURA order.</p><Link href="/faq" className="inline-block mt-5 text-sm font-semibold underline underline-offset-4">View all FAQs</Link></div>
    <div className="space-y-3">{questions.map(([q,a])=><details key={q} className="group rounded-2xl border border-neutral-200 bg-white"><summary className="flex items-center justify-between gap-4 p-5 font-semibold text-sm list-none [&::-webkit-details-marker]:hidden">{q}<Plus className="w-5 h-5 shrink-0 text-[#c2410c] transition-transform group-open:rotate-45"/></summary><p className="px-5 pb-5 text-sm leading-relaxed text-neutral-600">{a}</p></details>)}</div>
  </section>;
}
