import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import { ContentCard, SectionHead } from "@/components/cards/Cards.js";
import { listStories } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";

export const metadata = {
  title: "Stories & Learning",
  description: "Short educational stories on geography, heritage, culture and food — written to make the next place you visit mean more.",
};

export const dynamic = "force-dynamic";

export default async function StoriesPage() {
  let stories = [];
  try {
    stories = (await listStories({ limit: 24 })).data;
  } catch { stories = []; }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.stories}
        eyebrow="Stories & Learning"
        title="Understand a place before you photograph it."
        lead="Evergreen explainers on landscapes, plate tectonics, flags, islands, heritage and food geography — for students, teachers and curious travellers."
        primaryCta={{ href: "#stories-grid", label: "Start reading" }}
        compact
      />

      <section className="section" id="stories-grid">
        <div className="container">
          <SectionHead
            eyebrow="Stories & Learning"
            title="Latest stories"
            lead="Each story is written to stand alone in a classroom or a journey. Follow the country links inside the site to keep exploring."
          />
          {stories.length ? (
            <div className="card-grid">
              {stories.map((s) => (
                <ContentCard key={s.slug} href={`/stories/${s.slug}`} imageUrl={s.heroImage} title={s.title} description={s.excerpt} badge={s.category} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No stories loaded yet</h3>
              <p>Run <code>npm run seed</code> to load the editorial stories.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
