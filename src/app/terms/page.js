export const metadata = {
  title: "Terms of Use",
  description: "Terms for using World Explorer: informational content, verify travel requirements officially, external links.",
};

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="prose">
          <p className="eyebrow">Terms</p>
          <h1 style={{ fontSize: "2.4rem" }}>Terms of Use</h1>

          <h2>Informational purpose</h2>
          <p>
            World Explorer provides general information about countries, cultures, heritage, food and travel for
            education and inspiration. Content is not official travel, legal, immigration or safety advice.
          </p>

          <h2>Verify before you travel</h2>
          <p>
            Entry requirements, visas, health rules and safety conditions change frequently. Always verify them with
            official government sources — both the destination’s and your own — before booking or travelling. Where
            this site links to official organisations, those links are references only and imply no partnership,
            certification or endorsement by either party.
          </p>

          <h2>Data accuracy</h2>
          <p>
            Country facts are imported from public datasets named on the About page and stored in this application’s
            database. Datasets can contain errors or become outdated; no warranty of accuracy or completeness is made.
            Population figures are shown only where a recorded value exists.Photography attribution is shown exactly
            as recorded in the media library; where no photographer or licence is recorded, the site says so rather
            than guessing.
          </p>

          <h2>External content</h2>
          <p>
            This site loads images and map tiles from third-party CDNs and links to external websites. We are not
            responsible for the availability or content of those services.
          </p>

          <h2>Acceptable use</h2>
          <p>
            Do not attempt to bypass administrator authentication, interfere with the service, or misuse the API
            endpoints. Administrative functions are available only to the authorised administrator via the sign-in page;
            there is no public registration.
          </p>
        </div>
      </div>
    </section>
  );
}
