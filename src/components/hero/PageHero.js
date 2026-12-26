import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";
import HeroTitle from "./HeroTitle.js";
import HeroCrossfade from "./HeroCrossfade.js";

/**
 * PageHero — the one hero system for every page.
 *
 * Server-rendered: the heading, lead and CTAs are visible immediately with
 * no client JavaScript required. `imageUrl` must be photography verified
 * for this exact page/country; when it is absent the hero falls back to a
 * designed identity gradient (with the country flag where supplied) instead
 * of borrowing an unrelated photograph. `typingPhrases` (used sparingly on
 * home / search) rotates the heading itself through the phrases with a
 * typing effect while the server-rendered title stays canonical for SEO
 * and assistive technology.
 */
export default function PageHero({
  eyebrow,
  title,
  lead,
  imageUrl = null,
  imageAlt = "",
  caption = null,
  flagUrl = null,
  flagAlt = "",
  primaryCta = null,
  secondaryCta = null,
  typingPhrases = null,
  slides = [],
  compact = false,
  children = null,
}) {
  const usableSlides = (slides || []).filter((s) => s && s.imageUrl);
  const hasImage = Boolean(imageUrl) || usableSlides.length > 0;
  const firstSlide = usableSlides[0] || null;
  return (
    <section
      className={`hero${compact ? " hero--compact" : ""}${hasImage ? "" : " hero--noimage"}`}
      aria-label={title || "Featured photography"}
    >
      {usableSlides.length > 1 ? (
        <HeroCrossfade slides={usableSlides} />
      ) : (
        <div className="hero__slides" aria-hidden="true">
          <div className="hero__slide is-active">
            {imageUrl || firstSlide ? (
              <Image src={imageUrl || firstSlide.imageUrl} alt={caption || firstSlide?.caption ? "" : imageAlt || firstSlide?.imageAlt || ""} fill priority sizes="100vw" />
            ) : null}
          </div>
        </div>
      )}

      <div className="container hero__content-wrap" style={{ width: "100%" }}>
        <div className="hero__content">
          {children}
          {eyebrow ? <p className="eyebrow hero__eyebrow">{eyebrow}</p> : null}
          {title && typingPhrases && typingPhrases.length ? (
            <HeroTitle title={title} phrases={typingPhrases} />
          ) : (
            <h1>{title}</h1>
          )}
          {lead ? <p className="hero__lead">{lead}</p> : null}
          {primaryCta || secondaryCta ? (
            <div className="hero__ctas">
              {primaryCta ? (
                <Link href={primaryCta.href} className="btn btn--accent">
                  {primaryCta.label} <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : null}
              {secondaryCta ? (
                <Link href={secondaryCta.href} className="btn btn--outline">
                  {secondaryCta.label}
                </Link>
              ) : null}
            </div>
          ) : null}
          {caption && usableSlides.length <= 1 ? (
            <p className="hero__caption">
              <Camera size={15} aria-hidden="true" /> {caption}
            </p>
          ) : null}
        </div>
        {/* No verified photograph for this page: the identity gradient alone
            carries the hero. Flags are never used as attraction substitutes. */}
      </div>
    </section>
  );
}
