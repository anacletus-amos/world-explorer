import { isAdmin } from "@/lib/auth.js";
import {
  listAdminStories, upsertStory, getStoryForAdmin, updateStoryBySlug, deleteStoryBySlug, recordAudit,
} from "@/lib/db/queries.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { json, apiError } from "@/lib/api.js";

function cleanFields(body, { partial = false } = {}) {
  const has = (k) => body?.[k] !== undefined;
  const out = {};
  if (!partial || has("title")) {
    out.title = typeof body?.title === "string" ? body.title.trim().slice(0, 300) : "";
    if (!out.title) return { error: "Story title is required." };
  }
  if (!partial || has("excerpt")) out.excerpt = typeof body?.excerpt === "string" ? body.excerpt.trim().slice(0, 2000) : "";
  if (!partial || has("body")) {
    out.body = typeof body?.body === "string" ? body.body.trim().slice(0, 60000) : "";
    if (!out.body) return { error: "Story body is required." };
  }
  if (!partial || has("category")) out.category = (typeof body?.category === "string" && body.category.trim()) || "learning";
  if (!partial || has("heroImage")) {
    const v = typeof body?.heroImage === "string" ? body.heroImage.trim().slice(0, 4000) : "";
    out.heroImage = v || null;
    if (v && (v.startsWith("https://") || v.startsWith("/uploads/"))) {
      out.heroImage = v;
    } else if (v) {
      return { error: "Hero image must be an https:// link or an uploaded /uploads/ path." };
    }
  }
  if (has("isPublished")) {
    if (typeof body.isPublished !== "boolean") return { error: "isPublished must be a boolean." };
    out.isPublished = body.isPublished;
  }
  return { fields: out };
}

export async function GET(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 25 });
    const result = await listAdminStories({ q: url.searchParams.get("q") || "", page, limit });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load stories.", 500, "server_error");
  }
}

export async function POST(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = cleanFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    let slug = slugify(checked.fields.title) || "story";
    for (let i = 0; i < 8 && (await getStoryForAdmin(slug)); i += 1) {
      slug = `${slugify(checked.fields.title)}-${Math.random().toString(36).slice(2, 8)}`;
    }
    await upsertStory({ slug, ...checked.fields });
    if (checked.fields.isPublished === false) await updateStoryBySlug(slug, { isPublished: false });
    const created = await getStoryForAdmin(slug);
    await recordAudit("story.create", "story", slug, created.title);
    return json({ data: created }, { status: 201 });
  } catch {
    return apiError("Could not create this story.", 500, "server_error");
  }
}

export async function PATCH(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  if (typeof body?.slug !== "string" || !body.slug) return apiError("slug is required.", 400, "validation");
  const checked = cleanFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  try {
    const updated = await updateStoryBySlug(body.slug, checked.fields);
    if (!updated) return apiError("Story not found.", 404, "not_found");
    await recordAudit("story.update", "story", body.slug, `fields: ${Object.keys(checked.fields).join(", ")}`);
    return json({ data: updated });
  } catch {
    return apiError("Could not update this story.", 500, "server_error");
  }
}

export async function DELETE(request) {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return apiError("slug query parameter is required.", 400, "validation");
  try {
    const deleted = await deleteStoryBySlug(slug);
    if (!deleted) return apiError("Story not found.", 404, "not_found");
    await recordAudit("story.delete", "story", slug, deleted.title);
    return json({ data: { deleted: true, slug } });
  } catch {
    return apiError("Could not delete this story.", 500, "server_error");
  }
}
