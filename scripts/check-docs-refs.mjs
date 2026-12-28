#!/usr/bin/env node
/**
 * Fail when markdown docs mention npm scripts or src/ paths that do not exist.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "coverage",
  "dist",
]);

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const scripts = new Set(Object.keys(pkg.scripts ?? {}));

const NPM_BUILTINS = new Set([
  "install",
  "ci",
  "i",
  "init",
  "publish",
  "pack",
  "audit",
  "fund",
  "update",
  "outdated",
  "ls",
  "list",
  "exec",
  "explain",
  "why",
  "rebuild",
  "cache",
  "config",
  "help",
  "version",
  "prefix",
  "root",
  "bin",
  "dedupe",
  "prune",
  "link",
  "unlink",
  "login",
  "logout",
  "whoami",
  "view",
  "info",
  "show",
  "search",
  "star",
  "stars",
  "unstar",
  "owner",
  "team",
  "access",
  "token",
  "profile",
  "hook",
  "org",
  "docs",
  "repo",
  "bugs",
  "home",
  "explore",
  "faq",
  "find",
  "completion",
  "doctor",
  "edit",
  "query",
  "sbom",
]);

function walkMarkdown(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      files.push(...walkMarkdown(fullPath));
    } else if (entry.endsWith(".md")) {
      files.push(fullPath);
    }
  }
  return files;
}

function globToRegExp(pattern) {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "<<<GLOBSTAR>>>")
    .replace(/\*/g, "[^/]*")
    .replace(/<<<GLOBSTAR>>>/g, ".*");
  return new RegExp(`^${escaped}$`);
}

function walkFiles(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      walkFiles(fullPath, files);
    } else {
      files.push(relative(ROOT, fullPath).replaceAll("\\", "/"));
    }
  }
  return files;
}

function globMatches(pattern) {
  const matcher = globToRegExp(pattern);
  return walkFiles(ROOT).some((file) => matcher.test(file));
}

function srcPathExists(rawPath) {
  const cleaned = rawPath.replace(/[.,;:]+$/, "");
  if (cleaned.includes("*")) {
    return globMatches(cleaned);
  }
  const absolute = join(ROOT, cleaned);
  if (existsSync(absolute)) return true;
  if (cleaned.endsWith("/")) {
    return existsSync(join(ROOT, cleaned.slice(0, -1)));
  }
  return false;
}

const npmRunPattern = /\bnpm run ([A-Za-z0-9:_-]+)/g;
const npmBuiltinOrScriptPattern = /\bnpm (test|start|stop|restart)\b/g;
const srcPathPattern = /\bsrc\/[A-Za-z0-9_./\[\]*-]+/g;

const problems = [];

for (const file of walkMarkdown(ROOT)) {
  const rel = relative(ROOT, file);
  const contents = readFileSync(file, "utf8");

  for (const match of contents.matchAll(npmRunPattern)) {
    const script = match[1];
    if (!scripts.has(script)) {
      problems.push(`${rel}: npm script "${script}" does not exist`);
    }
  }

  for (const match of contents.matchAll(npmBuiltinOrScriptPattern)) {
    const script = match[1];
    if (!scripts.has(script) && !NPM_BUILTINS.has(script)) {
      problems.push(`${rel}: npm script "${script}" does not exist`);
    }
  }

  for (const match of contents.matchAll(srcPathPattern)) {
    const srcPath = match[0];
    if (!srcPathExists(srcPath)) {
      problems.push(`${rel}: path "${srcPath}" does not exist`);
    }
  }
}

if (problems.length > 0) {
  console.error("Docs reference missing npm scripts or src/ paths:");
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exit(1);
}

console.log("Docs npm scripts and src/ paths all resolve.");
