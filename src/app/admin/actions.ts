"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { adminConfigured, endAdminSession, requireAdmin, startAdminSession } from "@/lib/admin-auth";
import { categories } from "@/lib/catalog";
import type { Product, Variant } from "@/lib/catalog";
import { getCatalogListing, imageHash, mediaUrl, newProductId, saveCatalogListing } from "@/lib/catalog-db";
import type { CatalogImage } from "@/lib/catalog-db";

type FormState = { error: string };

export async function signIn(_previous: FormState, form: FormData): Promise<FormState> {
  if (!adminConfigured()) return { error: "Admin credentials need to be configured on the server." };
  if (!(await startAdminSession(form.get("password")))) return { error: "That password didn’t match. Try again." };
  redirect("/admin");
}

export async function signOut() {
  await endAdminSession();
  redirect("/admin/login");
}

const inputError = (message: string) => new InputError(message);
class InputError extends Error {}

function readText(form: FormData, key: string, label: string, limit: number, required = true) {
  const raw = form.get(key);
  const value = typeof raw === "string" ? raw.trim() : "";
  if ((required && !value) || value.length > limit) {
    throw inputError(label + " must " + (required ? "be between 1 and " : "be at most ") + limit + " characters.");
  }
  return value;
}

function readVariants(form: FormData, original: Product | undefined): Variant[] {
  const ids = form.getAll("variantId");
  const names = form.getAll("variantName");
  const prices = form.getAll("variantPrice");
  const stocks = form.getAll("variantStock");
  if (ids.length < 1 || ids.length > 12 || [names, prices, stocks].some((values) => values.length !== ids.length)) {
    throw inputError("Each product needs between 1 and 12 complete variants.");
  }
  const usedIds = new Set<string>();

  return ids.map((oldId, index) => {
    const name = names[index];
    const price = prices[index];
    const stock = stocks[index];
    if (typeof name !== "string" || !name.trim() || name.trim().length > 60 ||
        typeof price !== "string" || !/^\d{1,5}(?:\.\d{1,2})?$/.test(price) || Number(price) <= 0 ||
        typeof stock !== "string" || !/^\d{1,6}$/.test(stock)) {
      throw inputError("Enter a variant name, a positive price, and a whole-number stock quantity for variant " + (index + 1) + ".");
    }
    if (typeof oldId !== "string" || (oldId && (usedIds.has(oldId) || !original?.variants.some(({ id }) => id === oldId)))) {
      throw inputError("The variant list changed. Reload the editor and try again.");
    }
    const id = oldId || randomUUID();
    usedIds.add(id);
    return { id, name: name.trim(), price: Math.round(Number(price) * 100), stock: Number(stock) };
  });
}

async function readImage(form: FormData, field: string): Promise<CatalogImage | undefined> {
  const file = form.get(field);
  if (!(file instanceof File) || !file.size) return undefined;
  if (file.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw inputError("Upload a JPEG, PNG, or WebP image that is 4 MB or smaller.");
  }
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000 });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Unsupported image.");
    const bytes = await image.rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 87 }).toBuffer();
    return { hash: imageHash(bytes), bytes };
  } catch {
    throw inputError("The photo couldn’t be read. Choose a valid JPEG, PNG, or WebP image.");
  }
}

export async function saveProduct(id: string | null, revision: number | null, _previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();

  const stored = id ? await getCatalogListing(id) : undefined;
  if (id && (!stored || stored.revision !== revision)) return { error: "This listing changed. Reload the editor and apply your changes again." };
  const original = stored?.product;
  let target: string;

  try {
    const name = readText(form, "name", "Product name", 90);
    const description = readText(form, "description", "Description", 1600);
    const alt = readText(form, "alt", "Main photo description", 160);
    const categoryInput = form.get("category");
    const category = categories.find(({ id }) => id === categoryInput)?.id ?? (categoryInput === original?.category ? original?.category : undefined);
    if (!category) throw inputError("Choose a category from the list.");
    const variants = readVariants(form, original);
    const option = readText(form, "option", "Variant label", 25, variants.length > 1);
    const image = await readImage(form, "image");
    const detailImage = await readImage(form, "detailImage");
    if (!original && !image) throw inputError("Choose a main photo for this product.");
    const keepDetail = form.get("removeDetail") !== "on";
    const detailPath = detailImage ? mediaUrl(detailImage.hash) : keepDetail ? original?.detailImage : "";
    const hasDetail = Boolean(detailPath || (keepDetail && original?.detailAlt));
    const detailAlt = hasDetail ? readText(form, "detailAlt", "Close-up description", 160) : "";
    const status = form.get("published");
    if (status !== "draft" && status !== "published") throw inputError("Choose a valid publication status.");

    const product: Product = {
      id: id ?? newProductId(name),
      name, description, alt, detailAlt, category, variants,
      option: option || undefined,
      badge: readText(form, "badge", "Badge", 25, false) || undefined,
      featured: form.get("featured") === "on",
      image: image ? mediaUrl(image.hash) : original?.image,
      detailImage: detailPath,
    };
    const assets = [image, detailImage].filter((item): item is CatalogImage => item !== undefined);
    if (!(await saveCatalogListing(product, status === "published", revision ?? undefined, assets))) {
      return { error: "This listing changed. Reload the editor and try again." };
    }
    target = product.id;
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    console.error("Admin product save failed", error);
    return { error: "The listing couldn’t be saved. Try again in a moment." };
  }

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/products/" + target);
  redirect("/admin?status=saved");
}
