import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IMAGE_VARIANT_WIDTHS } from "../src/constants/imageVariants.js";
import { STUDIO_PHOTOS } from "../src/constants/studioPhotos.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(ROOT, "src");
const MANIFEST_PATH = path.join(SOURCE_DIR, "constants", "cdnVersions.json");
const ORIGIN_URL = "https://garbia.sgp1.digitaloceanspaces.com";
const IMAGE_ROOT = "images";
const VIDEO_ROOT = "videos/optimized";
const MEDIA_LITERAL = /["'`]([\w][\w ./()-]*\.(?:jpe?g|png|webp|avif|gif|mp4|webm))["'`]/gi;
const IMAGE_FOLDER_TEMPLATE = /cdnImage\(`([\w-]+)\/\$\{/g;
const VIDEO_FILE = /\.(mp4|webm)$/i;
const STUDIO_FORMATS = ["avif", "webp"];
const CONCURRENT_REQUESTS = 48;
const REQUEST_TIMEOUT_MS = 10000;
const VERSION_LENGTH = 10;

async function listSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return listSourceFiles(entryPath);
      return /\.jsx?$/.test(entry.name) ? [entryPath] : [];
    })
  );
  return nested.flat();
}

async function collectCandidateKeys() {
  const sourceFiles = await listSourceFiles(SOURCE_DIR);
  const sources = await Promise.all(sourceFiles.map((file) => readFile(file, "utf8")));
  const fileNames = new Set();
  const imageFolders = new Set([""]);

  for (const source of sources) {
    for (const [, fileName] of source.matchAll(MEDIA_LITERAL)) fileNames.add(fileName);
    for (const [, folder] of source.matchAll(IMAGE_FOLDER_TEMPLATE)) imageFolders.add(`${folder}/`);
  }

  const keys = new Set();
  for (const fileName of fileNames) {
    if (VIDEO_FILE.test(fileName)) {
      keys.add(`${VIDEO_ROOT}/${fileName}`);
      continue;
    }
    for (const folder of imageFolders) keys.add(`${IMAGE_ROOT}/${folder}${fileName}`);
  }

  for (const photoPath of Object.values(STUDIO_PHOTOS)) {
    for (const width of IMAGE_VARIANT_WIDTHS) {
      for (const format of STUDIO_FORMATS) {
        keys.add(`${IMAGE_ROOT}/${photoPath}-${width}.${format}`);
      }
    }
  }

  return [...keys].sort();
}

async function readFileVersion(key) {
  const response = await fetch(`${ORIGIN_URL}/${encodeURI(key)}`, {
    method: "HEAD",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status === 403 || response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const fingerprint =
    response.headers.get("etag") ??
    `${response.headers.get("last-modified")}:${response.headers.get("content-length")}`;
  return createHash("sha1").update(fingerprint).digest("hex").slice(0, VERSION_LENGTH);
}

async function readPreviousManifest() {
  try {
    return JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  } catch {
    return {};
  }
}

const previousManifest = await readPreviousManifest();
const queue = await collectCandidateKeys();
const versions = new Map();
const unreachableKeys = [];

async function processQueue() {
  while (queue.length > 0) {
    const key = queue.shift();
    try {
      const version = await readFileVersion(key);
      if (version) versions.set(key, version);
    } catch {
      unreachableKeys.push(key);
      if (previousManifest[key]) versions.set(key, previousManifest[key]);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENT_REQUESTS }, processQueue));

if (versions.size === 0) {
  console.warn("CDN versions: no files could be read, keeping the existing list");
} else {
  const manifest = Object.fromEntries([...versions].sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  const changed = Object.keys(manifest).filter(
    (key) => previousManifest[key] && previousManifest[key] !== manifest[key]
  );
  const added = Object.keys(manifest).filter((key) => !previousManifest[key]);
  console.log(
    `CDN versions: ${versions.size} files, ${changed.length} changed, ${added.length} new, ${unreachableKeys.length} unreachable`
  );
  changed.forEach((key) => console.log(`  changed: ${key}`));
}
