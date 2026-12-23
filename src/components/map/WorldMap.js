"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowRight, MapPin, X } from "lucide-react";

/**
 * Interactive world map (MapLibre GL JS).
 * Markers use real coordinates from the countries database (mledoze data);
 * no boundaries or coordinates are invented. Basemap: OpenFreeMap liberty.
 */
export default function WorldMap({ points = [], height = 520, label = "Interactive world map with country markers" }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const valid = useMemo(
    () => points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)),
    [points],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const maplibregl = (await import("maplibre-gl")).default;
        if (cancelled || !containerRef.current) return;
        const map = new maplibregl.Map({
          container: containerRef.current,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: [8, 22],
          zoom: valid.length > 1 ? 1.4 : 3.4,
          attributionControl: { compact: true },
        });
        mapRef.current = map;
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right");
        map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");

        for (const p of valid) {
          const el = document.createElement("button");
          el.type = "button";
          el.className = "map-marker";
          el.setAttribute("aria-label", `Select ${p.name} on the map`);
          el.addEventListener("click", () => setSelected(p));
          const marker = new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
          markersRef.current.set(p.slug, { marker, point: p });
        }
        map.on("load", () => { if (!cancelled) setLoading(false); });
        map.on("error", () => { if (!cancelled) setError("Map tiles could not be loaded. Use the location list below instead."); });
      } catch {
        if (!cancelled) { setError("The interactive map could not be initialised on this device. Use the location list below."); setLoading(false); }
      }
    })();
    return () => {
      cancelled = true;
      markersRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // The point set is static server data for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(slug) {
    const entry = markersRef.current.get(slug);
    if (!entry) return;
    setSelected(entry.point);
    mapRef.current?.flyTo({ center: [entry.point.lng, entry.point.lat], zoom: Math.max(mapRef.current.getZoom(), 3.2), duration: 900 });
  }

  return (
    <div className="map-shell">
      <div className="map-toolbar">
        <label className="map-toolbar__label" htmlFor="map-country-select">Jump to a place</label>
        <select
          id="map-country-select"
          className="select"
          defaultValue=""
          onChange={(e) => { if (e.target.value) choose(e.target.value); }}
        >
          <option value="">Choose on the map…</option>
          {valid.map((p) => <option key={p.slug} value={p.slug}>{p.name}{p.capital ? ` · ${p.capital}` : ""}</option>)}
        </select>
      </div>

      <div className="map-canvas-wrap">
        <div
          ref={containerRef}
          className="map-canvas"
          style={{ height: `clamp(280px, ${Number(height)}px, 68vh)` }}
          role="region"
          aria-label={label}
          aria-describedby="map-help"
        />
        <p id="map-help" className="visually-hidden">
          Use the map markers or the “Jump to a place” list to select a country. An accessible list of every location is available below the map.
        </p>

        {selected ? (
          <aside className="map-info glass" aria-label={`Selected place: ${selected.name}`} aria-live="polite">
            <button type="button" className="map-info__close" onClick={() => setSelected(null)} aria-label="Close place information">
              <X size={16} aria-hidden="true" />
            </button>
            {selected.flagPng ? (
              <Image src={selected.flagPng} alt={`Flag of ${selected.name}`} width={64} height={42} className="map-info__flag" />
            ) : null}
            <h3>{selected.name}</h3>
            <p>{selected.capital ? `${selected.capital} · ` : ""}{selected.continent || ""}</p>
            {selected.summary ? <p className="map-info__summary">{selected.summary}</p> : null}
            <Link className="btn btn--accent btn--sm" href={selected.href || `/countries/${selected.slug}`}>
              Open country page <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </aside>
        ) : null}
      </div>

      {loading && !error ? <p className="map-fallback" style={{ border: 0 }}>Loading map…</p> : null}
      {error ? <p className="map-fallback" style={{ border: 0 }} role="status"><MapPin size={15} aria-hidden="true" /> {error}</p> : null}
    </div>
  );
}
