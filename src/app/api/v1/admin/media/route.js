import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth.js";
import {
  listAdminMedia, upsertMedia, getMediaBySlug, getMediaById, updateMediaById, deleteMediaById, recordAudit,
  getMediaUsage, countMediaWithSameImage,
} from "@/lib/db/queries.js";
import { validateMediaFields, placementNote } from "@/lib/media-admin.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { uploadsDir, isSafeUploadFilename } from "@/lib/uploads.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

async function uniqueMediaSlug(title) {
  const base = slugify(title) || "image";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = attempt === 0 ? "" : `-${Math.random().toString(36).slice(2, 8)}`;
    const candidate = `${base}${suffix}`;
    if (!(await getMediaBySlug(candidate))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function auth() {
  const result = await requireAdmin("media");
  return result.error ? { error: apiError(result.error, result.status, "unauthorized") } : result;
}

export async function GET(request) {
  const session = await auth();
  if (session.error) return session.error;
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
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = await validateMediaFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const slug = await uniqueMediaSlug(checked.fields.title);
    await upsertMedia({ slug, ...checked.fields });
    const created = await getMediaBySlug(slug);
    await recordAudit("media.create", "media", slug, `link asset, category=${created.category}, country=${created.countrySlug || "none"}`);
    revalidatePublicContent();
    return json({ data: created, meta: { placedIn: placementNote(created) } }, { status: 201 });
  } catch {
    return apiError("Could not add this image.", 500, "server_error");
  }
}

export async function PATCH(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const id = Number(body?.id);
  if (!Number.isFinite(id) || id <= 0) return apiError("id is required.", 400, "validation");
  const checked = await validateMediaFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const before = await getMediaById(id);
    const updated = await updateMediaById(id, checked.fields);
    if (!updated) return apiError("Image not found.", 404, "not_found");
    // Replacing an uploaded file? Remove the orphaned file only when no other
    // media record references it.
    if (before?.imageUrl && before.imageUrl !== updated.imageUrl && before.imageUrl.startsWith("/uploads/")) {
      const shared = await countMediaWithSameImage(before.imageUrl);
      if (shared === 0) {
        const filename = path.basename(before.imageUrl);
        if (isSafeUploadFilename(filename)) await fs.unlink(path.join(uploadsDir(), filename)).catch(() => {});
      }
    }
    await recordAudit("media.update", "media", updated.slug, `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated, meta: { placedIn: placementNote(updated) } });
  } catch {
    return apiError("Could not update this image.", 500, "server_error");
  }
}

export async function DELETE(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isFinite(id) || id <= 0) return apiError("id query parameter is required.", 400, "validation");
  try {
    const existing = await getMediaById(id);
    if (!existing) return apiError("Image not found.", 404, "not_found");
    const usage = await getMediaUsage(id);
    const force = url.searchParams.get("force") === "1";
    if (usage.total > 0 && !force) {
      return json({
        error: {
          message: `This image is still referenced by ${usage.total} placement${usage.total === 1 ? "" : "s"}${usage.countries.length ? ` (countries: ${usage.countries.join(", ")})` : ""}. Unpublish or remove those placements first, or repeat the request with force=1 after confirming.`,
          code: "in_use",
        },
        usage,
      }, { status: 409 });
    }
    const sharedUrl = usage.otherMediaWithSameUrl > 0;
    const deleted = await deleteMediaById(id);
    if (!deleted) return apiError("Image not found.", 404, "not_found");
    // If this asset was uploaded from a device, remove the stored file too,
    // unless another media record still references the same file.
    if (!sharedUrl && deleted.imageUrl && deleted.imageUrl.startsWith("/uploads/")) {
      const filename = path.basename(deleted.imageUrl);
      if (isSafeUploadFilename(filename)) {
        await fs.unlink(path.join(uploadsDir(), filename)).catch(() => {});
      }
    }
    await recordAudit("media.delete", "media", deleted.slug, `${deleted.title}${usage.total ? ` (forced, ${usage.total} placements removed)` : ""}`);
    revalidatePublicContent();
    return json({ data: { deleted: true, slug: deleted.slug, removedPlacements: usage.total } });
  } catch {
    return apiError("Could not delete this image.", 500, "server_error");
  }
}
