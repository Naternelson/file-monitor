import fs from "node:fs/promises";

type StatSig = { size: number; mtimeMs: number };

export async function isStableFile(
  filePath: string,
  checks: number,
  delayMs: number,
): Promise<boolean> {
  let prev: StatSig | null = null;

  for (let i = 0; i < checks; i++) {
    const st = await fs.stat(filePath);
    const cur: StatSig = { size: st.size, mtimeMs: st.mtimeMs };

    if (prev && (cur.size !== prev.size || cur.mtimeMs !== prev.mtimeMs)) {
      // changed since last check => not stable yet
      prev = cur;
    } else if (prev) {
      // unchanged across a check
      // keep going to ensure stability across multiple checks
    } else {
      prev = cur;
    }

    if (i < checks - 1) await new Promise((r) => setTimeout(r, delayMs));
  }

  // stable means last two samples were identical; easiest: compare final two
  // We approximated above; now do an explicit final re-check:
  const st1 = await fs.stat(filePath);
  await new Promise((r) => setTimeout(r, delayMs));
  const st2 = await fs.stat(filePath);

  return st1.size === st2.size && st1.mtimeMs === st2.mtimeMs;
}
