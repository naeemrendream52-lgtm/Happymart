import { baseCurrency, displayMoney } from "@/lib/pricing";

export const storeName = "Happy Mart";
export const currency = baseCurrency;

export const categories = [
  { id: "shirts", name: "Shirts & polos", description: "Button-downs and casual collars", image: "oxford-shirt", alt: "Ivory Oxford button-down shirt" },
  { id: "pants", name: "Pants & jeans", description: "Tailored trousers, chinos, and denim", image: "straight-jeans", alt: "Straight-cut indigo jeans" },
  { id: "activewear", name: "Activewear", description: "Training tees and stretch joggers", image: "training-tee", alt: "Stone short-sleeve training tee" },
  { id: "suits", name: "Three-piece suits", description: "Jacket, waistcoat, and trousers", image: "three-piece-suit", alt: "Charcoal three-piece suit set" },
  { id: "winter", name: "Winter layers", description: "Warm outerwear and overshirts", image: "wool-overshirt", alt: "Tobacco wool-blend overshirt" },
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
  category: Category | "houseplants" | "planters" | "plant-care";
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

const sizes = [
  ["small", "Small (S)"],
  ["medium", "Medium (M)"],
  ["large", "Large (L)"],
  ["extra-large", "Extra large (XL)"],
] as const;

function standardSizes(price: number, stock = [12, 15, 10, 6]): Variant[] {
  return sizes.map(([id, name], index) => ({ id, name, price, stock: stock[index] }));
}

function waistSizes(price: number): Variant[] {
  return ["28", "30", "32", "34", "36", "38"].map((waist, index) => ({
    id: waist, name: waist + "W × 32L", price, stock: [4, 7, 14, 12, 6, 3][index],
  }));
}

export const products: Product[] = [
  {
    id: "oxford-shirt", name: "Classic Oxford Shirt", category: "shirts", featured: true,
    alt: "Ivory long-sleeved Oxford shirt with a button-down collar",
    detailAlt: "Close-up of the ivory Oxford collar and woven cotton",
    description: "An ivory button-down in textured cotton Oxford. The regular fit leaves room through the shoulders, and a curved hem works tucked or untucked.",
    option: "Size", variants: standardSizes(4200, [14, 20, 0, 8]),
  },
  {
    id: "striped-poplin", name: "Striped Poplin Shirt", category: "shirts",
    alt: "Light blue and white striped poplin shirt with a pointed collar",
    detailAlt: "Close-up of the blue pinstriped poplin cuff",
    description: "A lightweight cotton-poplin shirt with fine blue stripes, a pointed collar, and button cuffs. Cut straight through the body for easy layering.",
    option: "Size", variants: standardSizes(4800),
  },
  {
    id: "pique-polo", name: "Everyday Piqué Polo", category: "shirts", featured: true,
    alt: "Midnight navy short-sleeved piqué polo",
    detailAlt: "Close-up of the navy piqué collar and button placket",
    description: "A navy polo in textured cotton piqué with a ribbed collar and side vents. The regular fit pairs easily with chinos or denim.",
    option: "Size", variants: standardSizes(3400),
  },
  {
    id: "tapered-chino", name: "Tapered Chino", category: "pants",
    alt: "Olive tapered chinos with slanted front pockets",
    detailAlt: "Close-up of olive chino twill and a front pocket seam",
    description: "An olive cotton-twill chino with a mid-rise waist and a gentle taper below the knee. Finished with angled front pockets and back welt pockets.",
    option: "Waist × inseam", variants: waistSizes(5800),
  },
  {
    id: "pleated-trousers", name: "Pleated Trousers", category: "pants",
    alt: "Charcoal trousers with front pleats and a tailored leg",
    detailAlt: "Close-up of the charcoal trouser waistband and pleats",
    description: "Charcoal trousers with front pleats, a straight leg, and a pressed crease. The pleats give you more room through the thigh.",
    option: "Waist × inseam", variants: waistSizes(7200),
  },
  {
    id: "straight-jeans", name: "Straight-Leg Indigo Jeans", category: "pants", featured: true,
    alt: "Dark indigo denim jeans with a straight leg",
    detailAlt: "Close-up of the indigo denim pocket, rivet, and stitching",
    description: "A dark indigo five-pocket jean with a mid rise and a straight leg. The clean wash works with both everyday shirts and heavier layers.",
    option: "Waist × inseam", variants: waistSizes(6400),
  },
  {
    id: "washed-black-jeans", name: "Washed Black Jeans", category: "pants",
    alt: "Washed black denim jeans with a slim tapered leg",
    detailAlt: "Close-up of washed black denim and pocket stitching",
    description: "A washed black jean with a slim thigh and tapered ankle. The softened wash brings out the seams and five-pocket construction.",
    option: "Waist × inseam", variants: waistSizes(6600),
  },
  {
    id: "training-tee", name: "Dry-Knit Training Tee", category: "activewear",
    alt: "Stone-gray short-sleeved performance T-shirt",
    detailAlt: "Close-up of the gray performance knit and shoulder seam",
    description: "A light stone-gray training tee with a breathable knit and a crew neck. The regular fit leaves room for movement.",
    option: "Size", variants: standardSizes(2800),
  },
  {
    id: "track-joggers", name: "Stretch Track Joggers", category: "activewear",
    alt: "Graphite tapered track joggers with zip pockets",
    detailAlt: "Close-up of a zipped pocket in graphite stretch fabric",
    description: "Graphite joggers in stretch fabric with a drawcord waist, tapered legs, and zip pockets for carrying essentials.",
    option: "Size", variants: standardSizes(5200),
  },
  {
    id: "three-piece-suit", name: "Charcoal Three-Piece Suit", category: "suits",
    alt: "Matching charcoal suit jacket, waistcoat, and trousers",
    detailAlt: "Close-up of the charcoal jacket lapel and matching waistcoat",
    description: "A coordinated three-piece suit with a notch-lapel jacket, matching waistcoat, and tailored trousers. Sizes list jacket chest and trouser waist in inches.",
    option: "Chest × waist", variants: [
      { id: "36-30", name: "36R / 30W", price: 22900, stock: 3 },
      { id: "38-32", name: "38R / 32W", price: 22900, stock: 7 },
      { id: "40-34", name: "40R / 34W", price: 22900, stock: 6 },
      { id: "42-36", name: "42R / 36W", price: 22900, stock: 4 },
      { id: "44-38", name: "44R / 38W", price: 22900, stock: 2 },
    ],
  },
  {
    id: "quilted-puffer", name: "Quilted Puffer Jacket", category: "winter", featured: true,
    alt: "Black matte puffer jacket with horizontal quilting",
    detailAlt: "Close-up of a black quilted panel and front zipper",
    description: "A black quilted jacket with a stand collar, full front zip, and insulated panels. Cut with room for a sweatshirt or midweight knit.",
    option: "Size", variants: standardSizes(9800),
  },
  {
    id: "wool-overshirt", name: "Wool-Blend Overshirt", category: "winter",
    alt: "Tobacco brown wool-blend button-front overshirt with chest pockets",
    detailAlt: "Close-up of the tobacco overshirt collar and wool-blend texture",
    description: "A tobacco-brown wool-blend overshirt with a brushed finish, chest pockets, and a relaxed fit. Wear it open over a tee or buttoned under a coat.",
    option: "Size", variants: standardSizes(7900),
  },
];

export const money = (cents: number) => displayMoney(cents, currency);
export const categoryName = (id: Product["category"]) => categories.find((category) => category.id === id)?.name ?? "Other";

export function productImage(id: string, view = "full", product?: Pick<Product, "image" | "detailImage">) {
  if (view === "detail" && product?.detailImage) return product.detailImage;
  if (view === "detail" && product?.detailImage !== "") return "/images/" + id + "-detail.webp";
  return product?.image ?? "/images/" + id + ".webp";
}

export const startingPrice = (product: Product) => Math.min(...product.variants.map((variant) => variant.price));
