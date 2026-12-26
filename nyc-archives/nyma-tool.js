/* NYC Municipal Archives digital collections helper
   (nycrecords.access.preservica.com: 1940s and 1980s tax photos and more).

   Run inside a nycrecords.access.preservica.com tab (Claude in Chrome
   javascript_tool). No sign-in is needed, but the site sits behind a
   Cloudflare bot check, so scripts run from a server get a 403 challenge page.
   From a normal browser tab the same requests work.

   Usage after injecting this file:
     await NYMA.search('"705 East 5 Street"')        // title/description search; quote a phrase
     await NYMA.taxPhotos(375, 66, { borough: 'Manhattan' })
     await NYMA.taxPhotos(375, null, { borough: 'Manhattan' })   // the whole block
     await NYMA.item('IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873')    // metadata
     NYMA.save('IO_8ccca09a-...', '705-E-5th-1940.jpg')          // full-size file to the user's Downloads

   Site layout (found 20 Dec 2026):
     search    /?s=<query>&pg=<n>     24 results a page, "N total results"
     item      /uncategorized/IO_<uuid>/   metadata in p.metadata-entry >
               span.metadata-title + span.metadata-content
     download  /download/file/IO_<uuid>    (1940s photos are 2800 x 4200 JPEG)
   Tax photo identifiers: nynyma_rec0040_<borough>_<block 5 digits>_<lot 4 digits>
   (rec0040 = 1940s). Boroughs: 1 Manhattan, 2 Bronx, 3 Brooklyn, 4 Queens, 5 Staten Island.
   Titles say "East 5 Street", not "East 5th Street".
*/
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const BOROUGH = { manhattan: 1, bronx: 2, brooklyn: 3, queens: 4, 'staten island': 5, richmond: 5 };
  const ioId = (s) => (String(s).match(/IO_[0-9a-f-]{36}/i) || [null])[0];
  const itemUrl = (id) => `${location.origin}/uncategorized/${ioId(id)}/`;
  const downloadUrl = (id) => `${location.origin}/download/file/${ioId(id)}`;

  const getDoc = async (url) => {
    const r = await fetch(url, { credentials: 'include' });
    const t = await r.text();
    if (!r.ok) throw new Error(`${r.status} for ${url}. If it's a Cloudflare check, reload the tab, pass it, and retry.`);
    return new DOMParser().parseFromString(t, 'text/html');
  };

  // All results for a query: [{ id, title, description, url }]
  async function search(q, { maxPages = 40, delayMs = 700 } = {}) {
    const out = new Map(); let total = null;
    for (let pg = 1; pg <= maxPages; pg++) {
      const d = await getDoc(`/?s=${encodeURIComponent(q)}${pg > 1 ? `&pg=${pg}` : ''}`);
      if (total == null) total = +((d.body.innerText.match(/([\d,]+)\s+total results?/i) || [, '0'])[1].replace(/,/g, ''));
      let added = 0;
      for (const a of d.querySelectorAll('a[href*="IO_"]')) {
        const id = ioId(a.getAttribute('href')); if (!id) continue;
        const row = a.closest('.result-item, tr, li, article') || a.parentElement;
        const title = a.textContent.trim();
        const prev = out.get(id);
        if (!prev) { out.set(id, { id, title, description: '', url: itemUrl(id) }); added++; }
        else if (!prev.title && title) prev.title = title;
        const desc = (row?.innerText || '').replace(title, '').replace(/\s+/g, ' ').trim();
        if (desc && !out.get(id).description) out.get(id).description = desc.slice(0, 200);
      }
      if (!added || out.size >= total) break;
      await sleep(delayMs);
    }
    return { total, results: [...out.values()] };
  }

  // Metadata of one item as { Label: value or [values] }.
  async function item(id) {
    const d = await getDoc(itemUrl(id));
    const meta = {};
    for (const p of d.querySelectorAll('.metadata-entry')) {
      const k = p.querySelector('.metadata-title')?.textContent.trim();
      const v = p.querySelector('.metadata-content')?.textContent.replace(/\s+/g, ' ').trim();
      if (!k || !v) continue;
      if (meta[k] == null) meta[k] = v;
      else if (Array.isArray(meta[k])) { if (!meta[k].includes(v)) meta[k].push(v); }
      else if (meta[k] !== v) meta[k] = [meta[k], v];
    }
    return { id: ioId(id), url: itemUrl(id), download: downloadUrl(id), meta };
  }

  // 1940s tax photos for a block (and lot). Block numbers repeat across boroughs,
  // so pass { borough } to keep one; that reads each candidate's identifier.
  async function taxPhotos(block, lot = null, { borough = null, delayMs = 500 } = {}) {
    const q = lot == null ? `"Block ${block} Lot"` : `"Block ${block} Lot ${lot}"`;
    let { results } = await search(q);
    const re = lot == null ? new RegExp(`^Block ${block} Lot \\d+\\b`) : new RegExp(`^Block ${block} Lot ${lot}\\b`);
    results = results.filter((r) => !r.description || re.test(r.description));
    if (!borough) return results;
    const code = typeof borough === 'number' ? borough : BOROUGH[String(borough).toLowerCase()];
    const kept = [];
    for (const r of results) {
      const m = await item(r.id);
      const ident = [].concat(m.meta.Identifier || []).join(' ');
      const b = (ident.match(/rec\d{4}_(\d)_/) || [])[1];
      if (+b === code) kept.push({ ...r, identifier: ident, dates: [m.meta['Start Date'], m.meta['End Date']].filter(Boolean).join('-') });
      await sleep(delayMs);
    }
    return kept;
  }

  // Saves the full-size file to the user's Downloads folder.
  function save(id, filename) {
    const a = document.createElement('a');
    a.href = downloadUrl(id); a.download = filename || `${ioId(id)}.jpg`;
    document.body.appendChild(a); a.click(); a.remove();
    return `Downloading ${a.download}`;
  }

  window.NYMA = { search, item, taxPhotos, save, ioId, itemUrl, downloadUrl };
  return 'NYMA ready: NYMA.search, NYMA.item, NYMA.taxPhotos, NYMA.save';
})();
