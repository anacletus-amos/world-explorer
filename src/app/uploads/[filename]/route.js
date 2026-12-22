import fs from "node:fs/promises";
import path from "node:path";
import { uploadsDir, contentTypeFor, isSafeUploadFilename } from "@/lib/uploads.js";

export async function GET(request, { params }) {
  const { filename } = await params;
  if (!isSafeUploadFilename(filename)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const bytes = await fs.readFile(path.join(uploadsDir(), filename));
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentTypeFor(filename),
        // Filenames are unique per upload, so responses can be cached immutably.
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
