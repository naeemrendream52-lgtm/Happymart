import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type { Product } from "@/lib/catalog";

export type CatalogListing = { product: Product; published: boolean; revision: number };
export type CatalogImage = { hash: string; bytes: Buffer };

export const mediaUrl = (hash: string) => "/catalog-media/" + hash;
export const imageHash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

export function newProductId(name: string) {
  const slug = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
  return (slug || "product") + "-" + randomUUID().slice(0, 8);
}
