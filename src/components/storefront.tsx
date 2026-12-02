import Image from "next/image";
import Link from "next/link";
import { Leaf, Sprout } from "lucide-react";
import { categoryName, money, productImage, startingPrice } from "@/lib/catalog";
import type { Product } from "@/lib/catalog";

export function Brand() {
  return <Link href="/" className="brand" aria-label="Happy Mart home"><span className="brand-icon"><Sprout size={21} strokeWidth={1.7} /></span>Happy Mart<span className="brand-period" aria-hidden="true">.</span></Link>;
}

export function ProductCard({ product }: { product: Product }) {
  const available = product.variants.some((variant) => variant.stock > 0);
  return (
    <Link href={"/products/" + product.id} className="group product-card">
      <div className="product-media">
        <Image src={productImage(product.id, "full", product)} unoptimized={Boolean(product.image)} alt={product.alt} fill sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        {(product.badge || !available) && <span className="product-badge">{available ? product.badge : "Sold out"}</span>}
      </div>
      <p className="product-category">{categoryName(product.category)}</p>
      <h3>{product.name}</h3>
      <p className="product-price">{product.variants.length > 1 && <span>From </span>}{money(startingPrice(product))}</p>
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell flex flex-wrap items-center justify-between gap-6">
        <div><Brand /><p className="mt-3">Houseplants, pots, and the tools to help them grow.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/shop">Shop all</Link><Link href="/shop?category=houseplants">Houseplants</Link><Link href="/cart">Cart</Link><Link href="/admin" prefetch={false}>Admin portal</Link>
        </nav>
      </div>
      <div className="shell footer-bottom"><Leaf size={15} aria-hidden="true" /> Happy Mart · USD</div>
    </footer>
  );
}

