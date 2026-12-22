"use client";

import dynamic from "next/dynamic";

const WorldMap = dynamic(() => import("./WorldMap.js"), {
  ssr: false,
  loading: () => <div className="map-fallback" role="status">Loading interactive map…</div>,
});

export default function MapSection(props) {
  return <WorldMap {...props} />;
}
