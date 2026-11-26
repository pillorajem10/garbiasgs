import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const ENTRY_EXTENSION = ".json";

export function createOutbox({ directory, maxEntries }) {
  const entryPath = (id) => path.join(directory, `${id}${ENTRY_EXTENSION}`);

  async function listIds() {
    await mkdir(directory, { recursive: true });
    const fileNames = await readdir(directory);
    return fileNames
      .filter((fileName) => fileName.endsWith(ENTRY_EXTENSION))
      .map((fileName) => fileName.slice(0, -ENTRY_EXTENSION.length))
      .sort();
  }

  async function save(inquiry) {
    const pendingIds = await listIds();
    if (pendingIds.length >= maxEntries) throw new Error("outbox_full");

    const createdAt = Date.now();
    const entry = { id: `${createdAt}-${randomUUID()}`, createdAt, inquiry };
    const temporaryPath = `${entryPath(entry.id)}.tmp`;

    await writeFile(temporaryPath, JSON.stringify(entry), { mode: 0o600 });
    await rename(temporaryPath, entryPath(entry.id));
    return entry;
  }

  async function list() {
    const entries = await Promise.all(
      (await listIds()).map(async (id) => {
        try {
          return JSON.parse(await readFile(entryPath(id), "utf8"));
        } catch (error) {
          if (error.code !== "ENOENT") console.error(`Could not read saved inquiry ${id}:`, error.message);
          return null;
        }
      })
    );
    return entries.filter(Boolean);
  }

  async function remove(id) {
    await unlink(entryPath(id));
  }

  return { save, list, remove };
}
