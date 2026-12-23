import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import Carousel from "@/components/carousel/Carousel.js";
import { ContentCard, SectionHead } from "@/components/cards/Cards.js";
import { getStoryBySlug, listStories } from "@/lib/db/queries.js";
import { HEROES, PHOTO, photoUrl } from "@/lib/images.js";
import { siteUrl } from "@/lib/format.js";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    return (await listStories({ limit: 100 })).data.map((s) => ({ slug: s.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  let story = null;
  try { story = await getStoryBySlug(slug); } catch { story = null; }
  if (!story) return { title: "Story not found" };
  return {
    title: story.title,
    description: story.excerpt,
    alternates: { canonical: `/stories/${story.slug}` },
    openGraph: {
      title: story.title,
      description: story.excerpt,
      type: "article",
      url: `${siteUrl()}/stories/${story.slug}`,
      images: story.heroImage ? [{ url: story.heroImage, alt: story.title }] : undefined,
    },
  };
}

export default async function StoryPage({ params }) {
  const { slug } = await params;
  let story = null;
  let related = [];
  try {
    story = await getStoryBySlug(slug);
    if (story) {
      const all = (await listStories({ limit: 12 })).data;
      related = all.filter((s) => s.slug !== slug).slice(0, 6);
    }
  } catch { story = null; }
  if (!story) notFound();

  const paragraphs = String(story.body || "").split(/\n\s*\n/).filter(Boolean);

  return (
    <>
      <HeroSlideshow
        slides={HEROES.stories.slice(0, 2)}
        eyebrow={`Stories & Learning · ${story.category}`}
        title={story.title}
        lead={story.excerpt}
        primaryCta={{ href: "#story-body", label: "Read the story" }}
        compact
      />

      <article className="section" id="story-body">
        <div className="container">
          <p><Link href="/stories" className="btn btn--ghost btn--sm"><ArrowLeft size={16} aria-hidden="true" /> All stories</Link></p>
          {story.heroImage ? (
            <div className="split__media" style={{ maxWidth: 900, marginBlock: "1.4rem 2rem" }}>
              <Image src={story.heroImage} alt={story.title} fill sizes="(max-width: 900px) 100vw, 900px" />
            </div>
          ) : null}
          <div className="prose story-body">
            {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <p style={{ marginTop: "2rem" }}>
            <Link href="/countries" className="btn btn--accent">Explore countries <ArrowRight size={17} aria-hidden="true" /></Link>{" "}
            <Link href="/search" className="btn btn--ghost">Search the directory</Link>
          </p>
        </div>
      </article>

      {related.length ? (
        <section className="section section--sand" aria-label="Related stories">
          <div className="container">
            <SectionHead eyebrow="Keep reading" title="More stories & learning" actionHref="/stories" actionLabel="All stories" />
            <Carousel label="Related stories">
              {related.map((s) => (
                <ContentCard key={s.slug} href={`/stories/${s.slug}`} imageUrl={s.heroImage || photoUrl(PHOTO.mountainLake, 900)} title={s.title} description={s.excerpt} badge={s.category} />
              ))}
            </Carousel>
          </div>
        </section>
      ) : null}
    </>
  );
}
