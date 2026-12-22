"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { photoUrl } from "@/lib/images.js";

const AUTOPLAY_MS = 6000;

/**
 * Accessible hero slideshow: autoplay with pause control, previous/next,
 * slide indicators, touch swipe and reduced-motion support. Pauses on
 * hover / keyboard focus so controls never fight the visitor.
 */
export default function HeroSlideshow({ slides = [], eyebrow, title, lead, primaryCta, secondaryCta, compact = false }) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef(null);
  const count = slides.length;

  const go = useCallback((i) => {
    setIndex(((i % count) + count) % count);
  }, [count]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (count <= 1 || userPaused || hoverPaused || reducedMotion) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [count, userPaused, hoverPaused, reducedMotion]);

  if (!count) return null;
  const active = slides[index];
  const paused = userPaused || hoverPaused || reducedMotion;

  return (
    <section
      className={`hero${compact ? " hero--compact" : ""}`}
      aria-roledescription="carousel"
      aria-label={title || "Featured photography"}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={() => setHoverPaused(false)}
      onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(dx) > 48) go(dx < 0 ? index + 1 : index - 1);
        touchStartX.current = null;
      }}
    >
      <div className="hero__slides" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.id + i} className={`hero__slide${i === index ? " is-active" : ""}`}>
            <Image
              src={photoUrl(s.id, 1920)}
              alt={i === index ? s.alt || "" : ""}
              fill
              priority={i === 0}
              sizes="100vw"
            />
          </div>
        ))}
      </div>

      <div className="container hero__content-wrap" style={{ width: "100%" }}>
        <div className="hero__content">
          {eyebrow ? <p className="eyebrow hero__eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          {lead ? <p className="hero__lead">{lead}</p> : null}
          <div className="hero__ctas">
            {primaryCta ? (
              <Link href={primaryCta.href} className="btn btn--accent">
                {primaryCta.label} <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ) : null}
            {secondaryCta ? (
              <Link href={secondaryCta.href} className="btn btn--outline">{secondaryCta.label}</Link>
            ) : null}
          </div>
          <p className="hero__caption" aria-live="polite">
            <Camera size={15} aria-hidden="true" /> {active.caption}
          </p>
        </div>
      </div>

      {count > 1 ? (
        <div className="hero__controls">
          <button type="button" className="hero__btn" onClick={() => go(index - 1)} aria-label="Previous slide">
            <ChevronLeft size={20} />
          </button>
          <div className="hero__dots" role="tablist" aria-label="Choose slide">
            {slides.map((s, i) => (
              <button
                key={s.id + i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Go to slide ${i + 1}: ${s.caption}`}
                className={`hero__dot${i === index ? " is-active" : ""}`}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <button type="button" className="hero__btn" onClick={() => go(index + 1)} aria-label="Next slide">
            <ChevronRight size={20} />
          </button>
          <button
            type="button"
            className="hero__btn"
            onClick={() => setUserPaused((v) => !v)}
            aria-pressed={paused}
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      ) : null}
    </section>
  );
}
