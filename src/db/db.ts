import Database from "better-sqlite3";
import { mkdirSync } from "fs";
import { dirname } from "path";
import { CONFIG } from "../config/appConfig";
import { schemaSQL } from "./schema";

export type DB = Database.Database;

export function openDB() {
  mkdirSync(dirname(CONFIG.dbPath), { recursive: true });
  const db = new Database(CONFIG.dbPath);
  db.exec(schemaSQL);
  return db;
}
