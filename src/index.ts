import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import pLimit from "p-limit";
import { EventTypeSpec, parsePipeFile } from "./ingest/parseFile";
import { openDB } from "./db/db";
import { CONFIG } from "./config/appConfig";
import { isStableFile } from "./scan/isStable";
import { stageCopy } from "./ingest/stageCopy";
import { sha256File } from "./ingest/hashFile";
import { detectEventType } from "./ingest/detectType";
import { listDataFilesShallow } from "./scan/scanFolders";

type EventTypeMap = Record<string, EventTypeSpec>;

function loadEventTypes(): EventTypeMap {
  const yamlText = fs.readFileSync(
    path.join("src", "config", "eventTypes.yaml"),
    "utf-8",
  );
  return YAML.parse(yamlText) as EventTypeMap;
}

function nowISO() {
  return new Date().toISOString();
}

async function ingestOne(
  db: ReturnType<typeof openDB>,
  sourceRoot: string,
  filepath: string,
  eventTypes: EventTypeMap,
) {
  const stable = await isStableFile(
    filepath,
    CONFIG.stableChecks,
    CONFIG.stableCheckDelayMs,
  );
  if (!stable) return;

  console.log(`Ingesting ${filepath}`);
  const stagedPath = await stageCopy(filepath, CONFIG.stagingDir);
  const hash = await sha256File(stagedPath);

  const knownTypes = Object.keys(eventTypes);
  const eventType = detectEventType(filepath, knownTypes);
  const spec = eventTypes[eventType] ?? { delimiter: "|", columns: [] };

  const st = fs.statSync(filepath);

  const exists = db
    .prepare(`SELECT hash FROM files WHERE hash = ?`)
    .get(hash) as { hash: string } | undefined;

  const t = nowISO();
  if (exists) {
    db.prepare(
      `
        UPDATE files
        SET last_seen_at = ?, last_seen_path = ?, file_mtime_ms = ?, file_size = ? 
        WHERE hash = ?
    `,
    ).run(t, filepath, st.mtime, st.size, hash);
    fs.unlinkSync(stagedPath);
    return;
  }

  db.prepare(
    `
    INSERT INTO files (
      hash, event_type, source_root,
      first_seen_at, last_seen_at,
      first_seen_path, last_seen_path,
      file_mtime_ms, file_size,
      row_count, parse_status, error
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'PARSING', NULL)
    `,
  ).run(
    hash,
    eventType,
    sourceRoot,
    t,
    t,
    filepath,
    filepath,
    st.mtimeMs,
    st.size,
  );

  const insertEvent = db.prepare(`
    INSERT INTO events (file_hash, event_type, source_root, row_index, payload_json, raw_line, ingested_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let rowCount = 0;

  const txn = db.transaction(() => {});

  const rows: Array<{
    rowIndex: number;
    payloadJson: string;
    rawLine: string;
  }> = [];
  rowCount = await parsePipeFile(
    stagedPath,
    spec,
    (rowIndex, payload, rawLine) => {
      rows.push({ rowIndex, payloadJson: JSON.stringify(payload), rawLine });
    },
  );
  const writeTxn = db.transaction(() => {
    for (const r of rows) {
      insertEvent.run(
        hash,
        eventType,
        sourceRoot,
        r.rowIndex,
        r.payloadJson,
        r.rawLine,
        t,
      );
    }
    db.prepare(
      `UPDATE files SET row_count = ?, parse_status = 'PARSED' WHERE hash = ? `,
    ).run(rowCount, hash);
  });
  try {
    writeTxn();
  } catch (err: any) {
    db.prepare(
      `UPDATE files SET parse_status = 'ERROR', error = ? WHERE hash = ?`,
    ).run(err?.stack ?? err, hash);
  } finally {
    fs.unlinkSync(stagedPath);
  }
}

async function loop() {
  const db = openDB();
  const limit = pLimit(2);

  console.log(`[${nowISO()}] starting poll loop...`);

  while (true) {
    const eventTypes = loadEventTypes();

    const tasks: Array<Promise<void>> = [];

    for (const root of CONFIG.roots) {
      let files: string[] = [];
      try {
        files = await listDataFilesShallow(root.path);
      } catch (e) {
        console.error(
          `[${nowISO()}] scan failed for ${root.name} (${root.path}): `,
          e,
        );
        continue;
      }
      for (const f of files) {
        tasks.push(limit(() => ingestOne(db, root.name, f, eventTypes)));
      }
    }
    await Promise.allSettled(tasks);
    await new Promise((r) => setTimeout(r, CONFIG.pollIntervalMs));
  }
}

loop().catch((e) => {
  console.error(e);
  process.exit(1);
});
