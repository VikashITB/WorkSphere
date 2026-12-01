import pg from "pg";
import { DATABASE_URL } from "./config.js";

const { Pool } = pg;
export const pool = new Pool({ connectionString: DATABASE_URL });

export async function closeDatabase(): Promise<void> {
  await pool.end();
}
