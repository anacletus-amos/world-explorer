/**
 * Lightweight static accessibility checks on rendered HTML:
 * language, a single h1, duplicate ids, image alt attributes, links with
 * hrefs, named buttons and safe target="_blank" links.
 *
 * Usage: node scripts/audit-html.mjs http://127.0.0.1:3100
 */
const base = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const pages = ["/", "/countries/tanzania", "/countries/tanzania/culture", "/countries/japan/travel-guide", "/gallery", "/tourism-resources", "/admin/login", "/stories"];

function stripTags(value = "") {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

async function audit(pagePath) {
  const res = await fetch(`${base}${pagePath}`);
  const html = await res.text();
  // Ignore markup inside inline scripts/styles (React streaming payloads
  // contain strings like "a.length" that are not real anchors).
  const markup = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const issues = [];

  if (!/<html[^>]*\blang=["'][^"']+["']/i.test(markup)) issues.push("html lang attribute missing");

  const h1 = [...markup.matchAll(/<h1\b/gi)].length;
  if (h1 !== 1) issues.push(`expected exactly one h1, found ${h1}`);

  const ids = [...markup.matchAll(/\sid=["']([^"']+)["']/gi)].map((m) => m[1]);
  const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  if (duplicateIds.length) issues.push(`duplicate ids: ${duplicateIds.slice(0, 6).join(", ")}`);

  const images = [...markup.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const missingAlt = images.filter((tag) => !/\salt=/.test(tag));
  if (missingAlt.length) issues.push(`${missingAlt.length} image(s) without an alt attribute`);

  const anchors = [...markup.matchAll(/<a\b[^>]*>/gi)].map((m) => m[0]);
  const noHref = anchors.filter((tag) => !/\shref=/.test(tag) && !/\srole=/.test(tag));
  if (noHref.length) issues.push(`${noHref.length} anchor(s) without href`);

  const unsafeBlank = anchors.filter((tag) => /target=["']_blank["']/.test(tag) && !/rel=["'][^"']*no(?:opener|referrer)/.test(tag));
  if (unsafeBlank.length) issues.push(`${unsafeBlank.length} target="_blank" link(s) missing rel=noopener/noreferrer`);

  const buttons = [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
  const unnamed = buttons.filter(([, attrs, inner]) =>
    !stripTags(inner) && !/\saria-label=/.test(attrs) && !/\saria-labelledby=/.test(attrs) && !/\stitle=/.test(attrs));
  if (unnamed.length) issues.push(`${unnamed.length} button(s) without an accessible name`);

  return { pagePath, status: res.status, issues };
}

let failures = 0;
for (const pagePath of pages) {
  const { status, issues } = await audit(pagePath);
  if (status !== 200 || issues.length) failures += 1;
  console.log(`${status === 200 && !issues.length ? "PASS" : "FAIL"}  ${pagePath}  (HTTP ${status})`);
  for (const issue of issues) console.log(`        - ${issue}`);
}
console.log(failures ? `\n${failures} page(s) with findings.` : "\nNo findings in the audited HTML.");
if (failures) process.exitCode = 1;
