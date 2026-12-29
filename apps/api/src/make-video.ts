import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bookNames } from '@gdc/shared';
import { openDb } from './db.ts';
import { animate, draw, prices, speak } from './video/gemini.ts';
import { storyboard as board } from './video/hebreux-11-1.ts';
import { montage, type PlanScene } from './video/montage.ts';

/** Au-delà, la commande s'arrête sans rien acheter. */
const MAX_DOLLARS = 2;

const paid = process.argv.includes('--payer');
// Nom propre au projet : une clé Gemini d'un autre projet, présente sur la machine, n'est jamais utilisée.
const key = process.env.GDC_GEMINI_API_KEY ?? '';
if (paid && !key) {
  console.error('Ajoutez GDC_GEMINI_API_KEY dans apps/api/.env, ou lancez la commande sans --payer pour un essai gratuit.');
  process.exit(1);
}

// Seul le texte biblique est utile ici : base temporaire en mémoire, remplie depuis data/lsg1910.txt.
const db = await openDb({ memory: true });
const { rows } = await db.query<{ text: string }>(
  'select text from bible_verses where book = $1 and chapter = $2 and verse = $3', [board.book, board.chapter, board.verse],
);
await db.close();
if (!rows[0]) throw new Error('Verset introuvable dans la base.');
const verse = { chapter: board.chapter, name: `${bookNames[board.book]} ${board.chapter}:${board.verse}`, text: rows[0].text };

const dir = fileURLToPath(new URL(`../.data/videos/${board.slug}/${paid ? 'final' : 'essai'}`, import.meta.url));
mkdirSync(dir, { recursive: true });

/** Garde chaque fichier produit : relancer la commande ne repaie que ce qui a changé. */
const fileFor = (kind: string, source: string, ext: string) =>
  join(dir, `${kind}-${createHash('sha256').update(source).digest('hex').slice(0, 12)}.${ext}`);
async function once(file: string, make: () => Promise<Buffer> | Buffer) {
  if (!existsSync(file)) {
    writeFileSync(file, await make());
    console.log('  créé :', file.slice(dir.length + 1));
  }
  return file;
}

function wavSeconds(wav: Buffer) {
  const rate = wav.readUInt32LE(wav.indexOf('fmt ') + 16);
  return (wav.length - wav.indexOf('data') - 8) / rate;
}

/** Voix installée avec Windows, pour les essais gratuits. */
function windowsVoice(text: string, file: string) {
  execFileSync('powershell', ['-NoProfile', '-Command', `
    Add-Type -AssemblyName System.Speech
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SelectVoiceByHints('NotSet', 'NotSet', 0, [Globalization.CultureInfo]'fr-FR')
    $s.SetOutputToWaveFile($env:GDC_FILE); $s.Speak($env:GDC_TEXT); $s.Dispose()`],
  { env: { ...process.env, GDC_TEXT: text, GDC_FILE: file } });
  return readFileSync(file);
}

const scenes = board.scenes.map((s) => {
  const text = s.text ?? verse.text;
  const prompt = `${s.image} ${board.imageStyle}`;
  return {
    ...s, text, prompt,
    voiceFile: fileFor('voix', text + board.voiceStyle, 'wav'),
    imageFile: fileFor('image', prompt, 'png'),
    clipFile: fileFor('plan', prompt + s.motion, 'mp4'),
  };
});

// Environ 14 caractères par seconde ; un peu large, pour ne pas sous-estimer.
const seconds = (text: string) => Math.min(15, Math.ceil(text.length / 12) + 2);
const toBuy = (file: string) => !paid || !existsSync(file);
const cost = scenes.reduce((sum, s) => sum
  + (toBuy(s.voiceFile) ? seconds(s.text) * prices.voiceSecond : 0)
  + (toBuy(s.imageFile) ? prices.image : 0)
  + (s.motion && toBuy(s.clipFile) ? seconds(s.text) * prices.clipSecond : 0), 0);
console.log(paid ? `Coût estimé : ${cost.toFixed(2)} $` : `Essai gratuit. Coût estimé avec --payer : ${cost.toFixed(2)} $`);
if (paid && cost > MAX_DOLLARS) throw new Error(`Le coût dépasse la limite de ${MAX_DOLLARS} $.`);

// Toutes les voix d'abord : elles coûtent peu et donnent la durée des plans animés.
for (const s of scenes) {
  // La maquette gratuite reprend la vraie voix si elle a déjà été créée.
  const real = s.voiceFile.replace(/([\\/])essai([\\/])(?=[^\\/]+$)/, '$1final$2');
  if (!paid && existsSync(real)) s.voiceFile = real;
  await once(s.voiceFile, () => (paid ? speak(key, s.text, board.voiceStyle) : windowsVoice(s.text, s.voiceFile)));
}

const plan: PlanScene[] = [];
for (const [i, s] of scenes.entries()) {
  console.log(`Scène ${i + 1}/${scenes.length}`);
  if (paid) {
    await once(s.imageFile, () => draw(key, s.prompt));
    if (s.motion) {
      const length = Math.min(15, Math.max(3, Math.ceil(wavSeconds(readFileSync(s.voiceFile)) + 1.2)));
      await once(s.clipFile, () => animate(key, readFileSync(s.imageFile), s.motion!, length));
    }
  }
  plan.push({
    text: s.text, image: s.image, clip: !!s.motion, brand: s.brand, voice: s.voiceFile,
    ...(paid ? { imageFile: s.imageFile, clipFile: s.motion ? s.clipFile : undefined } : {}),
    ...(s.text === verse.text ? { verse } : {}),
  });
}

const output = join(dir, `${board.slug}.mp4`);
console.log('Montage...');
console.log(await montage(plan, output));
console.log(`Vidéo prête : ${output}`);
