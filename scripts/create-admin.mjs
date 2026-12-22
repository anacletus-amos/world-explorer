/**
 * Create/update the single administrator account in the users table.
 *
 * Reads (from the environment — never from source code):
 *   ADMIN_EMAIL          required
 *   ADMIN_PASSWORD_HASH  required (bcrypt hash from: npm run hash-password -- "…")
 *   ADMIN_NAME           optional (default "Administrator")
 *
 * Plaintext passwords are never written anywhere by this script.
 */
import { upsertUserByEmail } from "../src/lib/db/queries.js";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
let hash = process.env.ADMIN_PASSWORD_HASH || "";
if (!hash.startsWith("$2") && process.env.ADMIN_PASSWORD_HASH_B64) {
  try { hash = Buffer.from(process.env.ADMIN_PASSWORD_HASH_B64, "base64").toString("utf8"); } catch { /* keep raw */ }
}
const name = (process.env.ADMIN_NAME || "Administrator").trim();

if (!email || !email.includes("@")) {
  console.error("Set ADMIN_EMAIL to the administrator email address.");
  process.exit(1);
}
if (!hash.startsWith("$2")) {
  console.error('Set ADMIN_PASSWORD_HASH to a bcrypt hash. Generate one with: npm run hash-password -- "your-password"');
  process.exit(1);
}

const user = await upsertUserByEmail({ name, email, passwordHash: hash, role: "admin" });
console.log(`Administrator ready: ${user.name} <${user.email}> (role: ${user.role}, active: ${user.isActive})`);
