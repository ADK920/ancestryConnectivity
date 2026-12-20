#!/usr/bin/env node
/* NYC Municipal Archives digital collections (nycrecords.access.preservica.com):
   search by title, read an item's metadata, and download its image.

   The catalog is public; no sign-in is needed. It is a Preservica
   "Universal Access" site, so the tool reads its HTML pages:
     search:   /?s=<query>&pg=<n>
     item:     /uncategorized/IO_<uuid>/
     download: /download/file/IO_<uuid>      (full-size file, e.g. 2800 x 4200 JPEG)

   Node 18+:
     node nyc-archives/nyma.mjs search '"705 East 5 Street"'
     node nyc-archives/nyma.mjs taxphoto 375 66          # 1940s tax photo, Manhattan block 375 lot 66
     node nyc-archives/nyma.mjs block 375                # every photo listed for the block
     node nyc-archives/nyma.mjs item IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873
     node nyc-archives/nyma.mjs download IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873 out.jpg

   Catalog titles say "East 5 Street", not "East 5th Street". Tax photo
   identifiers look like nynyma_rec0040_1_<block 5 digits>_<lot 4 digits>
   (rec0040 = 1940s, Manhattan = borough 1).
*/
import { writeFile } from 'node:fs/promises';

const BASE = 'https://nycrecords.access.preservica.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'ancestry-research-script' } });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url}`);
  return r.text();
}

const decode = (s) => s
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&#8217;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ').trim();

export const ioId = (s) => (String(s).match(/IO_[0-9a-f-]{36}/i) || [null])[0];
export const itemUrl = (id) => `${BASE}/uncategorized/${ioId(id)}/`;
export const downloadUrl = (id) => `${BASE}/download/file/${ioId(id)}`;

// One page of search results: [{ id, title, url, text }]
function parseResults(html) {
  const out = new Map();
  const re = /<a[^>]+href="([^"]*\/(IO_[0-9a-f-]{36})\/?)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const id = m[2]; const title = decode(m[3]);
    const prev = out.get(id);
    if (!prev || (!prev.title && title)) out.set(id, { id, title, url: itemUrl(id) });
  }
  return [...out.values()];
}

/* Title search. query is passed as typed: wrap a phrase in double quotes.
   opts: { maxPages=30, delayMs=800 } */
export async function search(query, { maxPages = 30, delayMs = 800 } = {}) {
  const all = new Map();
  for (let pg = 1; pg <= maxPages; pg++) {
    const html = await getText(`${BASE}/?s=${encodeURIComponent(query)}${pg > 1 ? `&pg=${pg}` : ''}`);
    const got = parseResults(html).filter((r) => !all.has(r.id));
    got.forEach((r) => all.set(r.id, r));
    if (!got.length) break;
    await sleep(delayMs);
  }
  return [...all.values()];
}

// Item metadata as { label: value | [values] }, read from the item page.
export async function item(id) {
  const html = await getText(itemUrl(id));
  const meta = {};
  const add = (k, v) => {
    k = decode(k).replace(/:$/, ''); v = decode(v);
    if (!k || !v || k.length > 40) return;
    if (meta[k] == null) meta[k] = v;
    else if (Array.isArray(meta[k])) { if (!meta[k].includes(v)) meta[k].push(v); }
    else if (meta[k] !== v) meta[k] = [meta[k], v];
  };
  // Metadata is shown as label/value pairs: try <dt>/<dd>, table rows, then label/value divs.
  for (const m of html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi)) add(m[1], m[2]);
  for (const m of html.matchAll(/<tr[^>]*>\s*<t[hd][^>]*>([\s\S]*?)<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/gi)) add(m[1], m[2]);
  if (!Object.keys(meta).length)
    for (const m of html.matchAll(/class="[^"]*(?:label|name)[^"]*"[^>]*>([\s\S]*?)<\/[a-z]+>\s*<[a-z]+[^>]*class="[^"]*value[^"]*"[^>]*>([\s\S]*?)<\/[a-z]+>/gi)) add(m[1], m[2]);
  const title = decode((html.match(/<title>([\s\S]*?)<\/title>/i) || [, ''])[1]);
  return { id: ioId(id), title, url: itemUrl(id), download: downloadUrl(id), meta };
}

export async function download(id, file) {
  const r = await fetch(downloadUrl(id));
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} downloading ${downloadUrl(id)}`);
  const buf = Buffer.from(await r.arrayBuffer());
  await writeFile(file, buf);
  return { file, bytes: buf.length, type: r.headers.get('content-type') };
}

// 1940s tax photo(s) for a Manhattan block (and lot). Titles carry the street address;
// the description carries "Block N Lot M", which the title search also matches.
export async function taxPhotos(block, lot = null) {
  const q = lot == null ? `"Block ${block} Lot"` : `"Block ${block} Lot ${lot}"`;
  return search(q);
}

// ---------- command line ----------
const isCLI = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isCLI) {
  const [cmd, a, b] = process.argv.slice(2);
  const json = process.argv.includes('--json');
  const list = (rows) => json ? console.log(JSON.stringify(rows, null, 2))
    : (console.log(`${rows.length} result(s)`), rows.forEach((r) => console.log(`${r.id}\t${r.title}\t${r.url}`)));
  try {
    if (cmd === 'search' && a) list(await search(a));
    else if (cmd === 'block' && a) list(await taxPhotos(a));
    else if (cmd === 'taxphoto' && a && b) list(await taxPhotos(a, b));
    else if (cmd === 'item' && a) console.log(JSON.stringify(await item(a), null, 2));
    else if (cmd === 'download' && a) console.log(await download(a, b || `${ioId(a)}.jpg`));
    else console.log(`Usage:
  node nyma.mjs search '"705 East 5 Street"'
  node nyma.mjs block 375
  node nyma.mjs taxphoto 375 66
  node nyma.mjs item IO_<uuid>
  node nyma.mjs download IO_<uuid> [file.jpg]
  add --json for JSON output`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
