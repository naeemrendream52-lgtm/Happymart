import type { Product } from "@/lib/catalog";

export type CartLine = { productId: string; variantId: string; quantity: number };

export function resolveLine(line: CartLine, products: Product[]) {
  const product = products.find(({ id }) => id === line.productId);
  const variant = product?.variants.find((option) => option.id === line.variantId);
  return product && variant ? { ...line, product, variant } : null;
}

export function resolveCart(lines: CartLine[], products: Product[]) {
  return lines.flatMap((line) => {
    const resolved = resolveLine(line, products);
    return resolved ? [resolved] : [];
  });
}

export const lineKey = (line: Pick<CartLine, "productId" | "variantId">) => line.productId + "/" + line.variantId;

