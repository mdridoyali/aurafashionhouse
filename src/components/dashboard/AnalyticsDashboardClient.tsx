"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { formatBDT } from "@/lib/format";

interface SalesPoint {
  date: string;
  label?: string;
  revenue: number;
  orders: number;
}

interface AnalyticsData {
  summary: {
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingVerifications: number;
    totalRevenue: number;
    paidRevenue: number;
    totalDeliveryCharges?: number;
    sevenDayRevenue?: number;
    thirtyDayRevenue?: number;
    sixMonthRevenue?: number;
  };
  statusBreakdown: Array<{ status: string; count: number }>;
  dailySales: SalesPoint[];
  dailySales7d?: SalesPoint[];
  dailySales30d?: SalesPoint[];
  monthlySales6m?: SalesPoint[];
  topProducts: Array<{
    _id: string;
    name: string;
    slug: string;
    soldCount: number;
    basePrice: number;
    totalStock: number;
  }>;
}

export function AnalyticsDashboardClient() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [rangeTab, setRangeTab] = useState<"7d" | "30d" | "6m">("30d");

  useEffect(() => {
    fetch("/api/staff/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setData(json.data);
      });
  }, []);

  if (!data) {
    return <div className="py-12 text-sm text-neutral-500">Loading analytics...</div>;
  }

  const series7d = data.dailySales7d ?? data.dailySales.slice(-7);
  const series30d = data.dailySales30d ?? data.dailySales;
  const series6m = data.monthlySales6m ?? [];

  const activeSeries =
    rangeTab === "7d" ? series7d : rangeTab === "6m" ? series6m : series30d;
  const activeTitle =
    rangeTab === "7d"
      ? "7-Day Sales Revenue (৳, Excl. Delivery)"
      : rangeTab === "6m"
        ? "6-Month Sales Revenue (৳, Excl. Delivery)"
        : "30-Day Sales Revenue (৳, Excl. Delivery)";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Store Overview &amp; Analytics</h1>
        <p className="text-sm text-neutral-500">
          Net product sales revenue (delivery charges excluded), multi-range charts, and order
          statuses.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <p className="text-xs text-neutral-500">Gross Product Revenue (Excl. Delivery)</p>
          <p className="text-2xl font-bold mt-1">{formatBDT(data.summary.totalRevenue)}</p>
          <p className="text-[11px] text-emerald-700 mt-1">
            Paid: {formatBDT(data.summary.paidRevenue)}
          </p>
          {typeof data.summary.totalDeliveryCharges === "number" && (
            <p className="text-[11px] text-neutral-400">
              Delivery excluded: {formatBDT(data.summary.totalDeliveryCharges)}
            </p>
          )}
        </div>
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <p className="text-xs text-neutral-500">Total Orders</p>
          <p className="text-2xl font-bold mt-1">{data.summary.totalOrders}</p>
          <Link
            href="/dashboard/orders?paymentStatus=pending_verification"
            className="text-[11px] text-[#c2410c] font-semibold mt-1 inline-block hover:underline"
          >
            {data.summary.pendingVerifications} pending bKash/Nagad verification →
          </Link>
        </div>
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <p className="text-xs text-neutral-500">Customers</p>
          <p className="text-2xl font-bold mt-1">{data.summary.totalCustomers}</p>
        </div>
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <p className="text-xs text-neutral-500">Active Products</p>
          <p className="text-2xl font-bold mt-1">{data.summary.totalProducts}</p>
        </div>
      </div>

      {/* Period Summary Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setRangeTab("7d")}
          className={`p-4 rounded-2xl border text-left transition ${
            rangeTab === "7d"
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p
            className={`text-xs ${
              rangeTab === "7d" ? "text-neutral-300" : "text-neutral-500"
            }`}
          >
            7-Day Sales Revenue (Excl. Delivery)
          </p>
          <p className="text-xl font-bold mt-1">
            {formatBDT(data.summary.sevenDayRevenue ?? 0)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRangeTab("30d")}
          className={`p-4 rounded-2xl border text-left transition ${
            rangeTab === "30d"
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p
            className={`text-xs ${
              rangeTab === "30d" ? "text-neutral-300" : "text-neutral-500"
            }`}
          >
            30-Day Sales Revenue (Excl. Delivery)
          </p>
          <p className="text-xl font-bold mt-1">
            {formatBDT(data.summary.thirtyDayRevenue ?? 0)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRangeTab("6m")}
          className={`p-4 rounded-2xl border text-left transition ${
            rangeTab === "6m"
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p
            className={`text-xs ${
              rangeTab === "6m" ? "text-neutral-300" : "text-neutral-500"
            }`}
          >
            6-Month Sales Revenue (Excl. Delivery)
          </p>
          <p className="text-xl font-bold mt-1">
            {formatBDT(data.summary.sixMonthRevenue ?? 0)}
          </p>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-neutral-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-bold text-sm">{activeTitle}</h2>
            <div className="flex items-center gap-1.5 text-xs">
              {[
                { key: "7d", label: "7 Days" },
                { key: "30d", label: "30 Days" },
                { key: "6m", label: "6 Months" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setRangeTab(t.key as "7d" | "30d" | "6m")}
                  className={`px-3 py-1 rounded-full font-semibold transition ${
                    rangeTab === t.key
                      ? "bg-[#c2410c] text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [formatBDT(Number(value)), "Revenue (Excl. Delivery)"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#c2410c"
                  fill="#fed7aa"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-2xl border border-neutral-200 bg-white">
          <h2 className="font-bold text-sm mb-4">Orders by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0a0a0a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Dedicated 7-Day & 6-Month Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm">7-Day Sales Revenue (৳)</h2>
            <span className="text-xs font-semibold text-[#c2410c]">
              {formatBDT(data.summary.sevenDayRevenue ?? 0)}
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series7d}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [formatBDT(Number(value)), "Revenue (Excl. Delivery)"]}
                />
                <Bar dataKey="revenue" fill="#c2410c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm">6-Month Sales Revenue (৳)</h2>
            <span className="text-xs font-semibold text-neutral-900">
              {formatBDT(data.summary.sixMonthRevenue ?? 0)}
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series6m}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [formatBDT(Number(value)), "Revenue (Excl. Delivery)"]}
                />
                <Bar dataKey="revenue" fill="#0a0a0a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="p-5 rounded-2xl border border-neutral-200 bg-white">
        <h2 className="font-bold text-sm mb-4">Top Selling Products</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                <th className="py-2 pr-4">Product</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Sold</th>
                <th className="py-2">Stock Left</th>
              </tr>
            </thead>
            <tbody>
              {data.topProducts.map((p) => (
                <tr key={p._id} className="border-b border-neutral-100">
                  <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                  <td className="py-2.5 pr-4">{formatBDT(p.basePrice)}</td>
                  <td className="py-2.5 pr-4 font-semibold">{p.soldCount}</td>
                  <td className="py-2.5">{p.totalStock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
