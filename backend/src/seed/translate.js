// Translates all scheme text to Hindi once and saves it in data/hi.json.
// Run: node src/seed/translate.js   (needs GEMINI_API_KEY in .env; safe to run again)
import fs from 'fs';
import { env } from '../config/env.js';

const data = new URL('../../data/', import.meta.url);
const out = new URL('hi.json', data);
const schemes = JSON.parse(fs.readFileSync(new URL('schemes.json', data)));
const done = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {};

const all = schemes.flatMap((s) => [
  s.name, s.shortDescription, s.description, s.benefits, s.eligibilityText, s.targetBeneficiary,
  s.incomeLimitText, s.applicationMode, s.department, s.ministry, s.verificationNotes,
  ...(s.applicationSteps || []), ...(s.documents || []).flatMap((d) => [d.name, d.note]),
]);
const todo = [...new Set(all.filter(Boolean))].filter((x) => !done[x]);
if (!env.geminiKey) throw new Error('Add GEMINI_API_KEY to backend/.env first');

for (let i = 0; i < todo.length; i += 40) {
  const batch = todo.slice(i, i + 40);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Translate each string into simple Hindi (Devanagari). Keep numbers, amounts and URLs unchanged. Return only a JSON array of the same length and order.\n${JSON.stringify(batch)}` }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`Gemini error ${res.status}. Wait a minute and run again.`);
  const hi = JSON.parse((await res.json()).candidates[0].content.parts.map((p) => p.text).join(''));
  if (hi.length !== batch.length) throw new Error('Incomplete reply. Run again.');
  batch.forEach((x, n) => { done[x] = hi[n]; });
  fs.writeFileSync(out, JSON.stringify(done, null, 1));
  console.log(`${Math.min(i + 40, todo.length)} / ${todo.length}`);
  await new Promise((r) => setTimeout(r, 7000)); // stay within free-tier limits
}
console.log('Done');
