"use client";

import { useEffect, useState } from "react";

const WORDS = ["allergies", "medications", "decisions", "follow-ups"];

/** Chip in the hero sentence that cycles through the memory categories. */
export default function RotatingWord() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-primary/30 text-primary-light font-medium">
      {WORDS[index]}
    </span>
  );
}
