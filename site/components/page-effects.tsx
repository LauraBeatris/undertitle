"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Hides the call-to-action strip while something that repeats it or sits under it is on screen:
 * the closing section, which holds the same link, and the footer on every page.
 */
export function PageEffects() {
  const pathname = usePathname();

  useEffect(() => {
    const targets = [document.getElementById("end"), document.getElementById("site-footer")].filter(
      (el): el is HTMLElement => el !== null,
    );
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
        document.body.classList.toggle("at-end", visible.size > 0);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    targets.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      document.body.classList.remove("at-end");
    };
  }, [pathname]);

  return null;
}
