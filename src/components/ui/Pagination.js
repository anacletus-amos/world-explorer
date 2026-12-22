import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

function pageWindow(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, 2, page - 1, page, page + 1, totalPages - 1, totalPages]);
  return [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
}

export default function Pagination({ basePath, params = {}, page, totalPages, pageParam = "page" }) {
  if (totalPages <= 1) return null;
  const hrefFor = (p) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
    }
    sp.set(pageParam, String(p));
    return `${basePath}?${sp.toString()}`;
  };
  const pages = pageWindow(page, totalPages);
  let last = 0;
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} aria-label="Previous page"><ChevronLeft size={18} aria-hidden="true" /><span style={{ marginLeft: "0.35rem" }}>Previous</span></Link>
      ) : (
        <span className="is-disabled" aria-disabled="true"><ChevronLeft size={18} aria-hidden="true" /> Previous</span>
      )}
      {pages.map((p) => {
        const gap = p - last > 1;
        last = p;
        return (
          <span key={p} style={{ display: "contents" }}>
            {gap ? <span aria-hidden="true" style={{ border: 0, background: "none" }}>…</span> : null}
            {p === page ? (
              <span aria-current="page">{p}</span>
            ) : (
              <Link href={hrefFor(p)} aria-label={`Go to page ${p}`}>{p}</Link>
            )}
          </span>
        );
      })}
      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} aria-label="Next page"><span style={{ marginRight: "0.35rem" }}>Next</span><ChevronRight size={18} aria-hidden="true" /></Link>
      ) : (
        <span className="is-disabled" aria-disabled="true">Next <ChevronRight size={18} aria-hidden="true" /></span>
      )}
    </nav>
  );
}
