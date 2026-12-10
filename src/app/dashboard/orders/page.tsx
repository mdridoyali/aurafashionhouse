"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Swal from "sweetalert2";
import { CheckCircle, XCircle, ExternalLink } from "lucide-react";
import {
  formatBDT,
  formatDateTime,
  getOrderStatusBadgeClass,
  ORDER_STATUS_SEQUENCE,
} from "@/lib/format";
import { useStore } from "@/components/providers/StoreProviders";

interface StaffOrderItem {
  productId?: string;
  sku?: string;
  name?: string;
  size?: string;
  color?: string;
  image?: string;
  quantity?: number;
}

interface StaffOrder {
  _id: string;
  orderNumber: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryZone: string;
  total: number;
  createdAt: string;
  items?: StaffOrderItem[];
  shippingAddress?: { fullName?: string; phone?: string; area?: string; district?: string };
  paymentDetails?: { senderNumber?: string; transactionId?: string };
  exchangeRequests?: Array<{
    _id: string;
    itemSku: string;
    requestedSize: string;
    requestedColor: string;
    reason: string;
    status: string;
  }>;
}

function getTabActiveClass(status: string): string {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-900 border-amber-300";
    case "confirmed":
      return "bg-sky-100 text-sky-900 border-sky-300";
    case "processing":
      return "bg-indigo-100 text-indigo-900 border-indigo-300";
    case "shipped":
      return "bg-purple-100 text-purple-900 border-purple-300";
    case "delivered":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-300";
    case "returned":
      return "bg-orange-100 text-[#c2410c] border-orange-300";
    default:
      return "bg-neutral-950 text-white border-neutral-950";
  }
}

