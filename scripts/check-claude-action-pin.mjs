#!/usr/bin/env node
/**
 * Fail if any GitHub workflow still pins claude-code-action to @beta.
 * Nested workflow files are included because GitHub only runs files
 * directly under .github/workflows/, but leftover nested copies can
 * still reintroduce the unpinned action later.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const WORKFLOWS_DIR = join(ROOT, ".github", "workflows");
const BETA_PIN = /claude-code-action@beta\b/;

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      files.push(...walk(fullPath));
    } else if (/\.ya?ml$/i.test(entry)) {
      files.push(fullPath);
    }
  }
  return files;
}

const offenders = [];
for (const file of walk(WORKFLOWS_DIR)) {
  const contents = readFileSync(file, "utf8");
  if (BETA_PIN.test(contents)) {
    offenders.push(relative(ROOT, file));
  }
}

if (offenders.length > 0) {
  console.error("Found claude-code-action@beta in:");
  for (const file of offenders) {
    console.error(`  - ${file}`);
  }
  console.error("Pin anthropics/claude-code-action to @v1.");
  process.exit(1);
}

console.log("All workflows pin claude-code-action away from @beta.");
