/** Prix en dollars relevés le 28 décembre 2026 : https://aistudio.google.com/docs/pricing */
export const prices = { image: 0.0336, clipSecond: 0.07, voiceSecond: 0.00045 };

const URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

interface Output { steps?: { type: string; content?: { type: string; data?: string }[] }[] }

async function generate(key: string, kind: 'audio' | 'image' | 'video', body: unknown) {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10 * 60_000),
  });
  // Pas de nouvel essai automatique : chaque appel peut être facturé.
  if (!res.ok) throw new Error(`Gemini (${kind}) : ${res.status} ${(await res.text()).slice(0, 500)}`);
  const output = (await res.json()) as Output;
  const data = output.steps?.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? [])
    .find((c) => c.type === kind && c.data)?.data;
  if (!data) throw new Error(`Gemini (${kind}) : réponse vide, demande peut-être refusée par le filtre.`);
  return Buffer.from(data, 'base64');
}

export const speak = (key: string, text: string, style: string) => generate(key, 'audio', {
  model: 'gemini-3.8-flash-tts',
  input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }],
  response_format: { type: 'audio' },
  generation_config: { speech_config: [{ voice: 'Sulafat' }] },
});

export const draw = (key: string, prompt: string) => generate(key, 'image', {
  model: 'gemini-nano-banana-2.1',
  input: [{ type: 'text', text: prompt }],
  response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: '9:16', image_size: '1K' },
});

export const animate = (key: string, image: Buffer, motion: string, seconds: number) => generate(key, 'video', {
  model: 'gemini-omni-1.2-flash',
  input: [
    { type: 'image', data: image.toString('base64'), mime_type: 'image/png' },
    { type: 'text', text: motion },
  ],
  response_format: { type: 'video', aspect_ratio: '9:16', duration: `${seconds}s`, resolution: '720p' },
});
