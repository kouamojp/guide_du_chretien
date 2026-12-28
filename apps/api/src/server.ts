import { createApp } from './app.ts';
import { openDb } from './db.ts';

const port = Number(process.env.PORT || 4000);
const url = process.env.DATABASE_URL || undefined;
const production = process.env.NODE_ENV === 'production';

if (production && !url) throw new Error('DATABASE_URL est obligatoire en production.');

console.log(`Préparation de la base (${url ? 'PostgreSQL' : 'PGlite locale'})...`);
const db = await openDb({ url });
const server = createApp(db, { production }).listen(port, (error?: Error) => {
  if (error) throw error;
  console.log(`API prête : http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close();
    server.closeAllConnections();
    void db.close().finally(() => process.exit(0));
  });
}
