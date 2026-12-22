import { getSession } from "@/lib/auth.js";
import { json } from "@/lib/api.js";

export async function GET() {
  const session = await getSession();
  return json({
    data: {
      authenticated: session !== null,
      role: session?.role || null,
      name: session?.name || null,
      email: session?.email || null,
    },
  });
}
