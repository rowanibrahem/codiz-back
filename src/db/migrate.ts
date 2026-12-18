import { migrate } from 'drizzle-orm/neon-http/migrator';
import { db } from './index';

async function main() {
  console.log('Running Drizzle migrations over Neon HTTP...');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations applied successfully.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
