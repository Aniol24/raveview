import "server-only"
import { Pool, type QueryResultRow } from "pg"

const g = globalThis as unknown as { __pgPool?: Pool }

export const pool =
  g.__pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  })

if (process.env.NODE_ENV !== "production") g.__pgPool = pool

export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  const res = await pool.query<T>(text, params)
  return res.rows
}

export async function queryOne<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  const rows = await query<T>(text, params)
  return rows[0] ?? null
}
