export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString("en-BD")}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatDate(date?: string | Date | null): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(date?: string | Date | null): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function serializeDoc<T>(doc: T): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

export function computeDiscountPercent(price: number, compareAtPrice?: number | null): number {
  if (!compareAtPrice || compareAtPrice <= price || price <= 0) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export const ORDER_STATUS_SEQUENCE = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export function getOrderStatusBadgeClass(status?: string | null): string {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "confirmed":
      return "bg-sky-50 text-sky-800 border border-sky-200";
    case "processing":
      return "bg-indigo-50 text-indigo-800 border border-indigo-200";
    case "shipped":
      return "bg-purple-50 text-purple-800 border border-purple-200";
    case "delivered":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    case "cancelled":
      return "bg-red-50 text-red-700 border border-red-200";
    case "returned":
      return "bg-orange-50 text-[#c2410c] border border-orange-200";
    default:
      return "bg-neutral-100 text-neutral-700 border border-neutral-200";
  }
}
