// Usage: node src/cli.js <file or folder> [--html page.html] [--json] [--strict]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { page } from "./report.js";
import { scanPath } from "./scan.js";

const args = process.argv.slice(2);
const htmlAt = args.indexOf("--html");
const html = htmlAt >= 0 ? args.splice(htmlAt, 2)[1] : null;
const path = args.find((a) => !a.startsWith("--"));
if (!path || (htmlAt >= 0 && !html)) {
  console.error("Usage: npm run scan -- <file or folder> [--html page.html] [--json] [--strict]");
  process.exit(2);
}
try {
  const results = await scanPath(path);
  const all = results.flatMap((r) => r.findings.map((f) => ({ contract: r.contract, ...f })));
  if (args.includes("--json")) console.log(JSON.stringify(results, null, 2));
  else {
    for (const f of all) console.log(`${f.status.toUpperCase().padEnd(15)} ${f.contract}.${f.function} (line ${f.line})  ${f.rule}\n${" ".repeat(16)}${f.proof}`);
    const n = (s) => all.filter((f) => f.status === s).length;
    console.log(`\n${results.length} contracts, ${all.length} suspicions: ${n("confirmed")} confirmed, ${n("not confirmed")} not confirmed, ${n("could not test")} could not be tested`);
  }
  if (html) {
    mkdirSync(dirname(html), { recursive: true });
    writeFileSync(html, page(results));
  }
  // --strict makes the command fail, for use in automated checks.
  if (args.includes("--strict") && all.some((f) => f.status !== "not confirmed")) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
