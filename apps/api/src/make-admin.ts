import { openDb } from './db.ts';

const args = process.argv.slice(2);
const remove = args.includes('--retirer');
const email = args.find((a) => !a.startsWith('--'))?.trim().toLowerCase();

if (!email) {
  console.error('Utilisation : npm run admin -- adresse@exemple.com [--retirer]');
  process.exit(1);
}
const db = await openDb({ url: process.env.DATABASE_URL || undefined });
const { rows } = await db.query('update users set is_admin = $2 where email = $1 returning id', [email, !remove]);
await db.close();
if (!rows[0]) {
  console.error(`Aucun compte avec l'adresse ${email}. Créez d'abord le compte sur le site.`);
  process.exit(1);
}
console.log(remove ? `${email} n'est plus administrateur.` : `${email} est maintenant administrateur.`);
