import fs from "node:fs/promises";
import path from "node:path";
import { pool } from "./db.js";

const migration = await fs.readFile(path.join(process.cwd(), "db/migrations/001_initial.sql"), "utf8");
await pool.query(migration);
await pool.end();
console.log("Applied 001_initial.sql");
