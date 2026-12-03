import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/storefront";
import { HeroMotion } from "@/components/store-motion";
import { categories, productImage } from "@/lib/catalog";
import { getPublishedProducts } from "@/lib/catalog-db";
import { getStoreMarket } from "@/lib/store-market";

export default async function Home() {
  const [products, { pricing }] = await Promise.all([getPublishedProducts(), getStoreMarket()]);
  const featured = products.filter((product) => product.featured);

  return (
    <>
      <section className="shell hero-wrap" aria-labelledby="hero-title">
        <div className="hero">
          <div className="hero-copy">
            <p className="eyebrow">THE MENSWEAR COLLECTION</p>
            <h1 id="hero-title">Everyday<br /> <em>menswear.</em></h1>
            <p className="hero-description">Oxford shirts, straight-leg denim, and the layers you’ll reach for when the weather turns.</p>
            <div className="hero-actions">
              <Link className="button button-light" href="/shop">Shop now</Link>
              <Link className="button hero-secondary" href="/shop?category=suits">Explore suits</Link>
            </div>
          </div>
          <HeroMotion>
            <Image src="/images/menswear-hero.webp" alt="Man wearing a charcoal overshirt and ivory knit in a sunlit concrete studio" fill sizes="(max-width: 700px) 100vw, 57vw" preload className="object-cover" />
          </HeroMotion>
        </div>
      </section>

      <section className="shell home-section" id="collections" aria-labelledby="collections-title">
        <div className="section-heading" data-reveal><h2 id="collections-title">Shop by category</h2><Link className="text-link" href="/shop">View all products</Link></div>
        <div className="category-grid">
          {categories.map((category) => (
            <Link key={category.id} href={"/shop?category=" + category.id} className="category-card" data-reveal>
              <div className="category-photo"><Image src={productImage(category.image)} fill sizes="(max-width: 420px) 38vw, (max-width: 900px) 50vw, 20vw" alt={category.alt} className="object-cover" /></div>
              <div className="category-copy"><h3>{category.name}</h3><p>{category.description}</p></div>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="shell home-section featured" aria-labelledby="featured-title">
          <div className="section-heading" data-reveal><h2 id="featured-title">Featured pieces</h2><Link className="text-link" href="/shop">Shop the collection</Link></div>
          <div className="product-grid">{featured.map((product) => <ProductCard key={product.id} product={product} pricing={pricing} />)}</div>
        </section>
      )}
    </>
  );
}
