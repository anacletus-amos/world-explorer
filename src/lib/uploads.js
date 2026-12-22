import path from "node:path";

/**
 * Device-uploaded assets are stored in data/uploads/ and served by the
 * /uploads/[filename] route handler. (Storing into public/ after a
 * production server has started is unreliable: Next serves public files
 * known at startup, so late uploads 404 — a dedicated route avoids that.)
 */
export function uploadsDir() {
  return path.join(process.cwd(), "data", "uploads");
}

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export function contentTypeFor(filename) {
  return CONTENT_TYPES[path.extname(filename).toLowerCase()] || "application/octet-stream";
}

export function isSafeUploadFilename(filename) {
  return (
    typeof filename === "string" &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) &&
    !filename.includes("..") &&
    path.basename(filename) === filename
  );
}
