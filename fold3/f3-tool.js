/* Fold3 search helper (military records, draft cards, census, and more).
   Run inside a fold3.com tab where the user is signed in (Claude in Chrome
   javascript_tool). It calls the JSON search service the site's own search page
   uses, with the tab's own session.

   Usage after injecting this file:
     const r = await F3.search('Karnis,Barnett');      // comma-separated keywords, all must match
     r.hits.map(F3.line)
     await F3.search('Karnis', { max: 500, publication: /draft/i })   // filter on publication title
     await F3.publications()                            // { id: { title, shortTitle, ... } }

   Endpoints (from the site's network traffic, 20 Dec 2026):
     POST /fold31-search/doc-search   JSON { keywords: 'a,b', maxCount, offset }
          returns { total, hits: [{ doc: { id: { ct, id }, t, md: [{ l, v }], pid, sl } }] }
     GET  /node/cache/publications    publication id -> titles (about 2 MB; cached here once)
   Record pages: /file/<id>, /image/<id>, /sub-image/<id>, /record/<id>, /memorial/<id>,
   chosen by the record's content type (doc.id.ct).
   The site's own search refuses offset + maxCount beyond its limit, so very common
   names need extra keywords.
*/
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const PATH = { IMAGE: 'image', SUB_IMAGE: 'sub-image', FILE: 'file', STORY_PAGE: 'memorial', INDEX_RECORD: 'record',
    PUBLICATION: 'publication', TITLE_COLLECTION: 'collection', DOCUMENT: 'document', REPORT: 'report', SUBJECT: 'subject' };
  let pubs = null;

  async function publications() {
    if (pubs) return pubs;
    const r = await fetch('/node/cache/publications', { credentials: 'include' });
    if (!r.ok) throw new Error(`Fold3 publications list returned ${r.status}`);
    pubs = await r.json();
    return pubs;
  }

  const url = (d) => {
    const ct = d.id?.ct || d.st; const p = PATH[ct];
    return p ? `https://www.fold3.com/${p}/${d.id.id}${d.sl ? '/' + d.sl : ''}` : '';
  };

  async function search(keywords, { max = 100, pageSize = 50, delayMs = 800, publication = null } = {}) {
    const kw = Array.isArray(keywords) ? keywords.join(',') : String(keywords);
    const p = await publications().catch(() => ({}));
    const hits = []; let total = 0;
    for (let offset = 0; offset < max; offset += pageSize) {
      const r = await fetch('/fold31-search/doc-search', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ keywords: kw, maxCount: Math.min(pageSize, max - offset), offset }),
      });
      const t = await r.text();
      if (r.status === 401 || r.status === 403) throw new Error('Fold3 refused the search: check the user is signed in in this tab.');
      if (!r.ok || !/^\s*\{/.test(t)) throw new Error(`Fold3 returned ${r.status} without data.`);
      const j = JSON.parse(t);
      total = j.total || 0;
      for (const h of j.hits || []) {
        const d = h.doc || {};
        const pub = p[d.pid] || {};
        hits.push({ id: d.id?.id, type: d.id?.ct || d.st, title: d.t, publicationId: d.pid,
          publication: pub.title || pub.shortTitle || '', fields: Object.fromEntries((d.md || []).map((m) => [m.l || m.n, m.v])),
          images: d.ic, url: url(d) });
      }
      if (!j.hits?.length || hits.length >= total) break;
      await sleep(delayMs);
    }
    const filtered = publication ? hits.filter((h) => publication.test(h.publication)) : hits;
    return { total, returned: filtered.length, hits: filtered };
  }

  const line = (h) => `${h.title} | ${h.publication || 'publication ' + h.publicationId} | ` +
    Object.entries(h.fields).map(([k, v]) => `${k}: ${v}`).join('; ') + ` | ${h.url}`;
  const cite = (h) => `Fold3, "${h.publication}", ${h.title}${Object.keys(h.fields).length ? ' (' + Object.entries(h.fields).map(([k, v]) => `${k} ${v}`).join(', ') + ')' : ''}, ${h.url}`;

  window.F3 = { search, publications, line, cite, url };
  return 'F3 ready: F3.search, F3.publications, F3.line, F3.cite';
})();
