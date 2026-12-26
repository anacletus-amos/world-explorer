import { requireAdmin } from "@/lib/auth.js";
import {
  listCountries, updateCountryAdmin, recordAudit, upsertCountry, getCountryForAdmin, getCountryUsage, deleteCountryCascade,
} from "@/lib/db/queries.js";
import { CONTINENTS } from "@/lib/continents.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { json, apiError, requireString, optionalBoolean, crossOriginError } from "@/lib/api.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

async function auth() {
  const result = await requireAdmin("countries");
  return result.error ? { error: apiError(result.error, result.status, "unauthorized") } : result;
}

export async function GET(request) {
  const session = await auth();
  if (session.error) return session.error;
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 25 });
    const result = await listCountries({
      q: url.searchParams.get("q") || "",
      continent: url.searchParams.get("continent") || "",
      page,
      limit,
      sort: "name",
      onlyPublished: false,
    });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load countries for administration.", 500, "server_error");
  }
}

export async function PATCH(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body.", 400, "invalid_body");
  }
  const slug = body?.slug;
  if (typeof slug !== "string" || !slug) return apiError("slug is required.", 400, "validation");

  const patch = {};
  if (body.capital !== undefined) {
    const v = requireString(body.capital, "capital", { min: 0, max: 200 });
    if (v.error && body.capital !== "") return apiError(v.error, 422, "validation");
    patch.capital = typeof body.capital === "string" ? body.capital.trim() : "";
  }
  if (body.description !== undefined) {
    const v = requireString(body.description, "description", { min: 0, max: 5000 });
    if (v.error && body.description !== "") return apiError(v.error, 422, "validation");
    patch.description = typeof body.description === "string" ? body.description.trim() : "";
  }
  if (body.isPublished !== undefined) {
    const v = optionalBoolean(body.isPublished, "isPublished");
    if (v.error) return apiError(v.error, 422, "validation");
    patch.isPublished = v.value;
  }
  if (!Object.keys(patch).length) return apiError("Nothing to update: send capital, description and/or isPublished.", 422, "validation");

  try {
    const updated = await updateCountryAdmin(slug, patch);
    if (!updated) return apiError("Country not found.", 404, "not_found");
    await recordAudit("country.update", "country", slug, `fields: ${Object.keys(patch).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch {
    return apiError("Could not update this country.", 500, "server_error");
  }
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "";
  if (!name) return apiError("Country name is required.", 422, "validation");
  const continentSlug = typeof body?.continentSlug === "string" ? body.continentSlug.trim() : "";
  if (!CONTINENTS.some((c) => c.slug === continentSlug)) {
    return apiError(`continentSlug must be one of: ${CONTINENTS.map((c) => c.slug).join(", ")}.`, 422, "validation");
  }
  const capital = typeof body?.capital === "string" ? body.capital.trim().slice(0, 200) : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 5000) : "";
  const isPublished = body?.isPublished === false ? false : true;
  try {
    let slug = slugify(name);
    for (let i = 0; i < 8 && (await getCountryForAdmin(slug)); i += 1) {
      slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 8)}`;
    }
    if (await getCountryForAdmin(slug)) return apiError("A country with this slug already exists.", 409, "conflict");
    await upsertCountry({
      slug, name, officialName: name, cca2: null, cca3: null,
      continentSlug, subregion: "", capital,
      population: null, areaKm2: null, lat: null, lng: null,
      languages: [], currencies: [], borders: [],
      landlocked: false, independent: false, unMember: false,
      status: "admin-created", flagPng: null, tags: [], description,
    });
    if (!isPublished) await updateCountryAdmin(slug, { isPublished: false });
    const created = await getCountryForAdmin(slug);
    await recordAudit("country.create", "country", slug, name);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch {
    return apiError("Could not create this country.", 500, "server_error");
  }
}

export async function DELETE(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug");
  if (!slug) return apiError("slug query parameter is required.", 400, "validation");
  const force = url.searchParams.get("force") === "1";
  try {
    if (!(await getCountryForAdmin(slug))) return apiError("Country not found.", 404, "not_found");
    const usage = await getCountryUsage(slug);
    const total = Object.values(usage).reduce((a, b) => a + b, 0);
    if (total > 0 && !force) {
      return json({
        error: {
          message: `“${slug}” still has ${total} related records (media, placements, places, content, stories or tourism links). Media files are preserved, but country-scoped records would be removed. Repeat with force=1 after confirming.`,
          code: "in_use",
        },
        usage,
      }, { status: 409 });
    }
    const deleted = await deleteCountryCascade(slug);
    if (!deleted) return apiError("Country not found.", 404, "not_found");
    await recordAudit("country.delete", "country", slug, `${deleted.name}${total ? ` (forced, ${total} related records)` : ""}`);
    revalidatePublicContent();
    return json({ data: { deleted: true, slug, usage } });
  } catch {
    return apiError("Could not delete this country.", 500, "server_error");
  }
}
