import fs from "node:fs/promises";
import path from "node:path";

import { randomUUID } from "node:crypto";

type GenConfig = {
  outDir: string;
  eventTypes: string[];
  filesPerTick: number;
  minRows: number;
  maxRows: number;
  tickMs: number;
};

function pad(n: number, len: number) {
  return n.toString().padStart(len, "0");
}

function makeBaseName(eventType: string, d: Date) {
  const y = d.getFullYear();
  const mo = pad(d.getMonth() + 1, 2);
  const da = pad(d.getDate(), 2);
  const hh = pad(d.getHours(), 2);
  const mm = pad(d.getMinutes(), 2);
  const ss = pad(d.getSeconds(), 2);
  const ms = pad(d.getMilliseconds(), 3);
  return `${eventType}${y}${mo}${da}${hh}${mm}${ss}${ms}.dat`;
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeRow(eventType: string, i: number) {
  // Totally fake columns for now; you can make these match real schemas later.
  // Keep it pipe-delimited.
  const palletId = `P${randInt(100000, 999999)}`;
  const sku = `SKU${randInt(1000, 9999)}`;
  const qty = `${randInt(1, 12)}`;
  const loc = `A${randInt(1, 40)}-${randInt(1, 20)}`;
  const status = ["OK", "WARN", "ERR"][randInt(0, 2)];
  const token = randomUUID().slice(0, 8);

  if (
    eventType.toLowerCase().startsWith("notifypalletcomplete".toLowerCase())
  ) {
    return [palletId, status, new Date().toISOString(), token].join("|");
  }
  // default addPallet-ish
  return [
    palletId,
    sku,
    qty,
    loc,
    new Date().toISOString(),
    token,
    String(i),
  ].join("|");
}

async function writeSlowly(filePath: string, lines: string[]) {
  // Simulate partial writes by writing in chunks
  const fh = await fs.open(filePath, "w");
  try {
    for (const line of lines) {
      await fh.write(line + "\n");
      // small delay to emulate the upstream system writing over time
      await new Promise((r) => setTimeout(r, randInt(10, 60)));
    }
  } finally {
    await fh.close();
  }
}

export async function startGenerator(cfg: GenConfig) {
  await fs.mkdir(cfg.outDir, { recursive: true });

  console.log(`Dummy generator writing to: ${cfg.outDir}`);

  while (true) {
    const now = new Date();

    for (let f = 0; f < cfg.filesPerTick; f++) {
      const eventType = cfg.eventTypes[randInt(0, cfg.eventTypes.length - 1)];
      const baseName = makeBaseName(eventType, now);
      const fullPath = path.join(cfg.outDir, baseName);

      const rows = randInt(cfg.minRows, cfg.maxRows);
      const lines = Array.from({ length: rows }, (_, i) =>
        makeRow(eventType, i),
      );

      await writeSlowly(fullPath, lines);
    }

    await new Promise((r) => setTimeout(r, cfg.tickMs));
  }
}
