import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;
const OPTIONS = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, OPTIONS, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`;
}

const decoy = hashPassword(randomBytes(16).toString('hex'));

/** Sans compte, calcule quand même une empreinte pour ne pas révéler son absence par le temps de réponse. */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? (await decoy)).split(':') as [string, string];
  const same = timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'));
  return same && stored !== undefined;
}

export const newToken = () => randomBytes(32).toString('base64url');
/** La base ne garde que l'empreinte des jetons de session. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Limite en mémoire, suffisante tant qu'une seule instance de l'API tourne. */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (key: string) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, h] of hits) if (h.reset <= now) hits.delete(k);
    const hit = hits.get(key);
    if (!hit || hit.reset <= now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return true;
    }
    return ++hit.count <= max;
  };
}
