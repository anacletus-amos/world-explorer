"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";

export default function GalleryGrid({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(null);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  const close = useCallback(() => { setOpenIndex(null); triggerRef.current?.focus(); }, []);
  const step = useCallback((dir) => {
    setOpenIndex((i) => (i === null ? i : ((i + dir) % items.length + items.length) % items.length));
  }, [items.length]);

  useEffect(() => {
    if (openIndex === null) return undefined;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Tab") {
        const focusables = dialogRef.current?.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusables?.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, close, step]);

  if (!items.length) return null;
  const active = openIndex !== null ? items[openIndex] : null;

  return (
    <>
      <div className="gallery-grid">
        {items.map((item, i) => (
          <button
            key={item.slug}
            type="button"
            className="gallery-item"
            onClick={(e) => { triggerRef.current = e.currentTarget; setOpenIndex(i); }}
            aria-label={`View larger image: ${item.title}`}
          >
            <Image
              src={item.imageUrl}
              alt={item.altText || item.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="gallery-item__image"
              loading="lazy"
            />
            <span className="gallery-item__cap">{item.title}</span>
            {item.category ? <span className="gallery-item__badge">{item.category}</span> : null}
            {item.countrySlug ? <span className="gallery-item__country">{item.countrySlug}</span> : null}
          </button>
        ))}
      </div>

      {active ? (
        <div ref={dialogRef} className="lightbox" role="dialog" aria-modal="true" aria-label={`Image viewer: ${active.title}`} onClick={close}>
          <button
            ref={closeRef}
            type="button"
            className="btn btn--light btn--icon lightbox__close"
            onClick={close}
            aria-label="Close image viewer"
          >
            <X size={22} />
          </button>
          <div className="lightbox__stage" onClick={(e) => e.stopPropagation()}>
            <Image src={active.imageUrl} alt={active.altText || active.title} width={1400} height={900} sizes="90vw" />
            <div className="lightbox__meta">
              <h2>{active.title}</h2>
              <p style={{ margin: 0 }}>
                {active.photographer ? `Photographer: ${active.photographer}. ` : "Photographer not recorded in the media library. "}
                {active.license ? `Licence: ${active.license}. ` : ""}
                {active.attribution ? `${active.attribution} ` : ""}
                {active.countrySlug ? (<>Country: <Link href={`/countries/${active.countrySlug}`} style={{ color: "#f3d68a" }}>{active.countrySlug}</Link>. </>) : null}
                {active.sourceUrl ? (
                  <a href={active.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#f3d68a", display: "inline-flex", gap: "0.3rem", alignItems: "center" }}>
                    View source <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : null}
              </p>
              <div className="lightbox__bar">
                <button type="button" className="btn btn--light" onClick={() => step(-1)} aria-label="Previous image">
                  <ChevronLeft size={18} /> Previous
                </button>
                <span aria-live="polite">{openIndex + 1} / {items.length}</span>
                <button type="button" className="btn btn--light" onClick={() => step(1)} aria-label="Next image">
                  Next <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
