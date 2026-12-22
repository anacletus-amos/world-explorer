import { getStoryBySlug } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const story = await getStoryBySlug(slug);
    if (!story) return apiError("Story not found.", 404, "not_found");
    return json({ data: story });
  } catch {
    return apiError("Could not load this story.", 500, "server_error");
  }
}
