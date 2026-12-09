import type { Metadata } from "next";
import { Footer,Header } from "@/components/store";
import { categories } from "@/lib/catalog";
import "./globals.css";
import "./motion.css";
export const metadata:Metadata={title:{default:"Bazaar Lane | Pakistan’s online marketplace",template:"%s | Bazaar Lane"},description:"Shop independent sellers across Pakistan. Tech, style and everyday essentials in one place."};
export const dynamic="force-dynamic";
export default async function Layout({children}:{children:React.ReactNode}) {
  const menu=await categories().catch(()=>[]);
  return <html lang="en-PK"><body><a className="skip" href="#main">Skip to content</a><Header categories={menu}/><main id="main" tabIndex={-1}>{children}</main><Footer/></body></html>;
}
