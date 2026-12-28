/* eslint-disable no-console */
/**
 * Post-build subpath patcher for GitHub Pages project sites (e.g. /Kirill).
 * daedalOS expects its virtual filesystem assets at root (/System, /Program Files, /Users, /.index).
 * When GITHUB_PAGES_BASE_PATH is set (e.g. "/Kirill"), this rewrites hardcoded root-relative
 * asset references inside the exported `out/` directory without mutating source files.
 */
const fs = require("fs");
const path = require("path");

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

if (!basePath) {
  console.log("[patchBasePath] No NEXT_PUBLIC_BASE_PATH set; skipping.");
  process.exit(0);
}

const outDir = path.resolve(__dirname, "..", "out");
if (!fs.existsSync(outDir)) {
  console.error("[patchBasePath] Missing out/ directory.");
  process.exit(1);
}

// NOTE: Do NOT rewrite "/Users/" inside JS bundles because daedalOS uses "/Users/Public/..."
// as its internal virtual filesystem path (BrowserFS). HTTP requests are prefixed at runtime
// via the tiny fetch/XHR shim in pages/_document.tsx.
const PREFIXES = [
  "/System/",
  "/Program Files/",
  "/.index/",
  "/models/",
  "/favicon.ico",
  "/session.json",
];

const TEXT_EXTS = new Set([".html", ".js", ".mjs", ".css", ".json"]);

let touchedFiles = 0;

// Icons und Favicon setzt der Code selbst per withBasePath. Stünde das Präfix schon
// im Bundle, erkennt der Desktop sie nicht mehr als Icon und sucht am falschen Ort.
// session.json liegt im Dateisystem vom Desktop, mit Präfix ginge das Speichern schief.
const RUNTIME_PREFIXES = new Set([
  "/System/Icons/",
  "/favicon.ico",
  "/session.json",
]);

function rewriteContent(text, isBundle) {
  let updated = text;
  for (const prefix of PREFIXES) {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Only rewrite when immediately preceded by a quote, opening paren, or CSS url(,
    // and NOT already prefixed with basePath.
    const re = new RegExp(`(["'\`(])(${escaped})`, "g");
    updated = updated.replace(re, (match, delim, target, offset, whole) => {
      if (
        isBundle &&
        [...RUNTIME_PREFIXES].some((runtime) =>
          whole.startsWith(runtime, offset + delim.length)
        )
      ) {
        return match;
      }

      return `${delim}${basePath}${target}`;
    });
  }
  // Avoid accidental double prefixing
  const doublePrefix = `${basePath}${basePath}/`;
  while (updated.includes(doublePrefix)) {
    updated = updated.split(doublePrefix).join(`${basePath}/`);
  }
  return updated;
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (TEXT_EXTS.has(path.extname(entry.name))) {
      // Never rewrite virtual filesystem index paths inside fs.9p.json or search index
      const rel = path.relative(outDir, full);
      if (rel.startsWith(".index/")) continue;
      const original = fs.readFileSync(full, "utf8");
      const rewritten = rewriteContent(original, rel.startsWith("_next/"));
      if (rewritten !== original) {
        fs.writeFileSync(full, rewritten, "utf8");
        touchedFiles += 1;
      }
    }
  }
}

walk(outDir);
// Ensure GitHub Pages does not run Jekyll (which would strip `.index/` and `_next/`)
fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
console.log(
  `[patchBasePath] Patched ${touchedFiles} files for basePath=${basePath} and wrote .nojekyll`
);
