"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { escapeHtml } from "@/lib/format.js";

/**
 * Interactive world map (MapLibre GL JS).
 * Markers use real coordinates from the countries database (mledoze data);
 * no boundaries are invented. Tiles: OpenFreeMap liberty style.
 */
export default function WorldMap({ points = [], height = 520 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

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
          zoom: 1.4,
          attributionControl: { compact: true },
        });
        mapRef.current = map;
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right");

        const valid = points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
        for (const p of valid) {
          const el = document.createElement("button");
          el.type = "button";
          el.setAttribute("aria-label", `Explore ${p.name}`);
          el.style.cssText = "width:12px;height:12px;border-radius:50%;background:#bc5a2e;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45);cursor:pointer;padding:0";
          const popup = new maplibregl.Popup({ offset: 14, closeButton: true }).setHTML(
            `<h3>${escapeHtml(p.name)}</h3><p>${p.capital ? `${escapeHtml(p.capital)} · ` : ""}${escapeHtml(p.continent || "")}</p><a href="/countries/${escapeHtml(p.slug)}">Explore ${escapeHtml(p.name)}</a>`
          );
          new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).setPopup(popup).addTo(map);
        }
        map.on("load", () => { if (!cancelled) setLoading(false); });
        map.on("error", () => { if (!cancelled) setError("Map tiles could not be loaded. Country pages remain fully browsable."); });
      } catch {
        if (!cancelled) { setError("The interactive map could not be initialised on this device."); setLoading(false); }
      }
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Points are static server data for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error && loading === false && points.length === 0) {
    return <div className="map-fallback" role="status">{error}</div>;
  }

  return (
    <div className="map-shell">
      <div ref={containerRef} style={{ height, width: "100%" }} role="application" aria-label="Interactive world map with country markers" />
      {loading ? <p className="map-fallback" style={{ border: 0 }}>Loading map…</p> : null}
      {error ? <p className="map-fallback" style={{ border: 0 }} role="status">{error}</p> : null}
    </div>
  );
}
