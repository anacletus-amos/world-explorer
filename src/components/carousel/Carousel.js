"use client";

import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Carousel({ label = "Featured items", children }) {
  const viewportRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const update = () => {
    const el = viewportRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const scrollBy = (dir) => {
    const el = viewportRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * Math.max(300, el.clientWidth * 0.85), behavior: reduce ? "auto" : "smooth" });
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); scrollBy(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); scrollBy(-1); }
  };

  return (
    <div className="carousel" aria-roledescription="carousel" aria-label={label}>
      <div
        className="carousel__viewport"
        ref={viewportRef}
        onScroll={update}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label={`${label}, scrollable — use arrow buttons, arrow keys, or scroll`}
      >
        <div className="carousel__track">{children}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem" }}>
        <div className="carousel__controls">
          <button type="button" className="carousel__btn" onClick={() => scrollBy(-1)} disabled={!canPrev} aria-label="Scroll backwards">
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="carousel__btn" onClick={() => scrollBy(1)} disabled={!canNext} aria-label="Scroll forwards">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
