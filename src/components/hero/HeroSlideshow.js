import { photoUrl } from "@/lib/images.js";
import PageHero from "./PageHero.js";

/**
 * Backwards-compatible hero wrapper. Earlier pages passed a `slides` array and
 * only the first (relevant, server-rendered) photograph was ever shown; this
 * keeps that contract while routing through PageHero. New code should use
 * PageHero directly with a verified `imageUrl`.
 */
export default function HeroSlideshow({
  slides = [],
  imageUrl = null,
  imageAlt = "",
  eyebrow,
  title,
  lead,
  primaryCta,
  secondaryCta,
  typingPhrases = null,
  flagUrl = null,
  caption = null,
  heroSlides = null,
  compact = false,
}) {
  const active = slides[0];
  const resolvedUrl = imageUrl || (active ? photoUrl(active.id, 1920) : null);
  if (!resolvedUrl && !title) return null;
  // Explicit heroSlides win; otherwise every curated slide crossfades.
  const resolvedSlides = (heroSlides && heroSlides.length ? heroSlides : null)
    || (!imageUrl && slides.length > 1
      ? slides.map((s) => ({ imageUrl: photoUrl(s.id, 1920), imageAlt: s.alt || "", caption: s.caption || null }))
      : []);
  return (
    <PageHero
      eyebrow={eyebrow}
      title={title}
      lead={lead}
      imageUrl={resolvedUrl}
      imageAlt={imageAlt || active?.alt || ""}
      caption={caption || active?.caption || null}
      slides={resolvedSlides}
      flagUrl={flagUrl}
      primaryCta={primaryCta}
      secondaryCta={secondaryCta}
      typingPhrases={typingPhrases}
      compact={compact}
    />
  );
}
