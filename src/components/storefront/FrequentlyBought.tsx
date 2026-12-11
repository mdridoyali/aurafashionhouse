import {unstable_cache} from "next/cache";
import {Types} from "mongoose";
import {connectDB} from "@/lib/db";
import {Order} from "@/models/Order";
import {Product} from "@/models/Product";
import {PRODUCT_CARD_FIELDS} from "@/lib/storefront-data";
import {serializeDoc} from "@/lib/format";
import {ProductCard} from "./ProductCard";
import type {ProductCardData} from "@/types/store";
const readPairs=unstable_cache(async(id:string)=>{await connectDB();const productId=new Types.ObjectId(id);const rows=await Order.aggregate<{_id:Types.ObjectId;count:number}>([{$match:{orderStatus:"delivered",paymentStatus:"paid","items.productId":productId}},{$sort:{createdAt:-1}},{$limit:300},{$project:{ids:{$setDifference:["$items.productId",[productId]]}}},{$unwind:"$ids"},{$group:{_id:"$ids",count:{$sum:1}}},{$sort:{count:-1}},{$limit:8}]);return rows.map(r=>String(r._id))},["aura-co-purchases-v1"],{revalidate:300});
export async function FrequentlyBought({productId}:{productId:string}){try{const ids=await readPairs(productId);if(!ids.length)return null;const rows=await Product.find({_id:{$in:ids},isActive:true,isDeleted:false,totalStock:{$gt:0}}).select(PRODUCT_CARD_FIELDS).populate("category","name slug").lean();const map=new Map(rows.map(r=>[String(r._id),r]));const products=ids.flatMap(id=>{const p=map.get(id);return p?[p]:[]}).slice(0,3);if(!products.length)return null;return <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10"><h2 className="text-2xl font-bold">Frequently bought together</h2><p className="text-sm text-neutral-500 mb-5">Based on recent completed purchases. Select your preferred size and color.</p><div className="grid grid-cols-2 md:grid-cols-3 gap-4">{(serializeDoc(products) as unknown as ProductCardData[]).map(p=><ProductCard key={p._id} product={p}/>)}</div></section>}catch{return null}}
