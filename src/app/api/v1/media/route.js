import { GET as galleryGET } from "../gallery/route.js";

/** Media library — same records as /gallery, exposed under the media name. */
export async function GET(request) {
  return galleryGET(request);
}
