"use client";

import { useEffect } from "react";

/** Adds scroll reveals and a restrained pointer glow to marked landing elements. */
export default function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector("[data-landing-motion]");
    if (!root) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-landing-card]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reducedMotion && "IntersectionObserver" in window) {
      root.classList.add("landing-motion-ready");
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -36px 0px" },
      );
      targets.forEach((target) => observer.observe(target));

      const handlePointerMove = (event: PointerEvent) => {
        const card = event.currentTarget as HTMLElement;
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        card.style.setProperty("--pointer-x", `${x * 100}%`);
        card.style.setProperty("--pointer-y", `${y * 100}%`);
      };

      const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (hasFinePointer) {
        cards.forEach((card) => card.addEventListener("pointermove", handlePointerMove));
      }
      return () => {
        observer.disconnect();
        if (hasFinePointer) {
          cards.forEach((card) => card.removeEventListener("pointermove", handlePointerMove));
        }
        root.classList.remove("landing-motion-ready");
        targets.forEach((target) => target.classList.remove("is-visible"));
      };
    }
  }, []);

  return null;
}
