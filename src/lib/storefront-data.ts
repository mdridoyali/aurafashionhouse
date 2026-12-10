import "server-only";
import { cache } from "react";
import { unstable_cache, revalidateTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { Brand } from "@/models/Brand";
import { getOrCreateStoreSettings } from "@/models/StoreSettings";
import { serializeDoc } from "@/lib/format";
import type { CategoryTileData, StoreSettingsPublic } from "@/types/store";

// Public taxonomy only. Never cache session, checkout, stock or payment data across requests.
const TAXONOMY_TAG = "aura-public-taxonomy-v1";
const readTaxonomy = unstable_cache(async () => {
  await connectDB();
  const [categories, counts, brands] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate<{ _id: string; count: number }>([
      { $match: { isDeleted: false, isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
    Brand.find({ isActive: true }).sort({ name: 1 }).select("name slug").lean(),
  ]);
  const countMap = new Map(counts.map(c => [String(c._id), c.count]));
  return {
    categories: serializeDoc(categories.map(c => ({ ...c, productCount: countMap.get(String(c._id)) ?? 0 }))) as unknown as CategoryTileData[],
    brands: serializeDoc(brands) as unknown as Array<{ _id: string; name: string; slug: string }>,
  };
}, [TAXONOMY_TAG], { revalidate: 60, tags: [TAXONOMY_TAG] });

export const getPublicTaxonomy = cache(readTaxonomy);
export function invalidatePublicTaxonomy() {
  revalidateTag(TAXONOMY_TAG, { expire: 0 });
}

// React request memoization only: payment settings must stay fresh across requests.
export const getRequestStoreSettings = cache(async () => {
  await connectDB();
  return serializeDoc(await getOrCreateStoreSettings()) as unknown as StoreSettingsPublic;
});

// Keep every field required by product cards, variants and quick-add.
export const PRODUCT_CARD_FIELDS = "name slug shortDescription basePrice compareAtPrice discountPercent fabric gsm totalStock ratingAvg ratingCount isFeatured isNewArrival isBestSeller isFlashSale category images variants";
