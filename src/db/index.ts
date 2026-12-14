import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Database = PostgresJsDatabase<typeof schema>;

// Re-use the connection across hot reloads in dev and across warm serverless invocations.
const g = globalThis as unknown as { __tbDb?: Database };

function connect(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = postgres(url, {
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    prepare: false, // works with pooled connections (pgbouncer / Neon pooler)
    onnotice: () => {},
  });
  return drizzle(sql, { schema });
}

/** Connects on first use, so importing this file never fails at build time. */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    g.__tbDb ??= connect();
    const value = Reflect.get(g.__tbDb, prop);
    return typeof value === "function" ? value.bind(g.__tbDb) : value;
  },
});

export { schema };
