"use client";

import dynamic from "next/dynamic";

const WorldMap = dynamic(() => import("./WorldMap.js"), {
  ssr: false,
  loading: () => <div className="map-fallback" role="status">Loading interactive map…</div>,
});

/**
 * Lazy map wrapper with a server-rendered accessible alternative.
 * MapLibre is only downloaded on pages that actually show a map, and the
 * location list works without JavaScript or WebGL.
 */
export default function MapSection(props) {
  const points = Array.isArray(props.points) ? props.points : [];
  return (
    <div className="map-section">
      <WorldMap {...props} />
      {points.length ? (
        <details className="map-list">
          <summary>List of map locations ({points.length})</summary>
          <ul>
            {points.map((p) => (
              <li key={`${p.slug}-${p.lat}-${p.lng}`}>
                <a href={p.href || `/countries/${p.slug}`}>
                  {p.name}{p.capital ? ` · ${p.capital}` : ""}{p.continent ? ` · ${p.continent}` : ""}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
