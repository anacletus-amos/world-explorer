import { getCountryBySlug } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const country = await getCountryBySlug(slug);
    if (!country) return apiError("Country not found.", 404, "not_found");
    return json({ data: country });
  } catch {
    return apiError("Could not load this country.", 500, "server_error");
  }
}
