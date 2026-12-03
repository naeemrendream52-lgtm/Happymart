"use client";

import { useEffect } from "react";
import type { PointerEvent, ReactNode } from "react";
import { usePathname } from "next/navigation";

export function StoreReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const main = document.getElementById("main");
    if (!main || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const selector = "[data-reveal]:not([data-revealed])";
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-revealed", "");
        reveal.unobserve(entry.target);
      }
    }, { threshold: 0.12 });

    function observe(element: Element) {
      if (element.matches(selector)) reveal.observe(element);
      element.querySelectorAll(selector).forEach((child) => reveal.observe(child));
    }

    observe(main);
    const updates = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) observe(node);
        }
      }
    });
    updates.observe(main, { childList: true, subtree: true });

    return () => {
      updates.disconnect();
      reveal.disconnect();
    };
  }, [pathname]);

  return null;
}

export function HeroMotion({ children }: { children: ReactNode }) {
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;

    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--hero-x", (-x * 15).toFixed(1) + "px");
    event.currentTarget.style.setProperty("--hero-y", (-y * 15).toFixed(1) + "px");
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--hero-x");
    event.currentTarget.style.removeProperty("--hero-y");
  }

  return <div className="hero-image" onPointerMove={move} onPointerLeave={reset}>{children}</div>;
}
