"use client";

import { useEffect } from "react";

/** Page-wide behaviour: the glass shine that follows the pointer, and scroll state for the nav and the dock. */
export function PageEffects() {
  useEffect(() => {
    const cleanups: (() => void)[] = [];

    document.querySelectorAll<HTMLElement>("[data-shine]").forEach((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
        el.style.setProperty("--shine", "1");
      };
      const leave = () => el.style.setProperty("--shine", "0");
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      });
    });

    const onScroll = () => document.body.classList.toggle("scrolled", window.scrollY > 480);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    cleanups.push(() => window.removeEventListener("scroll", onScroll));

    const end = document.getElementById("end");
    if (end) {
      const io = new IntersectionObserver(([entry]) => document.body.classList.toggle("at-end", entry.isIntersecting), {
        rootMargin: "0px 0px -10% 0px",
      });
      io.observe(end);
      cleanups.push(() => io.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
