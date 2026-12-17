import pg from "pg";

import { cfg } from "../config.mjs";

export const pool = cfg.databaseUrl
  ? new pg.Pool({ connectionString: cfg.databaseUrl, ssl: { rejectUnauthorized: false }, max: 5 })
  : null;

export async function pingPool() {
  if (!pool) return false;
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
