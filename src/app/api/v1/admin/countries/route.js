import { isAdmin } from "@/lib/auth.js";
import {
  listCountries, updateCountryAdmin, recordAudit, upsertCountry, getCountryForAdmin, deleteCountryBySlug,
} from "@/lib/db/queries.js";
import { CONTINENTS } from "@/lib/continents.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { json, apiError, requireString, optionalBoolean } from "@/lib/api.js";

export async function GET(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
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
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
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
    return json({ data: updated });
  } catch {
    return apiError("Could not update this country.", 500, "server_error");
  }
}

export async function POST(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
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
    return json({ data: created }, { status: 201 });
  } catch {
    return apiError("Could not create this country.", 500, "server_error");
  }
}

export async function DELETE(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return apiError("slug query parameter is required.", 400, "validation");
  try {
    const deleted = await deleteCountryBySlug(slug);
    if (!deleted) return apiError("Country not found.", 404, "not_found");
    await recordAudit("country.delete", "country", slug, deleted.name);
    return json({ data: { deleted: true, slug } });
  } catch {
    return apiError("Could not delete this country.", 500, "server_error");
  }
}