export default function DashboardOrdersPage() {
  const { toast } = useStore();
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});
  const [countsRefresh, setCountsRefresh] = useState(0);

  // Use database totals, not the paginated order list or active filters.
  useEffect(() => {
    const controller = new AbortController();
    const statuses = ["", ...ORDER_STATUS_SEQUENCE];
    void Promise.allSettled(
      statuses.map(async (status) => {
        const params = new URLSearchParams({ scope: "staff", limit: "1" });
        if (status) params.set("status", status);
        const res = await fetch(`/api/orders?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok || !json.ok || !Number.isSafeInteger(json.data?.total) || json.data.total < 0) {
          throw new Error("Could not load order count.");
        }
        return { status, total: json.data.total as number };
      })
    ).then((results) => {
      if (controller.signal.aborted) return;
      const counts: Record<string, number> = {};
      for (const result of results) {
        if (result.status === "fulfilled") counts[result.value.status] = result.value.total;
      }
      setOrderCounts(counts);
    });
    return () => controller.abort();
  }, [countsRefresh]);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      const params = new URLSearchParams({ scope: "staff" });
      if (statusFilter) params.set("status", statusFilter);
      if (paymentStatusFilter) params.set("paymentStatus", paymentStatusFilter);
      if (q.trim()) params.set("q", q.trim());

      try {
        const res = await fetch(`/api/orders?${params.toString()}`, { cache: "no-store", signal });
        const json = await res.json();
        if (signal?.aborted) return;
        if (!res.ok || !json.ok || !Array.isArray(json.data?.orders)) {
          throw new Error(json.error || "Could not load orders.");
        }
        setOrders(
          json.data.orders.filter(
            (order: StaffOrder | null) => order && typeof order._id === "string"
          )
        );
      } catch (error) {
        if (!signal?.aborted) {
          toast(error instanceof Error ? error.message : "Could not load orders.", "error");
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [paymentStatusFilter, q, statusFilter, toast]
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadOrders(controller.signal);
    });
    return () => controller.abort();
  }, [loadOrders]);

  const handleStatusChange = async (order: StaffOrder, nextStatus: string) => {
    if (nextStatus === order.orderStatus) return;

    let returnResellable = false;
    if (nextStatus === "returned") {
      const prompt = await Swal.fire({
        title: `Mark ${order.orderNumber} as Returned?`,
        text: "Are the returned items in resellable condition? (Restores stock once)",
        icon: "question",
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonColor: "#0a0a0a",
        confirmButtonText: "Yes, Resellable (Restore Stock)",
        denyButtonText: "No, Damaged (Do Not Restore)",
      });
      if (prompt.isDismissed) return;
      returnResellable = prompt.isConfirmed;
    } else {
      const confirm = await Swal.fire({
        title: `Update ${order.orderNumber} to "${nextStatus.toUpperCase()}"?`,
        text:
          nextStatus === "cancelled"
            ? "Cancelling this order will automatically restore reserved product stock."
            : `Order status will change from ${order.orderStatus} to ${nextStatus}.`,
        icon: nextStatus === "cancelled" ? "warning" : "question",
        showCancelButton: true,
        confirmButtonColor: nextStatus === "cancelled" ? "#dc2626" : "#0a0a0a",
        confirmButtonText: "Yes, Update",
      });
      if (!confirm.isConfirmed) return;
    }

    const res = await fetch(`/api/staff/orders/${order._id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, returnResellable }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Could not update status.", "error");
      return;
    }
    toast(`Order updated to ${nextStatus}`);
    setCountsRefresh((previous) => previous + 1);
    void loadOrders();
  };

  const handlePaymentVerify = async (orderId: string, decision: "paid" | "rejected") => {
    const confirm = await Swal.fire({
      title: decision === "paid" ? "Verify & Approve Payment?" : "Reject Payment & Cancel Order?",
      text:
        decision === "rejected"
          ? "Rejecting payment cancels this order and restores stock."
          : "Payment will be marked as Paid. Pending orders will be confirmed.",
      input: decision === "rejected" ? "text" : undefined,
      inputPlaceholder: "Reason for rejection (e.g. TrxID not found)",
      icon: decision === "paid" ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: decision === "paid" ? "#0a0a0a" : "#dc2626",
    });
    if (!confirm.isConfirmed) return;

    const res = await fetch(`/api/staff/orders/${orderId}/payment`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        ...(decision === "rejected" && typeof confirm.value === "string"
          ? { note: confirm.value.trim().slice(0, 300) }
          : {}),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Payment update failed.", "error");
      return;
    }
    toast(decision === "paid" ? "Payment verified!" : "Payment rejected & stock restored.", "info");
    setCountsRefresh((previous) => previous + 1);
    void loadOrders();
  };

  const handleExchangeDecision = async (
    orderId: string,
    exchangeId: string,
    decision: "approved" | "rejected"
  ) => {
    const confirm = await Swal.fire({
      title:
        decision === "approved"
          ? "Approve Size Exchange & Swap Stock?"
          : "Reject Size Exchange Request?",
      text:
        decision === "approved"
          ? "This will atomically adjust stock between the returned SKU and requested variant."
          : "The customer's exchange request will be marked rejected.",
      icon: decision === "approved" ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: decision === "approved" ? "#0a0a0a" : "#dc2626",
      confirmButtonText: decision === "approved" ? "Approve & Swap" : "Reject Request",
    });
    if (!confirm.isConfirmed) return;

    const res = await fetch(`/api/staff/orders/${orderId}/exchange/${exchangeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Exchange action failed.", "error");
      return;
    }
    toast(`Exchange ${decision}`);
    setCountsRefresh((previous) => previous + 1);
    void loadOrders();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Orders &amp; Payment Verification</h1>
          <p className="text-sm text-neutral-500">
            Verify bKash/Nagad TrxIDs, update fulfillment statuses, and resolve size exchanges.
          </p>
        </div>
      </div>

      {/* Serial Order Status Tabs */}
      <div className="flex gap-2 overflow-x-auto pt-2 pr-2 pb-1">
        <button
          type="button"
          onClick={() => setStatusFilter("")}
          className={`relative shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition ${
            statusFilter === ""
              ? "bg-neutral-950 text-white border-neutral-950"
              : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
          }`}
        >
          All Orders
          {(orderCounts[""] ?? 0) > 0 && (
            <span className="absolute -right-1.5 -top-1.5 z-10 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c2410c] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums" aria-label={`${orderCounts[""]} orders`}>
              {orderCounts[""]}
            </span>
          )}
        </button>
        {ORDER_STATUS_SEQUENCE.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`relative shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border whitespace-nowrap transition ${
              statusFilter === status
                ? getTabActiveClass(status)
                : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
            }`}
          >
            {status}
            {(orderCounts[status] ?? 0) > 0 && (
              <span className="absolute -right-1.5 -top-1.5 z-10 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c2410c] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums" aria-label={`${orderCounts[status]} orders`}>
                {orderCounts[status]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search & Payment Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Order #, phone, name, or TrxID..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-neutral-300 text-sm w-64"
        />
        <select
          value={paymentStatusFilter}
          onChange={(e) => setPaymentStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
        >
          <option value="">All Payment Statuses</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid (COD)</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-neutral-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-neutral-500">No orders matched the filters.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const firstItem = o.items?.[0];
            const thumbUrl = firstItem?.image || "/images/placeholder-garment.svg";
            const itemCount = o.items?.length ?? 0;

            return (
              <div
                key={o._id}
                className="p-5 border border-neutral-200 rounded-2xl bg-white space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  {/* Left: Small Product Image + Order Meta */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="relative w-14 h-16 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                      <Image
                        src={thumbUrl}
                        alt={firstItem?.name || o.orderNumber}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                      {itemCount > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 px-1.5 py-0.5 rounded bg-neutral-950/85 text-white text-[10px] font-semibold">
                          +{itemCount - 1}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-base">{o.orderNumber}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${getOrderStatusBadgeClass(
                            o.orderStatus
                          )}`}
                        >
                          {o.orderStatus}
                        </span>
                        <Link
                          href={`/account/orders/${o._id}`}
                          className="text-xs text-[#c2410c] hover:underline inline-flex items-center gap-1"
                        >
                          Invoice <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                      {firstItem?.name && (
                        <p className="text-xs font-medium text-neutral-800 mt-0.5 truncate">
                          {firstItem.name}
                          {itemCount > 1 ? ` + ${itemCount - 1} more item(s)` : ""}
                        </p>
                      )}
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {formatDateTime(o.createdAt)} • {o.shippingAddress?.fullName ?? "—"} (
                        {o.shippingAddress?.phone ?? "—"}) • {o.shippingAddress?.area ?? "—"},{" "}
                        {o.shippingAddress?.district ?? "—"}
                      </p>
                    </div>
                  </div>

                  {/* Right: Total + Status Selector */}
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-base">{formatBDT(o.total)}</span>
                    <select
                      value={o.orderStatus}
                      disabled={o.orderStatus === "cancelled"}
                      onChange={(e) => void handleStatusChange(o, e.target.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase cursor-pointer disabled:opacity-60 ${getOrderStatusBadgeClass(
                        o.orderStatus
                      )}`}
                    >
                      {ORDER_STATUS_SEQUENCE.map((s) => (
                        <option key={s} value={s} className="bg-white text-neutral-900">
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Payment Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-semibold uppercase">{o.paymentMethod || "cod"}</span> •{" "}
                    <span className="capitalize">
                      {typeof o.paymentStatus === "string"
                        ? o.paymentStatus.replaceAll("_", " ")
                        : "Unknown"}
                    </span>
                    {o.paymentDetails?.senderNumber && (
                      <span className="ml-3">
                        Sender: <strong>{o.paymentDetails.senderNumber}</strong>
                      </span>
                    )}
                    {o.paymentDetails?.transactionId && (
                      <span className="ml-3 font-mono">
                        TrxID: <strong>{o.paymentDetails.transactionId}</strong>
                      </span>
                    )}
                  </div>

                  {o.paymentStatus === "pending_verification" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handlePaymentVerify(o._id, "paid")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Verify Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePaymentVerify(o._id, "rejected")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                {/* Exchange Requests */}
                {Array.isArray(o.exchangeRequests) &&
                  o.exchangeRequests.some((ex) => ex?.status === "pending") && (
                    <div className="space-y-2">
                      {o.exchangeRequests
                        .filter((ex) => ex?.status === "pending")
                        .map((ex) => (
                          <div
                            key={ex._id}
                            className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold">
                                Size Exchange Request: {ex.itemSku} → {ex.requestedColor} /{" "}
                                {ex.requestedSize}
                              </p>
                              <p className="text-neutral-600">{ex.reason}</p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleExchangeDecision(o._id, ex._id, "approved")
                                }
                                className="px-3 py-1.5 rounded bg-neutral-950 text-white font-semibold"
                              >
                                Approve &amp; Swap Stock
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleExchangeDecision(o._id, ex._id, "rejected")
                                }
                                className="px-3 py-1.5 rounded bg-white border border-neutral-300 font-semibold"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
