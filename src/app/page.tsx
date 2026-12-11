import { RecentlyViewed } from "@/components/storefront/RecentlyViewed";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Truck,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  ArrowRight,
  Sparkles,
  Star,
  Layers,
  Award,
} from "lucide-react";
import { connectDB } from "@/lib/db";
import { Banner } from "@/models/Banner";
import { Product } from "@/models/Product";
import { Review } from "@/models/Review";
import { getPublicTaxonomy, getRequestStoreSettings, PRODUCT_CARD_FIELDS } from "@/lib/storefront-data";
import { serializeDoc } from "@/lib/format";
import { HeroSlider, type BannerSlide } from "@/components/storefront/HeroSlider";
import { HomeTabsSection } from "@/components/storefront/HomeTabsSection";
import { ProductCarouselSection } from "@/components/storefront/ProductCarouselSection";
import type { ProductCardData } from "@/types/store";

import { HomeFaq } from "@/components/storefront/HomeFaq";

export const dynamic = "force-dynamic";

interface HomeReviewItem {
  _id: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  productId?: { name: string; slug: string } | null;
}

async function getHomeData() {
  try {
    await connectDB();
    const [banners, taxonomy, allActiveProducts, recentReviews, settings] =
      await Promise.all([
        Banner.find({ isActive: true, placement: "hero" }).sort({ sortOrder: 1 }).lean(),
        getPublicTaxonomy(),
        Product.find({ isDeleted: false, isActive: true })
          .select(PRODUCT_CARD_FIELDS)
          .populate("category", "name slug")
          .sort({ createdAt: -1 })
          .limit(40)
          .lean(),
        Review.find({ isApproved: true })
          .populate("productId", "name slug")
          .sort({ createdAt: -1 })
          .limit(3)
          .lean(),
        getRequestStoreSettings(),
      ]);

    const visibleCategories = taxonomy.categories.filter(c => !c.parent && (c.productCount ?? 0) > 0);

    return {
      banners: serializeDoc(banners) as unknown as BannerSlide[],
      categories: visibleCategories,
      products: serializeDoc(allActiveProducts) as unknown as ProductCardData[],
      reviews: serializeDoc(recentReviews) as unknown as HomeReviewItem[],
      insideDhakaCharge: settings.insideDhakaCharge,
      outsideDhakaCharge: settings.outsideDhakaCharge,
    };
  } catch {
    return {
      banners: [],
      categories: [],
      products: [],
      reviews: [],
      insideDhakaCharge: 80,
      outsideDhakaCharge: 160,
    };
  }
}

const FABRIC_PILLARS = [
  {
    badge: "220 GSM",
    title: "Heavyweight Everyday Tees",
    desc: "Combed ring-spun cotton bio-washed for zero shrinkage and structured drape in humid weather.",
    href: "/shop?q=Tee",
  },
  {
    badge: "Breathable Knit",
    title: "Signature Pique Polos",
    desc: "Honeycomb knit collars crafted to hold their shape from Dhaka office mornings to evening plans.",
    href: "/shop?q=Polo",
  },
  {
    badge: "Tailored Comfort",
    title: "Oxford Shirts & Chinos",
    desc: "Clean minimal cuts with stretch recovery designed for effortless daily movement.",
    href: "/shop",
  },
];

