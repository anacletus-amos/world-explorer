import fs from "node:fs/promises";
import path from "node:path";
import { isAdmin } from "@/lib/auth.js";
import {
  listAdminMedia, upsertMedia, getMediaBySlug, getMediaById, updateMediaById, deleteMediaById, recordAudit,
} from "@/lib/db/queries.js";
import { validateMediaFields, placementNote } from "@/lib/media-admin.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { uploadsDir, isSafeUploadFilename } from "@/lib/uploads.js";
import { json, apiError } from "@/lib/api.js";

async function uniqueMediaSlug(title) {
  const base = slugify(title) || "image";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = attempt === 0 ? "" : `-${Math.random().toString(36).slice(2, 8)}`;
    const candidate = `${base}${suffix}`;
    if (!(await getMediaBySlug(candidate))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function GET(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 25 });
    const result = await listAdminMedia({
      q: url.searchParams.get("q") || "",
      category: url.searchParams.get("category") || "",
      countrySlug: url.searchParams.get("country") || "",
      page,
      limit,
    });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load the media library.", 500, "server_error");
  }
}

export async function POST(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validateMediaFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const slug = await uniqueMediaSlug(checked.fields.title);
    await upsertMedia({ slug, ...checked.fields });
    const created = await getMediaBySlug(slug);
    await recordAudit("media.create", "media", slug, `link asset, category=${created.category}, country=${created.countrySlug || "none"}`);
    return json({ data: created, meta: { placedIn: placementNote(created) } }, { status: 201 });
  } catch {
    return apiError("Could not add this image.", 500, "server_error");
  }
}

export async function PATCH(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const id = Number(body?.id);
  if (!Number.isFinite(id) || id <= 0) return apiError("id is required.", 400, "validation");
  const checked = await validateMediaFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updateMediaById(id, checked.fields);
    if (!updated) return apiError("Image not found.", 404, "not_found");
    await recordAudit("media.update", "media", updated.slug, `fields: ${Object.keys(checked.fields).join(", ")}`);
    return json({ data: updated, meta: { placedIn: placementNote(updated) } });
  } catch {
    return apiError("Could not update this image.", 500, "server_error");
  }
}

export async function DELETE(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isFinite(id) || id <= 0) return apiError("id query parameter is required.", 400, "validation");
  try {
    const deleted = await deleteMediaById(id);
    if (!deleted) return apiError("Image not found.", 404, "not_found");
    // If this asset was uploaded from a device, remove the stored file too.
    if (deleted.imageUrl && deleted.imageUrl.startsWith("/uploads/")) {
      const filename = path.basename(deleted.imageUrl);
      if (isSafeUploadFilename(filename)) {
        await fs.unlink(path.join(uploadsDir(), filename)).catch(() => {});
      }
    }
    await recordAudit("media.delete", "media", deleted.slug, deleted.title);
    return json({ data: { deleted: true, slug: deleted.slug } });
  } catch {
    return apiError("Could not delete this image.", 500, "server_error");
  }
}
