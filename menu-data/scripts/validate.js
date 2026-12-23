#!/usr/bin/env node
/**
 * validate.js — checks menu-data CSVs before they are imported.
 * Plain Node (ESM), no dependencies.
 *
 * Checks: required sq fields, slug format, unique slugs, valid category
 * references, price format, allergen keys.
 * Warns: dishes with no image, empty EN/IT/ES.
 *
 * Run:  node menu-data/scripts/validate.js   (exit 0 = PASS, 1 = FAIL)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ALLOWED_ALLERGENS = new Set([
  'gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soybeans', 'milk',
  'nuts', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs',
]);
const SIZE_KEYS = new Set(['small', 'medium', 'family']);
const LANGS = ['en', 'it', 'es'];

/** Read a text file and strip a UTF-8 BOM if present. */
function readText(file) {
  let text = fs.readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text;
}

/**
 * Parse delimited text (RFC4180-ish): quoted fields, "" escapes, CRLF/LF.
 * Delimiter auto-detected from the header line (comma or semicolon).
 */
function parseDelimited(text, delimiter) {
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  let d = delimiter;
  if (!d) {
    let commas = 0, semis = 0, q = false;
    for (const c of firstLine) {
      if (c === '"') q = !q;
      else if (!q && c === ',') commas++;
      else if (!q && c === ';') semis++;
    }
    d = semis > commas ? ';' : ',';
  }
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === d) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  while (rows.length && rows[rows.length - 1].every((v) => v === '')) rows.pop();
  return rows;
}

function toObjects(rows, file) {
  if (rows.length === 0) throw new Error(`${file}: empty file`);
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r, i) => {
    const obj = {};
    header.forEach((h, j) => { obj[h] = (r[j] || '').trim(); });
    obj.__row = i + 2;
    return obj;
  });
}

function loadCsv(name) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) throw new Error(`${name}: file not found`);
  return toObjects(parseDelimited(readText(file)), name);
}

function loadInfo() {
  const file = path.join(ROOT, 'info.json');
  if (!fs.existsSync(file)) throw new Error('info.json: file not found');
  return JSON.parse(readText(file));
}

function loadAll() {
  return {
    categories: loadCsv('categories.csv'),
    dishes: loadCsv('dishes.csv'),
    sizes: loadCsv('sizes.csv'),
    extras: loadCsv('extras.csv'),
    info: loadInfo(),
  };
}

