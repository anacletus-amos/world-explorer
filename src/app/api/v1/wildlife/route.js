import { themeCollection } from "@/lib/theme-route.js";

export async function GET(request) {
  return themeCollection(request, "wildlife", "Wildlife & biodiversity");
}
