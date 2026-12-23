import { getCountryForAdmin, getMediaById, getPlaceById } from "./db/queries.js";
import { COUNTRY_SECTION_SLUGS, PLACE_TYPES } from "./country-sections.js";
import { IMAGE_ROLES, PLACEMENT_LOCATIONS, placementLocation, placementRoute } from "./placements.js";
import { MEDIA_CATEGORIES } from "./images.js";
import { VERIFICATION_STATUSES } from "./tourism-resources.js";

export { VERIFICATION_STATUSES };

export function cleanText(value, max = 2000) {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, max);
}

function intOr(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function boolOr(value, fallback = false) {
  if (value === undefined) return fallback;
  return Boolean(value);
}

export function validateHttpUrl(value, { field = "URL", httpsOnly = true } = {}) {
  const raw = cleanText(value, 4000);
  if (!raw) return { error: `${field} is required.` };
  try {
    const url = new URL(raw);
    if (httpsOnly ? url.protocol !== "https:" : !["https:", "http:"].includes(url.protocol)) {
      return { error: `${field} must be ${httpsOnly ? "an https://" : "an http(s)://"} URL.` };
    }
    return { url: url.toString() };
  } catch {
    return { error: `${field} is not a valid URL.` };
  }
}

async function countryCheck(slug) {
  if (!slug) return { country: null };
  const country = await getCountryForAdmin(slug);
  if (!country) return { error: `Country “${slug}” does not exist in the directory.` };
  return { country };
}

export async function validateSectionFields(body, { partial = false } = {}) {
  const has = (k) => body?.[k] !== undefined;
  const out = {};
  if (!partial || has("countrySlug")) {
    const slug = cleanText(body?.countrySlug, 200);
    if (!slug) return { error: "Country is required." };
    const check = await countryCheck(slug);
    if (check.error) return check;
    out.countrySlug = slug;
  }
  if (!partial || has("section")) {
    const section = cleanText(body?.section, 60);
    if (!COUNTRY_SECTION_SLUGS.includes(section)) return { error: `Section must be one of: ${COUNTRY_SECTION_SLUGS.join(", ")}.` };
    out.section = section;
  }
  if (!partial || has("title")) {
    const title = cleanText(body?.title, 300);
    if (!title) return { error: "Title is required." };
    out.title = title;
  }
  if (!partial || has("body")) out.body = cleanText(body?.body, 60000);
  if (has("mediaId")) {
    if (body.mediaId === null || body.mediaId === "") out.mediaId = null;
    else {
      const media = await getMediaById(Number(body.mediaId));
      if (!media) return { error: "Selected media asset does not exist." };
      out.mediaId = media.id;
    }
  }
  if (has("sortOrder")) out.sortOrder = intOr(body.sortOrder, 0);
  if (has("isPublished")) out.isPublished = boolOr(body.isPublished, true);
  return { fields: out };
}

/* ---------------- Places ---------------- */

export async function validatePlaceFields(body, { partial = false, slugifyName } = {}) {
  const has = (k) => body?.[k] !== undefined;
  const out = {};
  if (!partial || has("countrySlug")) {
    const slug = cleanText(body?.countrySlug, 200);
    if (!slug) return { error: "Country is required." };
    const check = await countryCheck(slug);
    if (check.error) return check;
    out.countrySlug = slug;
  }
  if (!partial || has("type")) {
    const type = cleanText(body?.type, 40) || "destination";
    if (!PLACE_TYPES.some((t) => t.value === type)) return { error: `Type must be one of: ${PLACE_TYPES.map((t) => t.value).join(", ")}.` };
    out.type = type;
  }
  if (!partial || has("name")) {
    const name = cleanText(body?.name, 300);
    if (!name) return { error: "Name is required." };
    out.name = name;
  }
  if (has("slug")) out.slug = cleanText(body.slug, 200);
  else if (!partial && slugifyName) out.slug = slugifyName(out.name);
  if (!partial || has("summary")) out.summary = cleanText(body?.summary, 2000);
  if (!partial || has("description")) out.description = cleanText(body?.description, 60000);
  for (const key of ["lat", "lng"]) {
    if (has(key)) {
      if (body[key] === null || body[key] === "") out[key] = null;
      else {
        const n = Number(body[key]);
        if (!Number.isFinite(n)) return { error: `${key} must be a number or empty.` };
        if (key === "lat" && (n < -90 || n > 90)) return { error: "Latitude must be between -90 and 90." };
        if (key === "lng" && (n < -180 || n > 180)) return { error: "Longitude must be between -180 and 180." };
        out[key] = n;
      }
    }
  }
  if (has("isFeatured")) out.isFeatured = boolOr(body.isFeatured, false);
  if (has("isPublished")) out.isPublished = boolOr(body.isPublished, true);
  if (has("sortOrder")) out.sortOrder = intOr(body.sortOrder, 0);
  return { fields: out };
}

/* ---------------- Media placements ---------------- */

export async function validatePlacementFields(body, { partial = false, existing = null } = {}) {
  const has = (k) => body?.[k] !== undefined;
  const out = {};
  if (!partial || has("mediaId")) {
    const media = await getMediaById(Number(body?.mediaId));
    if (!media) return { error: "Media asset is required and must exist." };
    out.mediaId = media.id;
  }
  if (!partial || has("placementLocation")) {
    const location = cleanText(body?.placementLocation, 80);
    if (!PLACEMENT_LOCATIONS.some((p) => p.value === location)) {
      return { error: `Placement must be one of: ${PLACEMENT_LOCATIONS.map((p) => p.value).join(", ")}.` };
    }
    out.placementLocation = location;
  }
  if (!partial || has("countrySlug")) {
    const slug = cleanText(body?.countrySlug, 200);
    const check = await countryCheck(slug);
    if (check.error) return check;
    out.countrySlug = slug || null;
  }
  if (has("placeId")) {
    if (body.placeId === null || body.placeId === "") out.placeId = null;
    else {
      const place = await getPlaceById(Number(body.placeId));
      if (!place) return { error: "Selected place does not exist." };
      out.placeId = place.id;
      if (!out.countrySlug) out.countrySlug = place.countrySlug;
    }
  }
  if (has("category")) {
    const category = cleanText(body.category, 50);
    if (category && !MEDIA_CATEGORIES.includes(category)) return { error: `Category must be one of: ${MEDIA_CATEGORIES.join(", ")}.` };
    out.category = category;
  }
  const location = out.placementLocation || existing?.placementLocation || cleanText(body?.placementLocation, 80);
  const def = placementLocation(location);
  const effectiveCountry = out.countrySlug !== undefined ? out.countrySlug : existing?.countrySlug || "";
  if (def?.countryRequired && !effectiveCountry) return { error: `${def.label} requires a country.` };
  const countrySlug = effectiveCountry || "";
  if (has("pageRoute") || !partial) {
    const route = cleanText(body?.pageRoute, 500) || placementRoute(location, { countrySlug });
    if (!route.startsWith("/") || route.includes("..") || route.includes("//")) return { error: "Page route must be a valid internal path such as /countries/kenya/wildlife." };
    out.pageRoute = route;
  }
  if (has("sectionIdentifier") || !partial) out.sectionIdentifier = cleanText(body?.sectionIdentifier, 120) || def?.section || "";
  if (has("imageRole") || !partial) {
    const role = cleanText(body?.imageRole, 40) || def?.role || "gallery";
    if (!IMAGE_ROLES.includes(role)) return { error: `Image role must be one of: ${IMAGE_ROLES.join(", ")}.` };
    out.imageRole = role;
  }
  if (has("displayOrder")) out.displayOrder = intOr(body.displayOrder, 0);
  if (has("isGlobal")) out.isGlobal = boolOr(body.isGlobal, false);
  if (has("isPublished")) out.isPublished = boolOr(body.isPublished, true);
  return { fields: out };
}

/* ---------------- Tourism resources ---------------- */

export async function validateTourismFields(body, { partial = false } = {}) {
  const has = (k) => body?.[k] !== undefined;
  const out = {};
  if (!partial || has("name")) {
    const name = cleanText(body?.name, 300);
    if (!name) return { error: "Resource name is required." };
    out.name = name;
  }
  if (!partial || has("url")) {
    const checked = validateHttpUrl(body?.url, { field: "Official website URL", httpsOnly: true });
    if (checked.error) return checked;
    out.url = checked.url;
  }
  if (!partial || has("countrySlug")) {
    const slug = cleanText(body?.countrySlug, 200);
    const check = await countryCheck(slug);
    if (check.error) return check;
    out.countrySlug = slug || null;
  }
  if (has("scope")) out.scope = out.countrySlug ? "country" : "global";
  else if (!partial) out.scope = out.countrySlug ? "country" : "global";
  if (!partial || has("sourceReference")) out.sourceReference = cleanText(body?.sourceReference, 1000);
  if (!partial || has("verificationStatus")) {
    const status = cleanText(body?.verificationStatus, 30) || "unverified";
    if (!VERIFICATION_STATUSES.includes(status)) return { error: `Verification status must be one of: ${VERIFICATION_STATUSES.join(", ")}.` };
    out.verificationStatus = status;
  }
  if (!partial || has("lastVerifiedAt")) {
    const date = cleanText(body?.lastVerifiedAt, 10);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Last verified date must be YYYY-MM-DD." };
    out.lastVerifiedAt = date || null;
  }
  if (has("isPublished")) out.isPublished = boolOr(body.isPublished, true);
  if (has("sortOrder")) out.sortOrder = intOr(body.sortOrder, 0);
  return { fields: out };
}
