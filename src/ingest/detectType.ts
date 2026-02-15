import path from "node:path";

export function detectEventType(filePath: string, knownTypes: string[]) {
  const name = path.basename(filePath).toLowerCase();

  const matches = knownTypes
    .filter((t) => name.startsWith(t.toLowerCase()))
    .sort((a, b) => b.length - a.length);

  return matches[0] ?? `unknown`;
}
