import path from "node:path";
export function isDatFile(p: string) {
  return p.toLowerCase().endsWith(".dat") || p.toLowerCase().includes(".dat.");
}

export function basename(p: string) {
  return path.basename(p);
}
