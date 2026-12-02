"use client";

import { Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/storefront";
import { useCart } from "@/components/cart-provider";

export function Header() {
  const { lines } = useCart();
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="announcement"><span aria-hidden="true">✿</span> Indoor plants, pots & care essentials</div>
      <div className="shell header-inner">
        <Brand />
        <nav aria-label="Main navigation" className="main-nav">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
          <Link href="/shop" aria-current={pathname === "/shop" ? "page" : undefined}>Shop all</Link>
          <Link href="/#collections">Collections</Link>
        </nav>
        <div className="header-actions">
          <Link className="icon-button" href="/shop#search" aria-label="Search shop"><Search size={21} /></Link>
          <Link className="icon-button bag-link" href="/cart" aria-label={"Cart, " + count + (count === 1 ? " item" : " items")}><ShoppingBag size={21} /><span aria-hidden="true">{count}</span></Link>
        </div>
      </div>
    </header>
  );
}

