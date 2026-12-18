import { neon, neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { drizzle as drizzleServerless } from 'drizzle-orm/neon-serverless';
import { sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import { env } from './env';

if (typeof WebSocket !== 'undefined') {
  neonConfig.webSocketConstructor = WebSocket;
}

const client = neon(env.DATABASE_URL);

export const db = drizzle(client, { schema });

let poolInstance: Pool | null = null;

function getPool(): Pool {
  if (!poolInstance) {
    poolInstance = new Pool({ connectionString: env.DATABASE_URL });
  }
  return poolInstance;
}

/** Drizzle instance backed by Neon WebSocket Pool for interactive SQL transactions. */
export function getTxDb() {
  return drizzleServerless(getPool(), { schema });
}

export async function checkDatabaseConnection(): Promise<{ ok: boolean; latencyMs: number }> {
  const start = Date.now();
  await db.execute(sql`SELECT 1`);
  return {
    ok: true,
    latencyMs: Date.now() - start,
  };
}
