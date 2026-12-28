// Translations: i18n/<lang>.json holds the interface, missions, units, radio and help carry
// their own lists in the order of LANGS.
import { settings } from './settings.js';
const dict = {};
export const LANGS = ['en', 'sv', 'uk'], LANG_NAMES = { en: 'English', sv: 'Svenska', uk: 'Українська' }, LOCALES = { en: 'en-GB', sv: 'sv-SE', uk: 'uk-UA' };
export const langIx = () => Math.max(0, LANGS.indexOf(settings.lang));
export async function loadLang(l = settings.lang) { if (!dict[l]) dict[l] = await fetch(`i18n/${l}.json`).then((r) => r.json()); document.documentElement.lang = l; if (l === 'uk') await letters(); return dict[l]; }
// canvases do not wait for typefaces: fetch the Cyrillic ones before anything is drawn
const letters = () => Promise.race([Promise.all(['400 20px Saira', '600 20px Saira', '700 20px "Saira Condensed"'].map((f) => document.fonts.load(f, 'Їжак'))).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
export const t = (k, v) => { let s = dict[settings.lang]?.[k] ?? dict.en?.[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, b); return s; };
export const pick = (pair) => (Array.isArray(pair) ? pair[langIx()] ?? pair[0] : pair);
// units of measurement: the same in English and Swedish, Cyrillic in Ukrainian
const UNIT = { m: 'м', 'm/s': 'м/с', km: 'км', 'km/h': 'км/год', kg: 'кг', mm: 'мм', kt: 'вуз.', nm: 'м. милі', ft: 'фут' };
export const unit = (u) => (settings.lang === 'uk' && UNIT[u]) || u;
export const num = (n) => Math.round(n).toLocaleString(settings.lang === 'en' ? 'en-US' : LOCALES[settings.lang]);
