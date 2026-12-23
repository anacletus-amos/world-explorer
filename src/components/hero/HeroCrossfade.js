"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";

/**
 * Subtle automatic hero crossfade between verified photographs.
 * - Slide 1 is rendered by the server and visible immediately (no JS needed
 *   for first paint; the page title/lead are never gated on this).
 * - Rotation pauses when the tab is hidden or the hero scrolls off-screen.
 * - prefers-reduced-motion: never rotates (single still photograph).
 * - No arrows, dots or playback controls (per hero design spec).
 * The stack is aria-hidden decoration; each caption is plain text beside it.
 */
export default function HeroCrossfade({ slides = [], intervalMs = 6500 }) {
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let timer = null;
    let visible = true;
    const start = () => {
      if (timer || document.hidden || !visible) return;
      timer = setInterval(() => {
        if (!document.hidden && visible) setActive((i) => (i + 1) % slides.length);
      }, intervalMs);
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const onVis = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener("visibilitychange", onVis);
    const el = rootRef.current;
    let io = null;
    if (el && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.08 });
      io.observe(el);
    } else {
      start();
    }
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
      if (io && el) io.unobserve(el);
    };
  }, [slides.length, intervalMs]);

  if (!slides.length) return null;
  const caption = slides[active]?.caption || slides.find((s) => s.caption)?.caption || null;

  return (
    <div ref={rootRef} style={{ position: "absolute", inset: 0 }}>
      <div className="hero__slides" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.imageUrl + i} className={`hero__slide${i === active ? " is-active" : ""}`}>
            <Image src={s.imageUrl} alt="" fill sizes="100vw" priority={i === 0} />
          </div>
        ))}
      </div>
      {caption ? (
        <div className="container" style={{ height: "100%", display: "flex", alignItems: "flex-end", pointerEvents: "none" }}>
          <p className="hero__caption" style={{ marginBottom: "1.1rem" }}>
            <Camera size={15} aria-hidden="true" /> {caption}
          </p>
        </div>
      ) : null}
    </div>
  );
}
