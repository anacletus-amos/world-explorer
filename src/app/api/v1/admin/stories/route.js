import { requireAdmin } from "@/lib/auth.js";
import {
  listAdminStories, upsertStory, getStoryForAdmin, updateStoryBySlug, deleteStoryBySlug, recordAudit, getCountryForAdmin,
} from "@/lib/db/queries.js";
import { parsePagination, slugify } from "@/lib/format.js";
import { json, apiError, crossOriginError } from "@/lib/api.js";
import { revalidatePublicContent } from "@/lib/revalidate.js";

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
  if (has("countrySlug")) {
    out.countrySlug = typeof body.countrySlug === "string" ? body.countrySlug.trim().slice(0, 200) : "";
  }
  return { fields: out };
}

async function checkCountry(fields) {
  if (!fields?.countrySlug) return null;
  const country = await getCountryForAdmin(fields.countrySlug);
  return country ? null : `Country “${fields.countrySlug}” does not exist in the directory.`;
}

async function auth() {
  const result = await requireAdmin("content");
  return result.error ? { error: apiError(result.error, result.status, "unauthorized") } : result;
}

export async function GET(request) {
  const session = await auth();
  if (session.error) return session.error;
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
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  const checked = cleanFields(body, { partial: false });
  if (checked.error) return apiError(checked.error, 422, "validation");
  const countryError = await checkCountry(checked.fields);
  if (countryError) return apiError(countryError, 422, "validation");
  try {
    let slug = slugify(checked.fields.title) || "story";
    for (let i = 0; i < 8 && (await getStoryForAdmin(slug)); i += 1) {
      slug = `${slugify(checked.fields.title)}-${Math.random().toString(36).slice(2, 8)}`;
    }
    await upsertStory({ slug, ...checked.fields });
    if (checked.fields.isPublished === false) await updateStoryBySlug(slug, { isPublished: false });
    const created = await getStoryForAdmin(slug);
    await recordAudit("story.create", "story", slug, created.title);
    revalidatePublicContent();
    return json({ data: created }, { status: 201 });
  } catch {
    return apiError("Could not create this story.", 500, "server_error");
  }
}

export async function PATCH(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  let body;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400, "invalid_body"); }
  if (typeof body?.slug !== "string" || !body.slug) return apiError("slug is required.", 400, "validation");
  const checked = cleanFields(body, { partial: true });
  if (checked.error) return apiError(checked.error, 422, "validation");
  const countryError = await checkCountry(checked.fields);
  if (countryError) return apiError(countryError, 422, "validation");
  try {
    const updated = await updateStoryBySlug(body.slug, checked.fields);
    if (!updated) return apiError("Story not found.", 404, "not_found");
    await recordAudit("story.update", "story", body.slug, `fields: ${Object.keys(checked.fields).join(", ")}`);
    revalidatePublicContent();
    return json({ data: updated });
  } catch {
    return apiError("Could not update this story.", 500, "server_error");
  }
}

export async function DELETE(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const session = await auth();
  if (session.error) return session.error;
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return apiError("slug query parameter is required.", 400, "validation");
  try {
    const deleted = await deleteStoryBySlug(slug);
    if (!deleted) return apiError("Story not found.", 404, "not_found");
    await recordAudit("story.delete", "story", slug, deleted.title);
    revalidatePublicContent();
    return json({ data: { deleted: true, slug } });
  } catch {
    return apiError("Could not delete this story.", 500, "server_error");
  }
}
