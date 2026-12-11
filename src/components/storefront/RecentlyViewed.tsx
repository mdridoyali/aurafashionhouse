"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
export function RecentlyViewed(){const [items,setItems]=useState<{slug:string;name:string}[]>([]);useEffect(()=>{try{const x=JSON.parse(localStorage.getItem("aura-recently-viewed")||"[]");if(Array.isArray(x))setItems(x.filter(i=>typeof i.slug==="string"&&typeof i.name==="string").slice(0,8))}catch{}},[]);if(!items.length)return null;return <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8"><h2 className="text-xl font-semibold mb-4">Recently viewed</h2><div className="flex flex-wrap gap-2">{items.map(i=><Link key={i.slug} href={`/products/${encodeURIComponent(i.slug)}`} className="rounded-full border px-4 py-2 text-sm hover:border-black">{i.name}</Link>)}</div></section>}
