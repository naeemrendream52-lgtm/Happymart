import Image from "next/image";
import Link from "next/link";
import { Droplets, Leaf, Sprout } from "lucide-react";
import { ProductCard } from "@/components/storefront";
import { categories, productImage } from "@/lib/catalog";
import { getPublishedProducts } from "@/lib/catalog-db";

export default async function Home() {
  const featured = (await getPublishedProducts()).filter((product) => product.featured);
  return (
    <>
      <section className="shell hero-wrap" aria-labelledby="hero-title">
        <div className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><Leaf size={15} aria-hidden="true" /> THE INDOOR PLANT SHOP</p>
            <h1 id="hero-title">Make room<br /> for <em>green.</em></h1>
            <p className="hero-description">Bring the outside in with easy-to-love houseplants, beautiful pots, and the essentials to help them grow.</p>
            <Link className="button button-light" href="/shop">Shop now</Link>
          </div>
          <div className="hero-image">
            <Image src="/images/hero.webp" alt="Sunlit monstera and other houseplants in terracotta pots on a wooden console" fill sizes="(max-width: 700px) 100vw, 58vw" preload className="object-cover" />
          </div>
        </div>
        <ul className="hero-support" aria-label="Collections">
          <li><Link href="/shop?category=houseplants"><Sprout size={20} aria-hidden="true" /> Indoor plants</Link></li>
          <li><Link href="/shop?category=planters"><Leaf size={19} aria-hidden="true" /> Pots with personality</Link></li>
          <li><Link href="/shop?category=plant-care"><Droplets size={19} aria-hidden="true" /> Everyday plant care</Link></li>
        </ul>
      </section>

      <section className="shell home-section" id="collections" aria-labelledby="collections-title">
        <div className="section-heading"><h2 id="collections-title">Shop by category</h2><Link className="text-link" href="/shop">View all products</Link></div>
        <div className="category-grid">
          {categories.map((category) => (
            <Link key={category.id} href={"/shop?category=" + category.id} className="category-card group">
              <div className="category-photo"><Image src={productImage(category.image)} fill sizes="(max-width: 600px) 36vw, 33vw" alt={category.alt} className="object-cover transition-transform duration-500 group-hover:scale-105" /></div>
              <div className="category-copy"><h3>{category.name}</h3><p>{category.description}</p></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell home-section featured" aria-labelledby="featured-title">
        <div className="section-heading"><h2 id="featured-title">Featured plants</h2><Link className="text-link" href="/shop">Shop the collection</Link></div>
        <div className="product-grid">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>
    </>
  );
}

