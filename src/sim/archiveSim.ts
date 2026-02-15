import fs from "node:fs/promises";
import path from "node:path";

function pad(n: number, len: number) {
  return n.toString().padStart(len, "0");
}

function yyyymmdd(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}`;
}

function moveSuffixVariants(base: string, moveDate: Date) {
  // Several inconsistent patterns, like you described
  const stamp =
    `${moveDate.getFullYear()}${pad(moveDate.getMonth() + 1, 2)}${pad(moveDate.getDate(), 2)}` +
    `${pad(moveDate.getHours(), 2)}${pad(moveDate.getMinutes(), 2)}${pad(moveDate.getSeconds(), 2)}` +
    `${pad(moveDate.getMilliseconds(), 3)}`;

  return [
    `${base}.${stamp}`, // .dat.20250101120130001 style
    `${base}_${stamp}`, // .dat_2025...
    `${base}.moved_${stamp}`, // .dat.moved_...
    `${base}.${stamp}.bak`, // random extra
  ];
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function runArchiveSim(folderRoot: string) {
  const archiveDir = path.join(folderRoot, "ARCHIVE");
  await fs.mkdir(archiveDir, { recursive: true });

  while (true) {
    const entries = await fs.readdir(folderRoot, { withFileTypes: true });
    const datFiles = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().includes(".dat"))
      .map((e) => path.join(folderRoot, e.name));

    for (const filePath of datFiles) {
      // Randomly decide to archive ~30% each tick
      if (Math.random() > 0.3) continue;

      const moveDate = new Date();
      const base = path.basename(filePath);

      // sometimes goes to ARCHIVE directly (same day)
      // sometimes goes into date folder (simulate "older")
      const useDateFolder = Math.random() < 0.5;
      const targetDir = useDateFolder
        ? path.join(archiveDir, yyyymmdd(moveDate))
        : archiveDir;
      await fs.mkdir(targetDir, { recursive: true });

      const variants = moveSuffixVariants(base, moveDate);
      const newName = variants[randInt(0, variants.length - 1)];
      const destPath = path.join(targetDir, newName);

      try {
        await fs.rename(filePath, destPath);
      } catch {
        // file may be in-use; ignore and try later
      }
    }

    await new Promise((r) => setTimeout(r, 2000));
  }
}
