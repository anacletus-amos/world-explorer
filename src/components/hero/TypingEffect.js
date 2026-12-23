"use client";

import { useEffect, useState } from "react";

/**
 * Decorative rotating-phrase line for home/search heroes only.
 * The page <h1> is always rendered in full by the server component; this
 * effect never gates the title, types into an aria-hidden span, and exposes
 * every phrase to assistive technology via visually-hidden text.
 * Reduced-motion users see the first phrase, still, with no cursor blink.
 */
export default function TypingEffect({ phrases = [], className = "" }) {
  const [text, setText] = useState(phrases[0] || "");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (!phrases.length) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReduced(true);
      setText(phrases[0]);
      return undefined;
    }
    let phrase = 0;
    let char = phrases[0].length;
    let deleting = false;
    let timer;
    const tick = () => {
      const current = phrases[phrase];
      if (!deleting) {
        char += 1;
        setText(current.slice(0, char));
        if (char >= current.length) {
          deleting = true;
          timer = setTimeout(tick, 1900);
          return;
        }
        timer = setTimeout(tick, 46);
      } else {
        char -= 1;
        setText(current.slice(0, char));
        if (char <= 0) {
          deleting = false;
          phrase = (phrase + 1) % phrases.length;
          timer = setTimeout(tick, 320);
          return;
        }
        timer = setTimeout(tick, 22);
      }
    };
    timer = setTimeout(tick, 1400);
    return () => clearTimeout(timer);
  }, [phrases]);

  if (!phrases.length) return null;
  return (
    <p className={`typing-line ${className}`.trim()}>
      <span className="typing-line__text" aria-hidden="true">{text}</span>
      {!reduced ? <span className="typing-line__cursor" aria-hidden="true" /> : null}
      <span className="visually-hidden">{phrases.join(" ")}</span>
    </p>
  );
}
