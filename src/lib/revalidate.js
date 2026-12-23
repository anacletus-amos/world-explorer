import { revalidatePath } from "next/cache";

/**
 * Invalidate every cached public page after an admin mutation.
 * Route handlers mark the layout path for revalidation; the next visitor
 * gets a freshly rendered page while everyone else keeps the cached one.
 * Admin pages are dynamic and unaffected.
 */
export function revalidatePublicContent() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next request (tests, scripts) there is nothing to revalidate.
  }
}
