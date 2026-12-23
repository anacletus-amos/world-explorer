import { requireAdmin } from "@/lib/auth.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import {
  listCountrySections, getCountrySectionById, createCountrySection, updateCountrySection, deleteCountrySection, recordAudit,
} from "@/lib/db/queries.js";
import { validateSectionFields } from "@/lib/content-admin.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

async function auth() {
  const result = await requireAdmin("content");
  if (result.error) return { response: apiError(result.error, result.status, "unauthorized") };
  return result;
}

export async function GET(request) {
  const session = await auth();
  if (session.response) return session.response;
  const url = new URL(request.url);
  const country = url.searchParams.get("country") || "";
  if (!country) return apiError("country query parameter is required.", 400, "validation");
  try {
    const data = await listCountrySections(country, {
      section: url.searchParams.get("section") || "",
      onlyPublished: url.searchParams.get("published") === "1",
    });
    return json({ data });
  } catch {
    return apiError("Could not load country content.", 500, "server_error");
  }
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.response) return session.response;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validateSectionFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const created = await createCountrySection(checked.fields);
    await recordAudit("country_content.create", "country_section", String(created.id), `${created.countrySlug}/${created.section}: ${created.title}`);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch {
    return apiError("Could not create this content entry.", 500, "server_error");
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
  if (!(await getCountrySectionById(id))) return apiError("Content entry not found.", 404, "not_found");
  const checked = await validateSectionFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updateCountrySection(id, checked.fields);
    if (!updated) return apiError("Content entry not found.", 404, "not_found");
    await recordAudit("country_content.update", "country_section", String(id), `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch {
    return apiError("Could not update this content entry.", 500, "server_error");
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
    const deleted = await deleteCountrySection(id);
    if (!deleted) return apiError("Content entry not found.", 404, "not_found");
    await recordAudit("country_content.delete", "country_section", String(id), deleted.title);
    revalidatePublicContent();
    return json({ data: { deleted: true, id } });
  } catch {
    return apiError("Could not delete this content entry.", 500, "server_error");
  }
}
