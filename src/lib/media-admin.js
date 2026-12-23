import { MEDIA_CATEGORIES } from "./images.js";
import { getCountryForAdmin } from "./db/queries.js";

export { MEDIA_CATEGORIES };

const MAX_TEXT = { title: 200, altText: 2000, photographer: 200, license: 200, attribution: 500 };

function cleanText(value, max) {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, max);
}

/** Validate an absolute https image URL is reachable and actually an image. */
export async function validateRemoteImageUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return { error: "Image link is not a valid URL." };
  }
  if (url.protocol !== "https:") return { error: "Image link must be an https:// URL (or upload a file from your device)." };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal, headers: { "User-Agent": "world-explorer-admin/2.0" } });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, { redirect: "follow", signal: controller.signal, headers: { "User-Agent": "world-explorer-admin/2.0", Range: "bytes=0-2048" } });
      try { await res.body?.cancel(); } catch { /* ignore */ }
    }
    clearTimeout(timer);
    const type = res.headers.get("content-type") || "";
    if (!res.ok) return { error: `Image link could not be loaded (HTTP ${res.status}). Check the link and try again.` };
    if (!type.startsWith("image/")) return { error: `Image link did not return an image (content-type: ${type || "unknown"}).` };
    return { url: url.toString() };
  } catch (err) {
    return { error: `Image link could not be reached (${err.message}).` };
  }
}

/**
 * Validate/normalise media fields from an admin request body.
 * partial=true means omitted fields are left undefined (PATCH semantics).
 */
export async function validateMediaFields(body, { partial = false } = {}) {
  const has = (k) => body && body[k] !== undefined;
  const out = {};

  if (!partial || has("title")) {
    const title = cleanText(body?.title, MAX_TEXT.title);
    if (!title) return { error: "Image name (title) is required." };
    out.title = title;
  }
  if (!partial || has("altText") || has("description")) {
    out.altText = cleanText(body?.altText ?? body?.description ?? "", MAX_TEXT.altText);
  }
  if (!partial || has("imageUrl")) {
    const raw = cleanText(body?.imageUrl, 4000);
    if (!raw) return { error: "Image link is required (or use device upload)." };
    if (raw.startsWith("/uploads/")) {
      out.imageUrl = raw; // uploaded asset already stored on this server
    } else {
      const checked = await validateRemoteImageUrl(raw);
      if (checked.error) return checked;
      out.imageUrl = checked.url;
    }
  }
  if (!partial || has("sourceUrl")) {
    const raw = cleanText(body?.sourceUrl, 4000);
    if (raw) {
      try {
        const u = new URL(raw);
        if (!["https:", "http:"].includes(u.protocol)) return { error: "Cloud/source link must be an http(s) URL." };
        out.sourceUrl = u.toString();
      } catch {
        return { error: "Cloud/source link is not a valid URL." };
      }
    } else {
      out.sourceUrl = null;
    }
  }
  for (const field of ["photographer", "license", "attribution"]) {
    if (!partial || has(field)) {
      const v = cleanText(body?.[field], MAX_TEXT[field]);
      out[field] = v || null;
    }
  }
  if (!partial || has("category")) {
    const category = cleanText(body?.category, 50) || "landscape";
    if (!MEDIA_CATEGORIES.includes(category)) {
      return { error: `Category must be one of: ${MEDIA_CATEGORIES.join(", ")}.` };
    }
    out.category = category;
  }
  for (const field of ["destinationSlug", "citySlug"]) {
    if (!partial || has(field)) out[field] = cleanText(body?.[field], 200) || null;
  }
  if (out.destinationSlug && out.countrySlug === null) {
    return { error: "Choose a country before assigning a destination." };
  }
  if (has("displayOrder")) {
    const n = Number(body.displayOrder);
    if (!Number.isFinite(n)) return { error: "displayOrder must be a number." };
    out.displayOrder = Math.trunc(n);
  }
  if (has("isPublished")) {
    if (typeof body.isPublished !== "boolean") return { error: "isPublished must be a boolean." };
    out.isPublished = body.isPublished;
  }
  if (!partial || has("countrySlug")) {
    const slugField = body?.countrySlug ?? body?.country ?? "";
    const countrySlug = cleanText(slugField, 200);
    if (countrySlug) {
      const country = await getCountryForAdmin(countrySlug);
      if (!country) return { error: `Country "${countrySlug}" does not exist in the directory.` };
      out.countrySlug = countrySlug;
    } else {
      out.countrySlug = null;
    }
  }
  return { fields: out };
}

export function placementNote(media) {
  const places = ["Global Gallery"];
  if (media.countrySlug) {
    places.push(`the ${media.countrySlug} country page`);
    if (media.category !== "flag") places.push("its country gallery");
    if (media.category === "wildlife") places.push("its Wildlife section");
    if (media.category === "culture") places.push("its Culture section");
    if (media.category === "food") places.push("its Food section");
  }
  return places;
}