export default async function HomePage() {
  const { banners, categories, products, reviews, insideDhakaCharge, outsideDhakaCharge } =
    await getHomeData();

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 8);
  const flashSale = products.filter((p) => p.isFlashSale || p.discountPercent > 0).slice(0, 8);
  const featuredPicks = products.filter((p) => p.isFeatured).slice(0, 4);

  const fallbackBest = bestSellers.length > 0 ? bestSellers : products.slice(0, 8);
  const fallbackNew = newArrivals.length > 0 ? newArrivals : products.slice(0, 8);
  const fallbackFeatured = featuredPicks.length > 0 ? featuredPicks : products.slice(0, 4);

  // Category spotlights (up to 3 root categories with products)
  const categorySpotlights = categories.slice(0, 3).map((cat) => ({
    category: cat,
    items: products.filter((p) => p.category?.slug === cat.slug).slice(0, 4),
  }));

  const displayReviews = reviews;

  return (
    <div>
      <HeroSlider banners={banners} />
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid lg:grid-cols-2 gap-6 items-stretch"><div className="bg-[#f5f1eb] rounded-3xl p-8 sm:p-12 flex flex-col justify-center"><p className="uppercase tracking-[.25em] text-xs font-semibold text-[#c2410c]">The everyday edit</p><h1 className="text-4xl sm:text-5xl font-semibold tracking-tight mt-4">Dress well.<br/>Feel like yourself.</h1><p className="mt-5 text-neutral-600 leading-relaxed max-w-md">Discover everyday essentials, versatile layers and effortless combinations. Explore the collection, find your fit and build a wardrobe for every day.</p><Link href="/shop" className="mt-7 self-start bg-neutral-950 text-white px-6 py-3 rounded-full text-sm font-semibold">Explore the collection →</Link></div><div className="grid grid-cols-2 gap-3">{products.slice(0,2).map(p=><Link key={p._id} href={`/products/${p.slug}`} className="relative min-h-64 rounded-3xl overflow-hidden bg-neutral-100 group"><Image src={p.images[0]?.url||"/images/placeholder-garment.svg"} alt={p.name} fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover group-hover:scale-105 transition-transform duration-500"/><span className="absolute bottom-0 inset-x-0 bg-black/60 text-white p-4 text-sm font-semibold">{p.name} →</span></Link>)}</div></div>
        <div className="grid sm:grid-cols-3 gap-3 mt-6">{[{title:"Find your fit",text:"Explore available sizes and product-specific measurement guides.",href:"/shop"},{title:"Shop the latest",text:"Discover newly added pieces and refresh your everyday wardrobe.",href:"/shop?newArrival=true"},{title:"Shop with confidence",text:"Learn about delivery, payment and size exchange before ordering.",href:"/faq"}].map(x=><Link key={x.title} href={x.href} className="border border-neutral-200 rounded-2xl p-5 hover:border-neutral-900 transition"><h2 className="font-semibold">{x.title} →</h2><p className="mt-2 text-sm text-neutral-600">{x.text}</p></Link>)}</div>
      </section>

      {/* Trust & Delivery Strip */}
      <section className="border-b border-neutral-200 bg-neutral-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#c2410c] shrink-0" />
            <div>
              <p className="font-semibold text-neutral-950">Nationwide Delivery</p>
              <p className="text-neutral-500 text-xs">
                Inside Dhaka ৳{insideDhakaCharge} • Outside ৳{outsideDhakaCharge}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-[#c2410c] shrink-0" />
            <div>
              <p className="font-semibold text-neutral-950">Flexible Payment</p>
              <p className="text-neutral-500 text-xs">Cash on Delivery, bKash &amp; Nagad</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-[#c2410c] shrink-0" />
            <div>
              <p className="font-semibold text-neutral-950">Easy Size Exchange</p>
              <p className="text-neutral-500 text-xs">7-day hassle-free exchange</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#c2410c] shrink-0" />
            <div>
              <p className="font-semibold text-neutral-950">Combed Cotton Quality</p>
              <p className="text-neutral-500 text-xs">Pre-shrunk &amp; bio-washed fabrics</p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category Tiles */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-6">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950">
                Shop by Category
              </h2>
              <p className="text-sm text-neutral-500 mt-1">
                Curated essentials designed for the Dhaka wardrobe.
              </p>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-neutral-900 hover:text-[#c2410c]"
            >
              Browse All
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                href={`/category/${cat.slug}`}
                className="group relative aspect-[4/5] rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200"
              >
                <Image
                  src={cat.image || "/images/placeholder-garment.svg"}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="font-semibold text-sm sm:text-base">{cat.name}</p>
                  <p className="text-[11px] text-neutral-200">{cat.productCount} items</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers / New Arrivals / Flash Sale Tabs */}
      <HomeTabsSection
        bestSellers={fallbackBest}
        newArrivals={fallbackNew}
        flashSale={flashSale}
      />

      {/* Editorial Atelier Lookbook Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-3xl bg-neutral-950 text-white p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              AURA Season Capsule
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
              Minimal Silhouettes Built for All-Day Comfort in Bangladesh.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 max-w-xl">
              From 220 GSM combed cotton tees to crisp everyday oxford shirts, every garment is
              inspected for stitch precision, breathable drape, and lasting colorfastness.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/shop?featured=true"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#c2410c] hover:bg-[#9a3412] text-white text-sm font-semibold transition"
              >
                Shop Featured Edit
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop?newArrival=true"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition"
              >
                View New Arrivals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <Layers className="w-5 h-5 text-[#c2410c]" />
              <p className="font-bold text-lg">100% Cotton</p>
              <p className="text-xs text-neutral-400">Bio-washed combed yarn for soft skin feel</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <Award className="w-5 h-5 text-amber-300" />
              <p className="font-bold text-lg">Tailored Fit</p>
              <p className="text-xs text-neutral-400">Calibrated proportions for South Asian sizing</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <Truck className="w-5 h-5 text-emerald-400" />
              <p className="font-bold text-lg">৳{insideDhakaCharge} Dhaka</p>
              <p className="text-xs text-neutral-400">Express 1–2 day city doorstep delivery</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
              <RefreshCw className="w-5 h-5 text-sky-400" />
              <p className="font-bold text-lg">7-Day Swap</p>
              <p className="text-xs text-neutral-400">Instant size exchange request in account</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Picks Carousel */}
      {fallbackFeatured.length > 0 && (
        <ProductCarouselSection
          title="Featured Wardrobe Picks"
          subtitle="Handpicked minimal staples designed to pair effortlessly."
          viewAllHref="/shop?featured=true"
          products={fallbackFeatured}
        />
      )}

      {/* Fabric & Style Standards */}
      <section className="bg-neutral-50 border-y border-neutral-200 py-12 my-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950">
                Crafted by Fabric Standard
              </h2>
              <p className="text-sm text-neutral-500 mt-1">
                Choose the right weight and weave for your daily routine.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-900 hover:text-[#c2410c]"
            >
              Explore All Fabrics
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FABRIC_PILLARS.map((pillar) => (
              <Link
                key={pillar.title}
                href={pillar.href}
                className="group p-6 rounded-2xl bg-white border border-neutral-200 hover:border-neutral-950 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-orange-50 text-[#c2410c] border border-orange-200">
                    {pillar.badge}
                  </span>
                  <h3 className="text-lg font-bold text-neutral-950 group-hover:text-[#c2410c] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{pillar.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-900">
                  Browse Selection <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Category Spotlights */}
      {categorySpotlights.map((spot) => (
        <ProductCarouselSection
          key={spot.category._id}
          title={spot.category.name}
          subtitle={spot.category.description}
          viewAllHref={`/category/${spot.category.slug}`}
          products={spot.items}
        />
      ))}

      {/* Customer Reviews / Community Voices */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950">
              Loved Across Bangladesh
            </h2>
            <p className="text-sm text-neutral-500 mt-1">
              Feedback from verified AURA shoppers after delivery.
            </p>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-neutral-900 hover:text-[#c2410c]"
          >
            Shop Customer Favorites →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {displayReviews.length===0 && <p className="text-sm text-neutral-500">Customer reviews will appear here after approval.</p>}
          {displayReviews.map((rev) => (
            <div
              key={rev._id}
              className="p-5 rounded-2xl border border-neutral-200 bg-white flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }, (_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                {rev.title && <p className="font-semibold text-sm text-neutral-950">{rev.title}</p>}
                <p className="text-sm text-neutral-600 leading-relaxed">“{rev.comment}”</p>
              </div>
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                <span className="font-medium text-neutral-800">{rev.userName}</span>
                {rev.productId?.slug && (
                  <Link
                    href={`/products/${rev.productId.slug}`}
                    className="text-[#c2410c] hover:underline truncate max-w-[140px]"
                  >
                    {rev.productId.name}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <RecentlyViewed />
      <HomeFaq inside={insideDhakaCharge} outside={outsideDhakaCharge} />

      {/* Pre-Footer Order & Delivery Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-3xl bg-neutral-950 text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-300">
              Ready to Upgrade Your Wardrobe?
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-white">
              Order with Cash on Delivery, bKash, or Nagad
            </h3>
            <p className="text-sm text-neutral-300">
              Flat ৳{insideDhakaCharge} Inside Dhaka • ৳{outsideDhakaCharge} Nationwide • Track any
              order anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/shop"
              className="px-5 py-2.5 rounded-full bg-white hover:bg-orange-50 text-neutral-950 text-sm font-semibold transition"
            >
              Start Shopping
            </Link>
            <Link
              href="/track-order"
              className="px-5 py-2.5 rounded-full border border-neutral-500 hover:border-white text-white text-sm font-semibold transition"
            >
              Track Order
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
