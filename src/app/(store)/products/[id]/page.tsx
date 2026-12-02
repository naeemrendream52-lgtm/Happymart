import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail";
import { getPublishedProduct } from "@/lib/catalog-db";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getPublishedProduct((await params).id);
  return product ? { title: product.name, description: product.description } : {};
}

export default async function ProductPage({ params }: Props) {
  const product = await getPublishedProduct((await params).id);
  if (!product) notFound();

  return (
    <div className="shell page-space">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/shop">Shop</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span></nav>
      <ProductDetail product={product} />
    </div>
  );
}

