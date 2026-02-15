import fs from "node:fs/promises";
import path from "node:path";

export async function stageCopy(
  sourcePath: string,
  stagingDir: string,
): Promise<string> {
  await fs.mkdir(stagingDir, { recursive: true });
  const tempName = `staged_${Date.now()}_${Math.random().toString(16).slice(2)}.dat`;
  const destPath = path.join(stagingDir, tempName);
  await fs.copyFile(sourcePath, destPath);
  return destPath;
}
