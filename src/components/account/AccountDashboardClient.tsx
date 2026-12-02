"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
  MapPin,
  Package,
  Trash2,
  User as UserIcon,
  Heart,
  Star,
  BadgeCheck,
  AlertCircle,
  X,
} from "lucide-react";
import { formatBDT, formatDate, getOrderStatusBadgeClass } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProviders";
import { CloudinaryUploadButton } from "@/components/dashboard/CloudinaryUploadButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { EmailVerificationAction } from "@/components/shared/EmailVerificationAction";
import type { SavedAddressItem } from "@/components/storefront/CheckoutClient";

export interface AccountOrderSummary {
  _id: string;
  orderNumber: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  items: Array<{
    productId?: string;
    name: string;
    slug?: string;
    image?: string;
    quantity: number;
  }>;
  createdAt: string;
}

export interface AccountReviewSummary {
  _id: string;
  productId?: { _id?: string; name: string; slug: string } | null;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
}

export function AccountDashboardClient({
  initialProfile,
  initialAddresses,
  orders,
  reviews: initialReviews,
}: {
  initialProfile: {
    name: string;
    email: string;
    phone?: string;
    photoURL?: string;
    emailVerified: boolean;
    role: string;
  };
  initialAddresses: SavedAddressItem[];
  orders: AccountOrderSummary[];
  reviews: AccountReviewSummary[];
}) {
  const router = useRouter();
  const { user, refreshAuthAndCart, toast } = useStore();
  const [tab, setTab] = useState<"overview" | "orders" | "addresses" | "reviews" | "profile">(
    "overview"
  );

  const [name, setName] = useState(initialProfile.name);
  const [phone, setPhone] = useState(initialProfile.phone || "");
  const [photoURL, setPhotoURL] = useState(initialProfile.photoURL || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<SavedAddressItem[]>(initialAddresses);
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    fullName: initialProfile.name,
    phone: initialProfile.phone || "",
    division: "Dhaka",
    district: "Dhaka",
    area: "",
    street: "",
    isInsideDhaka: true,
    isDefault: false,
  });
  const [addingAddr, setAddingAddr] = useState(false);

  // Quick review modal for delivered orders right inside My Account
  const [reviews, setReviews] = useState<AccountReviewSummary[]>(initialReviews);
  const [reviewOrder, setReviewOrder] = useState<AccountOrderSummary | null>(null);
  const [reviewProductId, setReviewProductId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const isEmailVerified = Boolean(user?.emailVerified ?? initialProfile.emailVerified);

  const openOrderReviewModal = (order: AccountOrderSummary) => {
    const firstWithId = order.items.find((i) => Boolean(i.productId));
    setReviewOrder(order);
    setReviewProductId(firstWithId?.productId ? String(firstWithId.productId) : "");
    setReviewRating(5);
    setReviewTitle("");
    setReviewComment("");
  };

  const handleSubmitOrderReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder || !reviewProductId) return;
    if (reviewComment.trim().length < 5) {
      toast("Review comment must be at least 5 characters.", "error");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: reviewProductId,
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not submit review.", "error");
        return;
      }

      const itemMeta = reviewOrder.items.find((i) => String(i.productId) === reviewProductId);
      const saved = json.data.review;
      setReviews((prev) => {
        const filtered = prev.filter((r) => String(r.productId?._id) !== reviewProductId);
        return [
          {
            _id: saved._id,
            productId: {
              _id: reviewProductId,
              name: itemMeta?.name || "AURA Product",
              slug: itemMeta?.slug || "",
            },
            rating: saved.rating,
            title: saved.title,
            comment: saved.comment,
            createdAt: saved.createdAt || new Date().toISOString(),
          },
          ...filtered,
        ];
      });
      setReviewOrder(null);
      toast("Review submitted! Thank you.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const confirm = await Swal.fire({
      title: "Update your profile?",
      text: "Your name, phone, and profile picture will be updated.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#0a0a0a",
      confirmButtonText: "Save Changes",
    });
    if (!confirm.isConfirmed) return;

    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, photoURL: photoURL.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to update profile.", "error");
        return;
      }
      await refreshAuthAndCart();
      router.refresh();
      toast("Profile updated!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingAddr(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAddr),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save address.", "error");
        return;
      }
      setAddresses(json.data.addresses);
      setNewAddr({ ...newAddr, area: "", street: "" });
      toast("Address saved!");
    } finally {
      setAddingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const confirm = await Swal.fire({
      title: "Remove this address?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0a0a0a",
      confirmButtonText: "Remove",
    });
    if (!confirm.isConfirmed) return;

    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (res.ok) {
      setAddresses(json.data.addresses);
      toast("Address removed", "info");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <UserAvatar src={photoURL} name={name} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Account</h1>
              {isEmailVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Unverified Email
                </span>
              )}
            </div>
            <p className="text-sm text-neutral-500 mt-0.5">
              {name} • {initialProfile.email}
            </p>
          </div>
        </div>

        {(initialProfile.role === "admin" || initialProfile.role === "moderator") && (
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-full bg-[#c2410c] text-white text-xs font-semibold self-start"
          >
            Open Staff Dashboard
          </Link>
        )}
      </div>

      {!isEmailVerified && (
        <div className="mb-6">
          <EmailVerificationAction email={initialProfile.email} compact />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-3 border-b border-neutral-200 mb-8 text-sm">
        {[
          { id: "overview", label: "Overview" },
          { id: "orders", label: `Orders (${orders.length})` },
          { id: "addresses", label: `Addresses (${addresses.length})` },
          { id: "reviews", label: `Reviews (${reviews.length})` },
          { id: "profile", label: "Profile" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full font-medium whitespace-nowrap transition ${
              tab === t.id
                ? "bg-neutral-950 text-white"
                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            }`}
          >
            {t.label}
          </button>
        ))}
        <Link
          href="/wishlist"
          className="px-4 py-2 rounded-full font-medium whitespace-nowrap bg-neutral-100 text-neutral-700 hover:bg-neutral-200 inline-flex items-center gap-1.5"
        >
          <Heart className="w-3.5 h-3.5" />
          Wishlist
        </Link>
      </div>

      {tab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 border border-neutral-200 rounded-2xl bg-neutral-50">
              <Package className="w-5 h-5 text-[#c2410c]" />
              <p className="text-2xl font-bold mt-2">{orders.length}</p>
              <p className="text-xs text-neutral-500">Total Orders</p>
            </div>
            <div className="p-5 border border-neutral-200 rounded-2xl bg-neutral-50">
              <MapPin className="w-5 h-5 text-[#c2410c]" />
              <p className="text-2xl font-bold mt-2">{addresses.length}</p>
              <p className="text-xs text-neutral-500">Saved Addresses</p>
            </div>
            <div className="p-5 border border-neutral-200 rounded-2xl bg-neutral-50">
              <UserIcon className="w-5 h-5 text-[#c2410c]" />
              <p className="text-lg font-bold mt-2 truncate">{name}</p>
              <p className="text-xs text-neutral-500">{phone || "Add phone in profile"}</p>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4">Recent Orders</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-neutral-500">You have not placed any orders yet.</p>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((o) => (
                  <div
                    key={o._id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 border border-neutral-200 rounded-xl bg-white hover:border-neutral-400 transition"
                  >
                    <Link href={`/account/orders/${o._id}`} className="flex-1 min-w-0">
                      <p className="font-mono font-bold text-sm">{o.orderNumber}</p>
                      <p className="text-xs text-neutral-500">
                        {formatDate(o.createdAt)} • {o.items.length} item(s)
                      </p>
                    </Link>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {o.orderStatus === "delivered" && (
                        <button
                          type="button"
                          onClick={() => openOrderReviewModal(o)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                        >
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          Leave Review
                        </button>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${getOrderStatusBadgeClass(
                          o.orderStatus
                        )}`}
                      >
                        {o.orderStatus}
                      </span>
                      <Link href={`/account/orders/${o._id}`} className="font-bold text-sm">
                        {formatBDT(o.total)}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="text-sm text-neutral-500">No orders found.</p>
          ) : (
            orders.map((o) => (
              <div
                key={o._id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 border border-neutral-200 rounded-xl hover:border-neutral-400 transition bg-white"
              >
                <Link href={`/account/orders/${o._id}`} className="flex-1 min-w-0">
                  <p className="font-mono font-bold">{o.orderNumber}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Placed {formatDate(o.createdAt)} • {o.paymentMethod.toUpperCase()} (
                    {o.paymentStatus.replace("_", " ")})
                  </p>
                </Link>
                <div className="flex flex-wrap items-center gap-3">
                  {o.orderStatus === "delivered" && (
                    <button
                      type="button"
                      onClick={() => openOrderReviewModal(o)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      Write Review
                    </button>
                  )}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${getOrderStatusBadgeClass(
                      o.orderStatus
                    )}`}
                  >
                    {o.orderStatus}
                  </span>
                  <Link
                    href={`/account/orders/${o._id}`}
                    className="font-bold hover:text-[#c2410c]"
                  >
                    {formatBDT(o.total)} →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            {addresses.length === 0 ? (
              <p className="text-sm text-neutral-500">No saved addresses yet.</p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="p-4 border border-neutral-200 rounded-xl flex items-start justify-between gap-3 bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 text-[10px] rounded bg-neutral-950 text-white">
                          Default
                        </span>
                      )}
                      <span className="text-xs text-neutral-500">
                        {addr.isInsideDhaka ? "Inside Dhaka" : "Outside Dhaka"}
                      </span>
                    </div>
                    <p className="text-sm mt-1">
                      {addr.fullName} • {addr.phone}
                    </p>
                    <p className="text-xs text-neutral-600">
                      {addr.street}, {addr.area}, {addr.district}, {addr.division}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr._id)}
                    className="p-1.5 text-neutral-400 hover:text-red-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 p-6 border border-neutral-200 rounded-2xl bg-neutral-50 space-y-3 h-fit"
          >
            <h3 className="font-bold">Add New Address</h3>
            <input
              type="text"
              required
              placeholder="Label (Home, Office)"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="text"
              required
              placeholder="Recipient Full Name"
              value={newAddr.fullName}
              onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="tel"
              required
              placeholder="Phone (017XXXXXXXX)"
              value={newAddr.phone}
              onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Division"
                value={newAddr.division}
                onChange={(e) => setNewAddr({ ...newAddr, division: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
              />
              <input
                type="text"
                required
                placeholder="District"
                value={newAddr.district}
                onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Area / Thana"
              value={newAddr.area}
              onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="text"
              required
              placeholder="House / Road / Flat"
              value={newAddr.street}
              onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={newAddr.isInsideDhaka}
                onChange={(e) => setNewAddr({ ...newAddr, isInsideDhaka: e.target.checked })}
              />
              Inside Dhaka City (৳80 delivery)
            </label>
            <button
              type="submit"
              disabled={addingAddr}
              className="w-full py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
            >
              {addingAddr ? "Saving..." : "Save Address"}
            </button>
          </form>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-neutral-500">
              You have not written any product reviews yet. Open a delivered order to review an
              item.
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r._id} className="p-4 border border-neutral-200 rounded-xl bg-white space-y-1">
                <div className="flex items-center justify-between">
                  <Link
                    href={r.productId?.slug ? `/products/${r.productId.slug}` : "/shop"}
                    className="font-semibold text-sm hover:text-[#c2410c]"
                  >
                    {r.productId?.name || "AURA Product"}
                  </Link>
                  <span className="text-xs text-neutral-400">{formatDate(r.createdAt)}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: r.rating }, (_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                {r.title && <p className="text-sm font-medium">{r.title}</p>}
                <p className="text-sm text-neutral-600">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg p-6 border border-neutral-200 rounded-2xl bg-white space-y-5"
        >
          <h2 className="font-bold text-lg">Profile Settings</h2>

          {/* Profile Picture Uploader / URL */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-neutral-50 border border-neutral-200">
            <UserAvatar src={photoURL} name={name} size="xl" />
            <div className="flex-1 space-y-2.5">
              <p className="text-xs font-semibold text-neutral-700 uppercase tracking-wider">
                Profile Picture
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CloudinaryUploadButton
                  folder="aura-fashion/avatars"
                  label="Upload Photo"
                  onUploaded={(res) => setPhotoURL(res.url)}
                />
                {photoURL && (
                  <button
                    type="button"
                    onClick={() => setPhotoURL("")}
                    className="px-3 py-2 rounded-lg border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
              <input
                type="url"
                placeholder="Or paste image URL (https://...)"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              placeholder="017XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-semibold disabled:opacity-60"
          >
            {savingProfile ? "Saving..." : "Update Profile"}
          </button>
        </form>
      )}

      {/* Delivered Order Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">Review Order {reviewOrder.orderNumber}</h3>
                <p className="text-xs text-neutral-500">Rate a product from your delivered order</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="p-1.5 rounded-full hover:bg-neutral-100"
                aria-label="Close review modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrderReview} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Product</label>
                <select
                  value={reviewProductId}
                  onChange={(e) => setReviewProductId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm"
                >
                  {Array.from(
                    new Map(
                      reviewOrder.items
                        .filter((i) => i.productId)
                        .map((i) => [String(i.productId), i])
                    ).values()
                  ).map((item) => (
                    <option key={item.productId} value={item.productId}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-neutral-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                placeholder="Headline (optional)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                maxLength={120}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />

              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={3}
                placeholder="Share your thoughts on quality, fit, and delivery..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {submittingReview ? "Submitting..." : "Publish Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
