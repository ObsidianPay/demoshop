import pg from "pg";

import { cfg } from "../config.mjs";

// TLS with the server's certificate checked, unless the URL says sslmode=disable (a local
// database). The URL's own sslmode is left out so it can't weaken this.
function options(url) {
  const u = new URL(url);
  const disabled = u.searchParams.get("sslmode") === "disable";
  u.searchParams.delete("sslmode");
  return { connectionString: u.toString(), ssl: disabled ? false : { rejectUnauthorized: true }, max: 5 };
}

export const pool = cfg.databaseUrl ? new pg.Pool(options(cfg.databaseUrl)) : null;

export async function pingPool() {
  if (!pool) return false;
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
