import { listTourismResources } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

/** Public, published official tourism resources. */
export async function GET(request) {
  try {
    const url = new URL(request.url);
    const data = await listTourismResources({
      countrySlug: url.searchParams.get("country") || "",
      scope: url.searchParams.get("scope") || "",
      onlyPublished: true,
    });
    return json({ data });
  } catch {
    return apiError("Could not load tourism resources.", 500, "server_error");
  }
}
