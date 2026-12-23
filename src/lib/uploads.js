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

/**
 * Verify the file signature instead of trusting the client-supplied MIME type.
 * Returns the detected extension or null when the bytes are not a supported image.
 */
export function sniffImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  const b = buffer;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return ".png";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return ".gif";
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return ".webp";
  if (b.subarray(4, 8).toString("ascii") === "ftyp" && ["avif", "avis"].includes(b.subarray(8, 12).toString("ascii"))) return ".avif";
  return null;
}
