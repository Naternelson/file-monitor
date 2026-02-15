import fs from "node:fs/promises";
import path from "node:path";
import { isDatFile } from "../util/paths";

export async function listDataFilesShallow(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.join(dir, e.name))
    .filter(isDatFile);
}
