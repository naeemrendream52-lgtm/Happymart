import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Happy Mart | Everyday menswear", template: "%s | Happy Mart" },
  description: "Shop men’s shirts, polos, trousers, jeans, activewear, three-piece suits, and winter layers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}

