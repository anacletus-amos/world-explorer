"use client";

import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const AUTO_ADVANCE_MS = 4200; // pause between automatic slides
const SETTLE_MS = 900; // how long a scroll we started stays "ours"

/**
 * Horizontal card carousel with optional auto-advance.
 *
 * The auto-slider advances one viewport-step at a time and loops back to the
 * start when it reaches the end. It pauses whenever the user is interacting
 * (hover, focus, manual scroll/touch), when the tab is hidden, when the
 * carousel is off-screen, and it is disabled entirely for people who prefer
 * reduced motion. Arrow buttons, arrow keys and manual scrolling keep full
 * control at all times.
 */
export default function Carousel({ label = "Featured items", children }) {
  const viewportRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [motionOk, setMotionOk] = useState(false);

  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const userScrolledRef = useRef(false);
  const inViewRef = useRef(false);
  const programmaticRef = useRef(false);
  const settleTimerRef = useRef(null);

  const update = () => {
    const el = viewportRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const onScroll = () => {
    // A scroll we did not trigger came from the user (wheel, touch, scrollbar):
    // stop auto-advancing until they move away from the carousel again.
    if (!programmaticRef.current) userScrolledRef.current = true;
    update();
  };

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Respect prefers-reduced-motion (and react if it changes live).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotionOk(!mq.matches);
    sync();
    if (mq.addEventListener) mq.addEventListener("change", sync);
    else mq.addListener(sync);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", sync);
      else mq.removeListener(sync);
    };
  }, []);

  // Only slide what the user can actually see.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      inViewRef.current = true;
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => { inViewRef.current = entry.isIntersecting; },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-advance.
  useEffect(() => {
    if (!motionOk) return undefined;
    const id = window.setInterval(() => {
      const el = viewportRef.current;
      if (!el || document.hidden || !inViewRef.current) return;
      if (hoveredRef.current || focusedRef.current || userScrolledRef.current) return;
      if (el.scrollWidth <= el.clientWidth + 4) return; // nothing to slide

      programmaticRef.current = true;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
        // End reached: loop back to the first card with an instant rewind so
        // the whole row does not visibly fly backwards.
        el.scrollTo({ left: 0, behavior: "auto" });
      } else {
        el.scrollBy({ left: Math.max(300, el.clientWidth * 0.85), behavior: "smooth" });
      }
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        programmaticRef.current = false;
      }, SETTLE_MS);
    }, AUTO_ADVANCE_MS);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(settleTimerRef.current);
    };
  }, [motionOk]);

  const scrollBy = (dir) => {
    const el = viewportRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    programmaticRef.current = true;
    el.scrollBy({ left: dir * Math.max(300, el.clientWidth * 0.85), behavior: reduce ? "auto" : "smooth" });
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      programmaticRef.current = false;
    }, SETTLE_MS);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); scrollBy(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); scrollBy(-1); }
  };

  return (
    <div
      className="carousel"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={() => { hoveredRef.current = true; }}
      onPointerLeave={() => {
        hoveredRef.current = false;
        userScrolledRef.current = false; // interaction over: resume auto-slider
      }}
      onFocus={() => { focusedRef.current = true; }}
      onBlur={() => { focusedRef.current = false; }}
    >
      <div
        className="carousel__viewport"
        ref={viewportRef}
        onScroll={onScroll}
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
