export const storeName = "Happy Mart";
export const currency = "USD";

export const categories = [
  { id: "houseplants", name: "Houseplants", description: "From first plants to statement leaves", image: "pothos", alt: "Trailing golden pothos in a clay pot" },
  { id: "planters", name: "Pots & planters", description: "A good home for every plant", image: "terracotta", alt: "Terracotta pot with a matching saucer" },
  { id: "plant-care", name: "Plant care", description: "Tools for happy, healthy plants", image: "watering-can", alt: "Forest green watering can with a long spout" },
] as const;

type Category = (typeof categories)[number]["id"];

export type Variant = {
  id: string;
  name: string;
  price: number;
  stock: number;
};

export type Product = {
  id: string;
  name: string;
  category: Category;
  alt: string;
  detailAlt: string;
  image?: string;
  detailImage?: string;
  description: string;
  option?: string;
  badge?: string;
  featured?: boolean;
  variants: Variant[];
};

export const products: Product[] = [
  {
    id: "monstera", name: "Monstera Deliciosa", category: "houseplants", featured: true, badge: "Statement plant",
    alt: "Monstera with broad split green leaves in a tan pot",
    detailAlt: "Close-up of monstera leaves with deep splits",
    description: "Big, sculptural leaves turn an empty corner into something worth looking at. Give this Monstera bright, indirect light and water when the top inch of soil feels dry.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 2800, stock: 8 }, { id: "medium", name: 'Medium · 6”', price: 4200, stock: 5 }, { id: "large", name: 'Large · 8”', price: 6200, stock: 0 }],
  },
  {
    id: "snake-plant", name: "Snake Plant", category: "houseplants", featured: true, badge: "Easy care",
    alt: "Snake plant with tall green and yellow leaves in an ivory pot",
    detailAlt: "Close-up of striped snake plant leaves with yellow edges",
    description: "Upright, striped leaves bring a little architecture to a shelf. This easygoing plant tolerates lower light and prefers its soil to dry between waterings.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 2400, stock: 10 }, { id: "medium", name: 'Medium · 6”', price: 3600, stock: 6 }],
  },
  {
    id: "pothos", name: "Golden Pothos", category: "houseplants", featured: true,
    alt: "Golden pothos with cascading heart-shaped leaves in a clay pot",
    detailAlt: "Close-up of heart-shaped pothos leaves with gold streaks",
    description: "A trailing vine with heart-shaped leaves and splashes of gold. Set it on a high shelf where the stems have room to spill over.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 1800, stock: 12 }, { id: "medium", name: 'Medium · 6”', price: 2900, stock: 4 }],
  },
  {
    id: "rubber-plant", name: "Rubber Plant", category: "houseplants", featured: true,
    alt: "Rubber plant with glossy oval leaves in a beige pot",
    detailAlt: "Close-up of glossy rubber plant leaves and a red new shoot",
    description: "Deep green, glossy leaves and a tidy upright shape. Grow it near a bright window with filtered light and let the top of the soil dry before watering.",
    option: "Size", variants: [{ id: "medium", name: 'Medium · 6”', price: 3400, stock: 7 }],
  },
  {
    id: "zz-plant", name: "ZZ Plant", category: "houseplants",
    alt: "ZZ plant with glossy paired leaves in a sage pot",
    detailAlt: "Close-up of paired, waxy ZZ plant leaflets",
    description: "An adaptable houseplant with arching stems and waxy leaves. It stores water in its roots, so it can handle the occasional missed watering.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 2600, stock: 4 }],
  },
  {
    id: "ribbed-planter", name: "Ribbed Ceramic Planter", category: "planters",
    alt: "Matte cream ribbed ceramic planter and saucer",
    detailAlt: "Close-up of the cream ceramic planter rim and vertical ribbing",
    description: "A tactile ceramic planter with a drainage hole and a matching saucer. Its low-key texture pairs well with bold foliage.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 2000, stock: 6 }, { id: "medium", name: 'Medium · 6”', price: 2800, stock: 4 }],
  },
  {
    id: "terracotta", name: "Classic Terracotta Pot", category: "planters",
    alt: "Orange terracotta planter with a matching saucer",
    detailAlt: "Close-up of the terracotta pot rim and textured clay",
    description: "Unglazed clay lets excess moisture evaporate more easily. This classic pot comes with a coordinating saucer and a drainage hole.",
    option: "Size", variants: [{ id: "small", name: 'Small · 4”', price: 1400, stock: 9 }, { id: "medium", name: 'Medium · 6”', price: 1900, stock: 3 }],
  },
  {
    id: "watering-can", name: "Long-Spout Watering Can", category: "plant-care",
    alt: "Matte forest green metal watering can with a narrow spout",
    detailAlt: "Close-up of the watering can handle, fill opening, and spout",
    description: "A slender spout makes it easier to water right at the soil line. The compact steel body is easy to carry and holds one liter.",
    option: "Color", variants: [{ id: "forest", name: "Forest green", price: 3200, stock: 8 }],
  },
  {
    id: "brass-mister", name: "Brass Plant Mister", category: "plant-care",
    alt: "Round brass plant mister with a pump and finger loop",
    detailAlt: "Close-up of the brass mister pump, loop, and nozzle",
    description: "A small brass mister with a finger loop and a fine spray. Keep it beside your plants for spot misting and propagation.",
    variants: [{ id: "brass", name: "Brass", price: 2200, stock: 0 }],
  },
];

const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency });

export const money = (cents: number) => formatter.format(cents / 100);
export const categoryName = (id: Category) => categories.find((category) => category.id === id)?.name;
export function productImage(id: string, view = "full", product?: Pick<Product, "image" | "detailImage">) {
  if (view === "detail" && product?.detailImage) return product.detailImage;
  if (view === "detail" && product?.detailImage !== "") return "/images/" + id + "-detail.webp";
  return product?.image ?? "/images/" + id + ".webp";
}
export const startingPrice = (product: Product) => Math.min(...product.variants.map((variant) => variant.price));

