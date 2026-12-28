import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface PlanScene {
  text: string; image: string; clip: boolean; brand?: boolean;
  /** Chemins des fichiers sur le disque. */
  voice: string; imageFile?: string; clipFile?: string;
  verse?: { chapter: number; name: string; text: string };
}

const mobile = createRequire(new URL('../../../mobile/package.json', import.meta.url));
const font = (pkg: string, file: string) => join(dirname(mobile.resolve(`@expo-google-fonts/${pkg}/package.json`)), file);
const fonts: Record<string, string> = {
  '/font/title': font('cinzel', '600SemiBold/Cinzel_600SemiBold.ttf'),
  '/font/body': font('cormorant-garamond', '500Medium/CormorantGaramond_500Medium.ttf'),
  '/font/ui': font('inter', '600SemiBold/Inter_600SemiBold.ttf'),
};

// Version pour navigateur, que le paquet n'expose pas à Node.
const library = createRequire(import.meta.url).resolve.paths('mediabunny')!
  .map((dir) => join(dir, 'mediabunny/dist/bundles/mediabunny.min.mjs')).find((file) => existsSync(file))!;

function findChrome() {
  const found = [
    process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find((p) => p && existsSync(p));
  if (!found) throw new Error('Chrome est introuvable. Indiquez son chemin dans CHROME_PATH.');
  return found;
}

/** Monte la vidéo dans Chrome, image par image. */
export async function montage(scenes: PlanScene[], output: string) {
  const files = new Map<string, string>([...Object.entries(fonts), ['/mediabunny.mjs', library]]);
  const publish = (path?: string) => {
    if (!path) return undefined;
    files.set(`/media/${basename(path)}`, path);
    return `/media/${basename(path)}`;
  };
  const plan = {
    scenes: scenes.map((s) => ({ ...s, voice: publish(s.voice), imageFile: publish(s.imageFile), clipFile: publish(s.clipFile) })),
  };
  let saved = false;
  const server = createServer(async (req, res) => {
    const url = req.url ?? '';
    if (url === '/result' && req.method === 'POST') {
      const parts: Buffer[] = [];
      for await (const part of req) parts.push(part as Buffer);
      writeFileSync(output, Buffer.concat(parts));
      saved = true;
      res.end();
    } else if (url === '/') {
      res.setHeader('Content-Type', 'text/html').end(await readFile(fileURLToPath(new URL('./montage.html', import.meta.url))));
    } else if (url === '/plan.json') {
      res.end(JSON.stringify(plan));
    } else if (files.has(url)) {
      if (url.endsWith('.mjs')) res.setHeader('Content-Type', 'text/javascript');
      if (url.endsWith('.mp4')) res.setHeader('Content-Type', 'video/mp4');
      res.end(await readFile(files.get(url)!));
    } else {
      res.writeHead(404).end();
    }
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const page = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const profile = mkdtempSync(join(tmpdir(), 'gdc-video-'));
  const chrome = spawn(findChrome(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--window-size=720,1280', page,
  ]);
  try {
    const debug = await new Promise<string>((ok, no) => {
      let log = '';
      chrome.once('error', no);
      chrome.stderr.on('data', (d) => {
        log += String(d);
        const m = /ws:\/\/([^/]+)\//.exec(log);
        if (m) ok(m[1]!);
      });
      setTimeout(() => no(new Error('Chrome ne démarre pas.')), 20_000).unref();
    });
    let target: { url: string; webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; i < 50 && !target; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const list = (await (await fetch(`http://${debug}/json`)).json()) as { url: string; webSocketDebuggerUrl: string }[];
      target = list.find((t) => t.url === page);
    }
    if (!target) throw new Error('La page de montage ne s’ouvre pas.');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    const expression = `(async () => {
      for (let i = 0; i < 100 && !window.render; i++) await new Promise((r) => setTimeout(r, 100));
      return window.render();
    })()`;
    interface Reply {
      error?: { message: string };
      result?: { result?: { value: unknown }; exceptionDetails?: { exception?: { description?: string } } };
    }
    const evaluate = () => new Promise<Reply>((ok, no) => {
      ws.addEventListener('message', (m) => ok(JSON.parse(String(m.data)) as Reply), { once: true });
      ws.addEventListener('close', () => no(new Error('Chrome s’est fermé pendant le montage.')), { once: true });
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });
    let reply = await evaluate();
    // La page peut ne pas être encore prête à la première demande.
    for (let i = 0; i < 20 && reply.error && !saved; i++) {
      await new Promise((r) => setTimeout(r, 300));
      reply = await evaluate();
    }
    const problem = reply.error?.message ?? reply.result?.exceptionDetails?.exception?.description;
    if (problem || !saved) throw new Error(problem ?? 'Montage incomplet.');
    ws.send(JSON.stringify({ id: 2, method: 'Browser.close' }));
    await Promise.race([new Promise((r) => chrome.once('exit', r)), new Promise((r) => setTimeout(r, 5000))]);
    return reply.result?.result?.value;
  } finally {
    chrome.kill();
    server.close();
    server.closeAllConnections();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* dossier temporaire */ }
  }
}
