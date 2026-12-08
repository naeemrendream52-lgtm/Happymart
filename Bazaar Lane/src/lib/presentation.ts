import { parseProductMediaPath } from "./product-media";

export const cities = {
  Karachi: { fee: 149, eta: "1–2 business days" },
  Lahore: { fee: 179, eta: "2–3 business days" },
  Islamabad: { fee: 189, eta: "2–3 business days" },
  Rawalpindi: { fee: 189, eta: "2–3 business days" },
  Faisalabad: { fee: 199, eta: "2–4 business days" },
  Multan: { fee: 199, eta: "2–4 business days" },
  Peshawar: { fee: 229, eta: "3–5 business days" },
  Quetta: { fee: 249, eta: "3–5 business days" },
};
export type City = keyof typeof cities;
export function isCity(value: string): value is City {
  return Object.hasOwn(cities, value);
}
export const money = (amount: number) => "Rs. " + new Intl.NumberFormat("en-PK",{maximumFractionDigits:0}).format(amount);
export const storeCategories = [
  ["electronics","Electronics"],["mobile-accessories","Mobile accessories"],["fashion","Fashion"],
  ["beauty","Beauty"],["home","Home"],["groceries","Groceries"],
];
export const shipmentStatuses = ["Placed", "Packed", "Shipped", "Delivered"] as const;
const pakistanDateTime = new Intl.DateTimeFormat("en-PK", {dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Karachi"});
export function formatPakistanDateTime(date:Date) { return pakistanDateTime.format(date)+" PKT"; }
export function catalogImage(value: string) {
  return /^\/catalog\/\d{1,3}\.webp$/.test(value) || /^https:\/\//.test(value) || parseProductMediaPath(value) ? value : "/product-placeholder.svg";
}
