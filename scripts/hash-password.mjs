/**
 * Generate an ADMIN_PASSWORD_HASH value (bcrypt) for .env.local.
 * Usage: npm run hash-password -- "your-admin-password"
 * Note: the password appears in shell history — prefer a private terminal.
 */
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Usage: npm run hash-password -- "a-password-of-at-least-10-characters"');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 12);
console.log(hash);
console.log("\nFor .env.local use the base64 form (Next.js env loading expands $… and would corrupt a raw bcrypt hash in an env file):");
console.log(`ADMIN_PASSWORD_HASH_B64=${Buffer.from(hash, "utf8").toString("base64")}`);
console.log("Or set the raw hash above as a real process/hosting environment variable (not in an env file).");
