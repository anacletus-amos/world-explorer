"use client";

import { useState } from "react";
import { ExternalLink, Pause, Play } from "lucide-react";

/**
 * Official tourism & heritage resources.
 * Text badges only — no organisation logos are reproduced, and listing an
 * organisation here is a reference link, not a partnership or endorsement.
 * All URLs are the organisations' public homepages.
 */
const ORGANISATIONS = [
  { name: "UN Tourism", detail: "Global tourism policy & statistics", url: "https://www.unwto.org" },
  { name: "UNESCO", detail: "Education, science & culture", url: "https://www.unesco.org" },
  { name: "World Heritage Centre", detail: "World Heritage List & conservation", url: "https://whc.unesco.org" },
  { name: "Visit Iceland", detail: "Official destination portal — Iceland", url: "https://www.visiticeland.com" },
  { name: "Tourism Australia", detail: "Official destination portal — Australia", url: "https://www.australia.com" },
  { name: "IUCN", detail: "Nature conservation & protected areas", url: "https://www.iucn.org" },
  { name: "United Nations", detail: "Global goals & country information", url: "https://www.un.org" },
  { name: "UN Environment Programme", detail: "Environment & sustainability", url: "https://www.unep.org" },
];

function Badge({ org, hidden = false }) {
  return (
    <a
      className="official-badge"
      href={org.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      aria-label={`${org.name} — ${org.detail} (opens official website in a new tab)`}
    >
      <strong>{org.name}</strong>
      <span>{org.detail} <ExternalLink size={13} aria-hidden="true" /></span>
    </a>
  );
}

export default function OfficialResources() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="official">
      <div className="marquee">
        <div className={`marquee__track${paused ? " is-paused" : ""}`}>
          {ORGANISATIONS.map((o) => <Badge key={o.name} org={o} />)}
          {ORGANISATIONS.map((o) => <Badge key={`${o.name}-dup`} org={o} hidden />)}
        </div>
      </div>
      <div className="official__controls">
        <p className="official__note">
          External organisations, linked for reference. World Explorer reproduces no logos and implies no
          partnership or endorsement. Always verify travel requirements with official government sources.
        </p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          {paused ? "Play scroll" : "Pause scroll"}
        </button>
      </div>
    </div>
  );
}
