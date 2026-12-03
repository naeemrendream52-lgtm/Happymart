import Image from "next/image";
import Link from "next/link";
import { categoryName, productImage, startingPrice } from "@/lib/catalog";
import { localMoney } from "@/lib/pricing";
import type { Pricing, StoreCurrency } from "@/lib/pricing";
import type { Product } from "@/lib/catalog";

export function Brand() {
  return <Link href="/" className="brand" aria-label="Happy Mart home"><span className="brand-icon" aria-hidden="true">HM</span>Happy Mart</Link>;
}

export function ProductCard({ product, pricing }: { product: Product; pricing: Pricing }) {
  const available = product.variants.some((variant) => variant.stock > 0);
  const from = new Set(product.variants.map(({ price }) => price)).size > 1;

  return (
    <Link href={"/products/" + product.id} className="product-card" data-reveal>
      <div className="product-media">
        <Image src={productImage(product.id, "full", product)} unoptimized={Boolean(product.image)} alt={product.alt} fill sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw" className="object-cover" />
        {(product.badge || !available) && <span className="product-badge">{available ? product.badge : "Sold out"}</span>}
      </div>
      <div className="product-copy">
        <p className="product-category">{categoryName(product.category)}</p>
        <h3>{product.name}</h3>
        <p className="product-price">{from && <span>From </span>}{localMoney(startingPrice(product), pricing)}</p>
      </div>
    </Link>
  );
}

export function Footer({ currency }: { currency: StoreCurrency }) {
  return (
    <footer className="site-footer">
      <div className="shell flex flex-wrap items-center justify-between gap-6">
        <div><Brand /><p className="mt-3">Men’s clothing, from everyday basics to three-piece suits.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/shop">Shop all</Link><Link href="/shop?category=winter">Winter layers</Link><Link href="/cart">Cart</Link><Link href="/admin" prefetch={false}>Admin portal</Link>
        </nav>
      </div>
      <div className="shell footer-bottom">Happy Mart · {currency}</div>
    </footer>
  );
}
