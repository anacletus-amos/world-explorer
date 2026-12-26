"use client";

import { useEffect, useMemo, useState } from "react";

/**
 * The hero heading itself rotates through short phrases with a typing effect.
 *
 * The server always renders the canonical page title, so first paint, SEO and
 * assistive technology see the real heading before any JavaScript runs. After
 * hydration the visible text types through `phrases` (the title is phrase
 * zero) while a visually-hidden copy keeps the canonical title and every
 * phrase available to assistive technology. Reduced-motion users keep the
 * static title with no cursor, and `.hero-title` reserves the height of the
 * tallest wrap in CSS so typing never shifts the layout below it.
 */
export default function HeroTitle({ title, phrases = [] }) {
  const rotation = useMemo(
    () => [title, ...(phrases || []).filter((p) => typeof p === "string" && p.trim() && p !== title)],
    [title, phrases]
  );
  const [text, setText] = useState(title);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (rotation.length < 2) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return undefined; // keep the static server-rendered title

    setTyping(true);
    let phrase = 0;
    let char = rotation[0].length;
    let deleting = true; // the title is fully shown — delete it first
    let timer;
    const tick = () => {
      const current = rotation[phrase];
      if (!deleting) {
        char += 1;
        setText(current.slice(0, char));
        if (char >= current.length) {
          deleting = true;
          timer = window.setTimeout(tick, 2600); // hold the finished phrase
          return;
        }
        timer = window.setTimeout(tick, 46);
      } else {
        char -= 1;
        setText(current.slice(0, Math.max(0, char)));
        if (char <= 0) {
          deleting = false;
          phrase = (phrase + 1) % rotation.length;
          timer = window.setTimeout(tick, 340);
          return;
        }
        timer = window.setTimeout(tick, 24);
      }
    };
    timer = window.setTimeout(tick, 2600);
    return () => window.clearTimeout(timer);
  }, [rotation]);

  if (!title) return null;
  return (
    <h1 className={`hero-title${typing ? " is-typing" : ""}`}>
      <span className="hero-title__text" aria-hidden={typing ? "true" : undefined}>
        {typing ? text : title}
      </span>
      {typing ? <span className="hero-title__cursor" aria-hidden="true" /> : null}
      <span className="visually-hidden">
        {typing ? `${title} ` : ""}
        {rotation.slice(1).join(" ")}
      </span>
    </h1>
  );
}
