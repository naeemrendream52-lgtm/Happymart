import "server-only";

import { cache } from "react";
import * as sqlite from "@/lib/catalog-sqlite";
import * as mysql from "@/lib/catalog-mysql";
import type { Product } from "@/lib/catalog";
import type { CatalogImage } from "@/lib/catalog-records";

export { imageHash, mediaUrl, newProductId } from "@/lib/catalog-records";
export type { CatalogImage, CatalogListing } from "@/lib/catalog-records";

const database = () => process.env.MYSQL_URL?.trim() ? mysql : sqlite;

export const getPublishedProducts = cache(async () => database().getPublishedProducts());
export const getPublishedProduct = cache(async (id: string) => database().getPublishedProduct(id));
export const getCatalogListings = async () => database().getCatalogListings();
export const getCatalogListing = async (id: string) => database().getCatalogListing(id);
export const getCatalogImage = async (hash: string, isAdmin: boolean) => database().getCatalogImage(hash, isAdmin);

export async function saveCatalogListing(product: Product, published: boolean, revision: number | undefined, images: CatalogImage[]) {
  return database().saveCatalogListing(product, published, revision, images);
}
