import fs from 'fs';
import { HINDI_NAMES } from './hindiNames.js';

// Created by src/seed/translate.js
const HI_FILE = new URL('../../data/hi.json', import.meta.url);
const HI = fs.existsSync(HI_FILE) ? JSON.parse(fs.readFileSync(HI_FILE)) : {};
const hindi = (x) => HI[x] || x;
export const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function paginate(query) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 12, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

// Overlay translated text (scheme.translations[lang]) onto the English fields.
export function applyLang(scheme, lang) {
  if (!scheme) return scheme;
  const s = scheme.toObject ? scheme.toObject() : { ...scheme };
  const t = lang && lang !== 'en' ? s.translations?.[lang] : null;
  if (t) {
    for (const k of ['name', 'shortDescription', 'description', 'benefits', 'eligibilityText']) {
      if (t[k]) s[k] = t[k];
    }
    if (t.applicationSteps?.length) s.applicationSteps = t.applicationSteps;
  }
  if (lang === 'hi' && !t?.name) s.name = HINDI_NAMES[s.slug] || s.name;
  if (lang === 'hi') {
    for (const k of ['name', 'shortDescription', 'description', 'benefits', 'eligibilityText', 'targetBeneficiary',
      'incomeLimitText', 'applicationMode', 'department', 'ministry', 'verificationNotes']) {
      if (s[k]) s[k] = hindi(s[k]);
    }
    if (s.applicationSteps) s.applicationSteps = [...s.applicationSteps].map(hindi);
    if (s.documents) s.documents = [...s.documents].map((d) => ({ name: hindi(d.name), required: d.required, note: d.note && hindi(d.note) }));
  }
  delete s.translations;
  return s;
}
