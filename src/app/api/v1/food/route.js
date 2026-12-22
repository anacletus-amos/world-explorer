import { themeCollection } from "@/lib/theme-route.js";

export async function GET(request) {
  return themeCollection(request, "food", "Food & cuisine");
}
