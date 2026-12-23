import { requireAdmin } from "@/lib/auth.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import {
  listTourismResources, getTourismResourceById, createTourismResource, updateTourismResource, deleteTourismResource, recordAudit,
} from "@/lib/db/queries.js";
import { validateTourismFields } from "@/lib/content-admin.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

async function auth() {
  const result = await requireAdmin("tourism");
  if (result.error) return { response: apiError(result.error, result.status, "unauthorized") };
  return result;
}

export async function GET(request) {
  const session = await auth();
  if (session.response) return session.response;
  const url = new URL(request.url);
  try {
    const data = await listTourismResources({
      countrySlug: url.searchParams.get("country") || "",
      scope: url.searchParams.get("scope") || "",
      onlyPublished: url.searchParams.get("published") === "1",
    });
    return json({ data });
  } catch {
    return apiError("Could not load tourism resources.", 500, "server_error");
  }
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validateTourismFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const created = await createTourismResource(checked.fields);
    await recordAudit("tourism.create", "tourism_resource", String(created.id), created.url);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) return apiError("This URL is already in the tourism resource list.", 409, "conflict");
    return apiError("Could not create this resource.", 500, "server_error");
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
  if (!(await getTourismResourceById(id))) return apiError("Resource not found.", 404, "not_found");
  const checked = await validateTourismFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updateTourismResource(id, checked.fields);
    if (!updated) return apiError("Resource not found.", 404, "not_found");
    await recordAudit("tourism.update", "tourism_resource", String(id), `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) return apiError("Another resource already uses that URL.", 409, "conflict");
    return apiError("Could not update this resource.", 500, "server_error");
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
    const deleted = await deleteTourismResource(id);
    if (!deleted) return apiError("Resource not found.", 404, "not_found");
    await recordAudit("tourism.delete", "tourism_resource", String(id), deleted.url);
    revalidatePublicContent();
    return json({ data: { deleted: true, id } });
  } catch {
    return apiError("Could not delete this resource.", 500, "server_error");
  }
}