function validate({ quiet = false } = {}) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

  let data;
  try {
    data = loadAll();
  } catch (e) {
    console.error(`\n✗ FAIL\n  ${e.message}\n`);
    return { ok: false, errors: [e.message], warnings: [] };
  }
  const { categories, dishes, sizes, extras, info } = data;

  // ---- categories.csv ----
  const catSlugs = new Set();
  categories.forEach((c) => {
    const where = `categories.csv row ${c.__row} (${c.slug || '?'})`;
    if (!c.slug) err(where, 'missing slug');
    else if (!SLUG_RE.test(c.slug)) err(where, `invalid slug "${c.slug}"`);
    else if (catSlugs.has(c.slug)) err(where, `duplicate slug "${c.slug}"`);
    else catSlugs.add(c.slug);
    if (!c.name_sq) err(where, 'missing name_sq (Albanian is required)');
    if (!/^\d+$/.test(c.sort_order)) err(where, 'sort_order must be a whole number');
  });

  // ---- sizes.csv ----
  const sizeKeys = new Set();
  sizes.forEach((s) => {
    const where = `sizes.csv row ${s.__row} (${s.key || '?'})`;
    if (!SIZE_KEYS.has(s.key)) err(where, `unknown size key "${s.key}" (allowed: small, medium, family)`);
    if (sizeKeys.has(s.key)) err(where, `duplicate size key "${s.key}"`);
    sizeKeys.add(s.key);
    if (!s.label_sq) err(where, 'missing label_sq');
  });

  // ---- dishes.csv ----
  const slugs = new Set();
  let withImage = 0, withAnyTranslation = 0, unverified = 0;
  dishes.forEach((d) => {
    const where = `dishes.csv row ${d.__row} (${d.slug || '?'})`;

    if (!d.slug) err(where, 'missing slug');
    else if (!SLUG_RE.test(d.slug)) err(where, `invalid slug "${d.slug}"`);
    else if (slugs.has(d.slug)) err(where, `duplicate slug "${d.slug}"`);
    else slugs.add(d.slug);

    if (!d.category_slug) err(where, 'missing category_slug');
    else if (!catSlugs.has(d.category_slug)) err(where, `unknown category "${d.category_slug}"`);

    if (!d.name_sq) err(where, 'missing name_sq (Albanian is required)');
    if (!/^\d+$/.test(d.sort_order)) err(where, 'sort_order must be a whole number');
    if (!['true', 'false'].includes(d.is_new)) err(where, 'is_new must be true or false');
    if (!['true', 'false'].includes(d.is_available)) err(where, 'is_available must be true or false');
    if (!['true', 'false'].includes(d.allergens_verified)) err(where, 'allergens_verified must be true or false');

    if (d.allergens) {
      d.allergens.split('|').map((x) => x.trim()).filter(Boolean).forEach((a) => {
        if (!ALLOWED_ALLERGENS.has(a)) err(where, `unknown allergen "${a}"`);
      });
    }

    // prices: EITHER price_default alone, OR all three sizes
    const has = (v) => v !== '';
    const p = { s: d.price_small, m: d.price_medium, f: d.price_family, d: d.price_default };
    const anySize = has(p.s) || has(p.m) || has(p.f);
    const anyPrice = anySize || has(p.d);
    if (anySize && has(p.d)) err(where, 'price mode conflict: use EITHER price_default OR small/medium/family');
    if (anySize && !(has(p.s) && has(p.m) && has(p.f))) err(where, 'all three of price_small/medium/family are required together');
    [p.s, p.m, p.f, p.d].filter(has).forEach((v) => {
      if (!/^\d+$/.test(v)) err(where, `invalid price "${v}" (whole Lek numbers only)`);
    });
    if (!anyPrice && d.is_available === 'true') err(where, 'is_available=true but no price');
    if (anyPrice && d.is_available !== 'true') warn(where, 'has a price but is_available=false');

    // warnings
    if (d.image_file) withImage++; else warn(where, 'no image (images/<slug>.jpg)');
    if (LANGS.some((l) => d[`name_${l}`] || d[`description_${l}`])) withAnyTranslation++;
    else warn(where, 'EN/IT/ES empty');
    if (d.allergens_verified === 'false') unverified++;
  });

  // ---- extras.csv ----
  extras.forEach((x) => {
    const where = `extras.csv row ${x.__row} (${x.category_slug || '?'})`;
    if (!catSlugs.has(x.category_slug)) err(where, `unknown category "${x.category_slug}"`);
    if (x.category_slug === 'pizza') {
      if (!SIZE_KEYS.has(x.size_key)) err(where, `pizza extras need size_key small|medium|family, got "${x.size_key}"`);
    } else if (x.size_key !== 'default') {
      err(where, `non-pizza extras must use size_key "default", got "${x.size_key}"`);
    }
    if (!/^\d+$/.test(x.price)) err(where, `invalid price "${x.price}"`);
  });

  // ---- info.json ----
  if (!info.address) err('info.json', 'missing address');
  if (!info.hours) err('info.json', 'missing hours');
  if (!info.phones || (!info.phones.whatsapp && !info.phones.telephone)) err('info.json', 'missing phones');
  if (!info.delivery || typeof info.delivery.fee !== 'number') err('info.json', 'missing delivery.fee');

  // ---- report ----
  const ok = errors.length === 0;
  if (!quiet) {
    console.log('');
    console.log(`menu-data validation: ${ok ? '✓ PASS' : '✗ FAIL'}`);
    console.log(`  categories: ${categories.length}`);
    console.log(`  dishes:     ${dishes.length}`);
    console.log(`  images:     ${withImage}/${dishes.length} dishes have image_file`);
    console.log(`  i18n:       ${withAnyTranslation}/${dishes.length} dishes have EN/IT/ES text (expected 0)`);
    console.log(`  allergens:  ${unverified}/${dishes.length} dishes unverified`);
    console.log(`  errors:     ${errors.length}`);
    console.log(`  warnings:   ${warnings.length}`);
    if (errors.length) {
      console.log('\nErrors:');
      errors.forEach((e) => console.log(`  ✗ ${e}`));
    }
    if (warnings.length) {
      console.log('\nWarnings (first 15):');
      warnings.slice(0, 15).forEach((w) => console.log(`  ⚠ ${w}`));
      if (warnings.length > 15) console.log(`  … and ${warnings.length - 15} more`);
    }
    console.log('');
  }
  return { ok, errors, warnings, data };
}

export { validate, loadAll, parseDelimited, readText, SLUG_RE, ALLOWED_ALLERGENS };

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { ok } = validate();
  process.exit(ok ? 0 : 1);
}
