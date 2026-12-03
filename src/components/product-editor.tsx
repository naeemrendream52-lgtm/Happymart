"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, X } from "lucide-react";
import { categories, currency, productImage } from "@/lib/catalog";
import type { Product } from "@/lib/catalog";

type State = { error: string };
type EditorVariant = { key: number; id: string; name: string; price: string; stock: string };

export function ProductEditor({ product, published, save }: {
  product?: Product;
  published: boolean;
  save: (previous: State, form: FormData) => Promise<State>;
}) {
  const [state, action, pending] = useActionState(save, { error: "" });
  const [values, setValues] = useState({
    name: product?.name ?? "",
    category: product?.category ?? "",
    description: product?.description ?? "",
    alt: product?.alt ?? "",
    detailAlt: product?.detailAlt ?? "",
    option: product?.option ?? "",
    badge: product?.badge ?? "",
    published: published ? "published" : "draft",
    featured: product?.featured ?? false,
    removeDetail: false,
  });
  const [variants, setVariants] = useState<EditorVariant[]>(() => product?.variants.map((variant, key) => ({
    key, id: variant.id, name: variant.name, price: (variant.price / 100).toFixed(2), stock: String(variant.stock),
  })) ?? [{ key: 0, id: "", name: "Standard", price: "", stock: "0" }]);
  const [nextKey, setNextKey] = useState(variants.length);
  const [newDetail, setNewDetail] = useState(false);

  function field<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function changeVariant(key: number, field: "name" | "price" | "stock", value: string) {
    setVariants((current) => current.map((variant) => variant.key === key ? { ...variant, [field]: value } : variant));
  }

  return (
    <form action={action}>
      <div className="admin-editor">
        <div className="admin-editor-main">
          <section className="admin-panel admin-fields" aria-labelledby="product-details">
            <h2 id="product-details">Product details</h2>
            <div className="field"><label htmlFor="product-name">Product name</label><input className="input" id="product-name" name="name" value={values.name} onChange={(e) => field("name", e.target.value)} required maxLength={90} /></div>
            <div className="field"><label htmlFor="product-category">Category</label><select className="input" id="product-category" name="category" value={values.category} onChange={(e) => field("category", e.target.value as typeof values.category)} required>
              <option value="" disabled>Choose a category</option>
              {product && !categories.some(({ id }) => id === product.category) && <option value={product.category}>Other (current category)</option>}
              {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select></div>
            <div className="field"><label htmlFor="description">Description</label><textarea className="input" id="description" name="description" rows={5} value={values.description} onChange={(e) => field("description", e.target.value)} required maxLength={1600} /></div>
          </section>

          <section className="admin-panel admin-fields" aria-labelledby="product-variants">
            <h2 id="product-variants">Pricing and inventory</h2>
            <div className="field"><label htmlFor="option-label">Variant selector label</label><input className="input" id="option-label" name="option" placeholder="For example, Size or Color" value={values.option} onChange={(e) => field("option", e.target.value)} required={variants.length > 1} maxLength={25} /></div>
            {variants.map((variant, index) => (
              <fieldset key={variant.key} className="admin-variant">
                <legend>Variant {index + 1}</legend>
                <input type="hidden" name="variantId" value={variant.id} />
                <div className="admin-variant-fields">
                  <div className="field"><label htmlFor={"variant-name-" + variant.key}>Variant name</label><input className="input" id={"variant-name-" + variant.key} name="variantName" value={variant.name} onChange={(e) => changeVariant(variant.key, "name", e.target.value)} maxLength={60} required /></div>
                  <div className="field"><label htmlFor={"variant-price-" + variant.key}>Price ({currency})</label><input className="input" id={"variant-price-" + variant.key} name="variantPrice" type="number" inputMode="decimal" min=".01" max="99999.99" step=".01" value={variant.price} onChange={(e) => changeVariant(variant.key, "price", e.target.value)} required /></div>
                  <div className="field"><label htmlFor={"variant-stock-" + variant.key}>Stock</label><input className="input" id={"variant-stock-" + variant.key} name="variantStock" type="number" inputMode="numeric" min="0" max="999999" step="1" value={variant.stock} onChange={(e) => changeVariant(variant.key, "stock", e.target.value)} required /></div>
                  {variants.length > 1 && <button type="button" className="icon-button admin-remove" aria-label={"Remove variant " + (index + 1)} onClick={() => setVariants(variants.filter((entry) => entry.key !== variant.key))}><X size={19} aria-hidden="true" /></button>}
                </div>
              </fieldset>
            ))}
            <button type="button" className="button button-outline justify-self-start" disabled={variants.length >= 12} onClick={() => {
              setVariants([...variants, { key: nextKey, id: "", name: "", price: "", stock: "0" }]);
              setNextKey(nextKey + 1);
            }}><Plus size={16} aria-hidden="true" /> Add variant</button>
          </section>
        </div>
        <div className="admin-editor-side">
          <section className="admin-panel admin-fields" aria-labelledby="product-photos">
            <h2 id="product-photos">Photos</h2>
            <p className="admin-muted" id="photo-formats">JPEG, PNG, or WebP, up to 4 MB per photo.</p>
            {product && <div className="admin-photo-preview">
              <Image src={productImage(product.id, "full", product)} alt={product.alt} width={105} height={78} unoptimized={Boolean(product.image)} />
              {product.detailAlt && <Image src={productImage(product.id, "detail", product)} alt={product.detailAlt} width={105} height={78} unoptimized={Boolean(product.detailImage)} />}
            </div>}
            <div className="field"><label htmlFor="photo">Main photo</label><input className="input admin-file" id="photo" name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!product} aria-describedby="photo-formats" /></div>
            <div className="field"><label htmlFor="photo-alt">Main photo description</label><input className="input" id="photo-alt" name="alt" value={values.alt} onChange={(e) => field("alt", e.target.value)} required maxLength={160} /></div>
            <div className="field"><label htmlFor="detail-photo">Close-up photo (optional)</label><input className="input admin-file" id="detail-photo" name="detailImage" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-formats" onChange={(e) => setNewDetail(Boolean(e.target.files?.length))} /></div>
            <div className="field"><label htmlFor="detail-alt">Close-up description</label><input className="input" id="detail-alt" name="detailAlt" value={values.detailAlt} onChange={(e) => field("detailAlt", e.target.value)} required={newDetail || Boolean(product?.detailAlt && !values.removeDetail)} maxLength={160} /></div>
            {product?.detailAlt && <label className="admin-check"><input type="checkbox" name="removeDetail" checked={values.removeDetail} onChange={(e) => field("removeDetail", e.target.checked)} /> Remove current close-up</label>}
          </section>
          <section className="admin-panel admin-fields" aria-labelledby="product-visibility">
            <h2 id="product-visibility">Storefront visibility</h2>
            <div className="field">
              <label htmlFor="listing-status">Publication status</label>
              <select className="input" id="listing-status" name="published" value={values.published} onChange={(e) => field("published", e.target.value)}>
                <option value="draft">Draft</option><option value="published">Published</option>
              </select>
            </div>
            <p className="admin-muted">{values.published === "published" ? "Shoppers can find this listing in the store after saving." : "Only administrators can view this listing."}</p>
            <label className="admin-check"><input type="checkbox" name="featured" checked={values.featured} onChange={(e) => field("featured", e.target.checked)} /> Feature on the homepage</label>
            <div className="field"><label htmlFor="badge">Product badge (optional)</label><input className="input" id="badge" name="badge" value={values.badge} onChange={(e) => field("badge", e.target.value)} maxLength={25} /></div>
          </section>
        </div>
      </div>
      <div className="admin-save">
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <div className="flex flex-wrap gap-3">
          <button className="button" disabled={pending}>{pending ? "Saving…" : "Save product"}</button>
          <Link className="button button-outline" href="/admin">Cancel</Link>
        </div>
      </div>
    </form>
  );
}
