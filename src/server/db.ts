import "server-only";
import { Pool } from "pg";

const g = globalThis as unknown as { __englishPool?: Pool };

/** Conexión a la base de datos Neon (una sola por proceso). */
export const pool: Pool =
  g.__englishPool ??
  (g.__englishPool = new Pool({
    connectionString: process.env.DATABASE_URL?.replace("sslmode=require", "sslmode=verify-full"),
    max: 5,
  }));
