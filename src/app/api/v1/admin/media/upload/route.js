import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth.js";
import { upsertMedia, getMediaBySlug, getCountryForAdmin, recordAudit } from "@/lib/db/queries.js";
import { MEDIA_CATEGORIES, placementNote } from "@/lib/media-admin.js";
import { slugify } from "@/lib/format.js";
import { uploadsDir, sniffImageType } from "@/lib/uploads.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const auth = await requireAdmin("media");
  if (auth.error) return apiError(auth.error, auth.status, "unauthorized");
  let form;
  try {
    form = await request.formData();
  } catch {
    return apiError("Expected a multipart form upload.", 400, "invalid_body");
  }
  const file = form.get("file");
  if (!file || typeof file === "string") return apiError("No image file was provided.", 422, "validation");
  if (file.size > MAX_BYTES) return apiError("Image is larger than the 5 MB upload limit.", 422, "validation");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = sniffImageType(bytes);
  if (!ext) return apiError("Only valid JPEG, PNG, WebP, GIF or AVIF images can be uploaded.", 422, "validation");

  const text = (name, max = 2000) => String(form.get(name) || "").trim().slice(0, max);
  const title = text("title", 200) || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Uploaded image";
  const category = text("category", 50) || "landscape";
  if (!MEDIA_CATEGORIES.includes(category)) {
    return apiError(`Category must be one of: ${MEDIA_CATEGORIES.join(", ")}.`, 422, "validation");
  }
  const countrySlug = text("countrySlug", 200) || null;
  if (countrySlug) {
    const country = await getCountryForAdmin(countrySlug);
    if (!country) return apiError(`Country "${countrySlug}" does not exist in the directory.`, 422, "validation");
  }

  const dir = uploadsDir();
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), bytes);

    const baseSlug = slugify(title) || "image";
    let slug = baseSlug;
    for (let i = 0; i < 8 && (await getMediaBySlug(slug)); i += 1) {
      slug = `${baseSlug}-${Math.random().toString(36).slice(2, 8)}`;
    }
    await upsertMedia({
      slug,
      title,
      altText: text("altText", 2000) || text("description", 2000),
      imageUrl: `/uploads/${filename}`,
      sourceUrl: text("sourceUrl", 4000) || null,
      photographer: text("photographer", 200) || null,
      license: text("license", 200) || null,
      attribution: text("attribution", 500) || null,
      countrySlug,
      category,
      destinationSlug: text("destinationSlug", 200) || null,
      citySlug: text("citySlug", 200) || null,
      isPublished: form.get("isPublished") !== "false",
    });
    const created = await getMediaBySlug(slug);
    await recordAudit("media.upload", "media", slug, `device upload, category=${category}, country=${countrySlug || "none"}`);
    revalidatePublicContent();
    return json({ data: created, meta: { placedIn: placementNote(created) } }, { status: 201 });
  } catch {
    // Never leave an orphaned file behind when the database write fails.
    await fs.unlink(path.join(dir, filename)).catch(() => {});
    return apiError("Could not store the uploaded image.", 500, "server_error");
  }
}
