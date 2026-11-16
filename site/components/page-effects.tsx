"use client";

import { useEffect } from "react";

/** Hides the call-to-action strip once the closing section, which repeats it, is on screen. */
export function PageEffects() {
  useEffect(() => {
    const end = document.getElementById("end");
    if (!end) return;
    const io = new IntersectionObserver(([entry]) => document.body.classList.toggle("at-end", entry.isIntersecting), {
      rootMargin: "0px 0px -10% 0px",
    });
    io.observe(end);
    return () => io.disconnect();
  }, []);

  return null;
}
