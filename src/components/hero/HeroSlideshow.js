import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";
import { photoUrl } from "@/lib/images.js";

/**
 * Editorial hero.
 *
 * One strong photograph, server-rendered, with the heading and calls to action
 * always visible. There are deliberately no slider controls, dots or playback
 * buttons: the previous carousel added client JavaScript, competing controls
 * and text over moving images on every page. Reduced-motion users get a
 * completely still hero because there is no motion at all.
 */
export default function HeroSlideshow({ slides = [], eyebrow, title, lead, primaryCta, secondaryCta, compact = false }) {
  const active = slides[0];
  if (!active) return null;

  return (
    <section className={`hero${compact ? " hero--compact" : ""}`} aria-label={title || "Featured photography"}>
      <div className="hero__slides" aria-hidden="true">
        <div className="hero__slide is-active">
          <Image src={photoUrl(active.id, 1920)} alt="" fill priority sizes="100vw" />
        </div>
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
          {active.caption ? (
            <p className="hero__caption">
              <Camera size={15} aria-hidden="true" /> {active.caption}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
