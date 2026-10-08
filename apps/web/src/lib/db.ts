import { Pool } from 'pg';

let pool: Pool | null = null;

export function getDbPool(): Pool {
  if (!pool) {
    // No ambiente Docker, o host é 'postgres'. Fora do docker, porta 5435 do host.
    const isDocker = process.env.NODE_ENV === 'production' || process.env.DATABASE_URL?.includes('@postgres:');
    const defaultUrl = isDocker 
      ? 'postgresql://postgres:postgrespassword@postgres:5432/fluxofast_db' 
      : 'postgresql://postgres:postgrespassword@localhost:5435/fluxofast_db';

    const connectionString = process.env.DATABASE_URL || defaultUrl;

    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client', err);
    });
  }

  return pool;
}
