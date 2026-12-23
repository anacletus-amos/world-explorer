import { requireAdmin } from "@/lib/auth.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import {
  listPlacements, getPlacementById, createPlacement, updatePlacement, deletePlacement, recordAudit,
} from "@/lib/db/queries.js";
import { validatePlacementFields } from "@/lib/content-admin.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

async function auth(permission = "media") {
  const result = await requireAdmin(permission);
  if (result.error) return { response: apiError(result.error, result.status, "unauthorized") };
  return result;
}

export async function GET(request) {
  const session = await auth();
  if (session.response) return session.response;
  try {
    const url = new URL(request.url);
    const mediaIdRaw = url.searchParams.get("mediaId");
    const data = await listPlacements({
      mediaId: mediaIdRaw ? Number(mediaIdRaw) : null,
      countrySlug: url.searchParams.get("country") || "",
      placementLocation: url.searchParams.get("placement") || "",
      globalOnly: url.searchParams.get("global") === "1",
      publishedOnly: url.searchParams.get("published") === "1",
    });
    return json({ data });
  } catch {
    return apiError("Could not load image placements.", 500, "server_error");
  }
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validatePlacementFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const created = await createPlacement(checked.fields);
    await recordAudit("placement.create", "media_placement", String(created.id), `${created.placementLocation} → ${created.pageRoute}`);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) return apiError("This image already has a placement for that page and section.", 409, "conflict");
    return apiError("Could not create this placement.", 500, "server_error");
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
  const existing = await getPlacementById(id);
  if (!existing) return apiError("Placement not found.", 404, "not_found");
  const checked = await validatePlacementFields(body, { partial: true, existing });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updatePlacement(id, checked.fields);
    if (!updated) return apiError("Placement not found.", 404, "not_found");
    await recordAudit("placement.update", "media_placement", String(id), `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) return apiError("Another placement already uses that page and section.", 409, "conflict");
    return apiError("Could not update this placement.", 500, "server_error");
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
    const deleted = await deletePlacement(id);
    if (!deleted) return apiError("Placement not found.", 404, "not_found");
    await recordAudit("placement.delete", "media_placement", String(id), deleted.placementLocation);
    revalidatePublicContent();
    return json({ data: { deleted: true, id } });
  } catch {
    return apiError("Could not delete this placement.", 500, "server_error");
  }
}
