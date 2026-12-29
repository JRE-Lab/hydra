import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { compile } from "./compile.js";
import { detect } from "./detect.js";
import { prove } from "./prove.js";

export async function scanSource(name, source) {
  const results = [];
  for (const contract of compile(name, source)) {
    const findings = [];
    for (const f of detect(contract)) findings.push({ ...f, ...(await prove(contract, f)) });
    results.push({ contract: contract.name, file: name, findings });
  }
  return results;
}

export async function scanPath(path) {
  const files = statSync(path).isDirectory() ? readdirSync(path).filter((f) => f.endsWith(".sol")).sort().map((f) => join(path, f)) : [path];
  if (!files.length) throw new Error(`no .sol files in ${path}`);
  return (await Promise.all(files.map((f) => scanSource(basename(f), readFileSync(f, "utf8"))))).flat();
}
