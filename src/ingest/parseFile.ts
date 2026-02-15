import fs from "node:fs";
import readline from "node:readline";

export type EventTypeSpec = {
  delimiter: string;
  columns: string[];
};

export async function parsePipeFile(
  filePath: string,
  spec: EventTypeSpec,
  onRow: (
    rowIndex: number,
    payload: Record<string, string>,
    rawLine: string,
  ) => void,
): Promise<number> {
  const input = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });

  let rowIndex = 0;
  for await (const line of rl) {
    const rawLine = String(line);
    if (!rawLine.trim()) continue;
    const parts = rawLine.split(spec.delimiter);
    const payload: Record<string, string> = {};

    for (let i = 0; i < parts.length; i++) {
      const colName = spec.columns[i] ?? `col${i + 1}`;
      payload[colName] = parts[i];
    }
    onRow(rowIndex, payload, rawLine);
    rowIndex++;
  }
  return rowIndex;
}
