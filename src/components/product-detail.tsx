"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { categoryName, productImage } from "@/lib/catalog";
import { usePricing } from "@/components/pricing-provider";
import { localMoney } from "@/lib/pricing";
import type { Product } from "@/lib/catalog";

export function ProductDetail({ product }: { product: Product }) {
  const { add, lines } = useCart();
  const pricing = usePricing();
  const [selected, setSelected] = useState((product.variants.find((option) => option.stock > 0) ?? product.variants[0]).id);
  const [view, setView] = useState("full");
  const [status, setStatus] = useState("");
  const added = status === "Added to your cart.";
  const variant = product.variants.find((option) => option.id === selected) ?? product.variants[0];
  const quantity = lines.find((line) => line.productId === product.id && line.variantId === variant.id)?.quantity ?? 0;
  const soldOut = variant.stock === 0;
  const atLimit = quantity >= variant.stock;
  const views = [{ id: "full", name: "Full image" }];
  if (product.detailAlt) views.push({ id: "detail", name: "Close-up" });

  return (
    <div className="detail-grid">
      <div>
        <div className="gallery-main">
          <Image key={view} src={productImage(product.id, view, product)} unoptimized={Boolean(view === "detail" ? product.detailImage : product.image)} alt={view === "detail" ? product.detailAlt : product.alt} fill preload={view === "full"} sizes="(max-width: 700px) 100vw, 55vw" className="object-cover gallery-image" />
        </div>
        {views.length > 1 && <div className="gallery-thumbs" aria-label="Image views">
          {views.map((entry) => <button key={entry.id} type="button" className="gallery-thumb" aria-label={entry.name} aria-pressed={view === entry.id} onClick={() => setView(entry.id)}>
            <Image src={productImage(product.id, entry.id, product)} unoptimized={Boolean(entry.id === "detail" ? product.detailImage : product.image)} alt="" fill sizes="65px" className="object-cover" />
          </button>)}
        </div>}
      </div>
      <div className="detail-copy">
        <Link href={"/shop?category=" + product.category} className="product-category text-link">{categoryName(product.category)}</Link>
        <h1 className="page-title">{product.name}</h1>
        <p className="detail-price" aria-live="polite">{localMoney(variant.price, pricing)}</p>
        <p className="detail-description">{product.description}</p>
        {product.option && <fieldset className="variant-set">
          <legend>{product.option}</legend>
          <div className="variant-options">
            {product.variants.map((option) => <label className="variant-choice" key={option.id}>
              <input type="radio" name="variant" value={option.id} checked={variant.id === option.id} onChange={() => { setSelected(option.id); setStatus(""); }} />
              <span>{option.name}{option.stock === 0 && " (sold out)"}</span>
            </label>)}
          </div>
        </fieldset>}
        <p className="stock-label" data-unavailable={soldOut} aria-live="polite">{soldOut ? "Out of stock" : atLimit ? "All available stock is in your cart" : "In stock"}</p>
        <button type="button" className="button w-full sm:w-auto" disabled={atLimit} onClick={() => {
          setStatus(add(product.id, variant.id, variant.stock) ? "Added to your cart." : "The selected quantity is no longer available.");
        }}><ShoppingBag size={19} aria-hidden="true" /> Add to Cart</button>
        <div className="mt-3 flex min-h-6 flex-wrap items-baseline gap-x-3 text-sm"><p className="add-status" role="status">{added && <Check className="added-mark" size={15} aria-hidden="true" />}{status}</p>{added && <Link href="/cart" className="text-link">View cart</Link>}</div>
      </div>
    </div>
  );
}

