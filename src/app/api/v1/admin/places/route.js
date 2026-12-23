import { requireAdmin } from "@/lib/auth.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import {
  listPlaces, getPlaceById, createPlace, updatePlace, deletePlace, recordAudit,
} from "@/lib/db/queries.js";
import { validatePlaceFields } from "@/lib/content-admin.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";
import { slugify } from "@/lib/format.js";

async function auth() {
  const result = await requireAdmin("content");
  if (result.error) return { response: apiError(result.error, result.status, "unauthorized") };
  return result;
}

export async function GET(request) {
  const session = await auth();
  if (session.response) return session.response;
  const url = new URL(request.url);
  try {
    const result = await listPlaces({
      countrySlug: url.searchParams.get("country") || "",
      type: url.searchParams.get("type") || "",
      q: url.searchParams.get("q") || "",
      onlyPublished: url.searchParams.get("published") === "1",
      limit: 200,
    });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load places.", 500, "server_error");
  }
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validatePlaceFields(body, { partial: false, slugifyName: slugify });
  if (checked.error) return apiError(checked.error, 422, "validation");
  if (!checked.fields.slug) checked.fields.slug = slugify(checked.fields.name);
  try {
    const created = await createPlace(checked.fields);
    await recordAudit("place.create", "place", `${created.countrySlug}/${created.type}/${created.slug}`, created.name);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) return apiError("A place with this slug already exists for that country and type.", 409, "conflict");
    return apiError("Could not create this place.", 500, "server_error");
  }
}

export async function PATCH(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const id = Number(body?.id);
  if (!Number.isFinite(id) || id <= 0) return apiError("id is required.", 400, "validation");
  if (!(await getPlaceById(id))) return apiError("Place not found.", 404, "not_found");
  const checked = await validatePlaceFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updatePlace(id, checked.fields);
    if (!updated) return apiError("Place not found.", 404, "not_found");
    await recordAudit("place.update", "place", String(id), `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch {
    return apiError("Could not update this place.", 500, "server_error");
  }
}

export async function DELETE(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isFinite(id) || id <= 0) return apiError("id query parameter is required.", 400, "validation");
  try {
    const deleted = await deletePlace(id);
    if (!deleted) return apiError("Place not found.", 404, "not_found");
    await recordAudit("place.delete", "place", String(id), deleted.name);
    revalidatePublicContent();
    return json({ data: { deleted: true, id } });
  } catch {
    return apiError("Could not delete this place.", 500, "server_error");
  }
}
