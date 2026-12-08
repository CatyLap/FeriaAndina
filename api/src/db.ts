import 'dotenv/config';
import pg from 'pg';

// Conexión a PostgreSQL. La URL sale del archivo .env (nunca escrita acá).
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
