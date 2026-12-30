/* Ancestry WWII Navy service timeline: find one sailor's muster roll entries and
   put them in date order. Read-only.
   Run inside an ancestry.com tab where the user is signed in (Claude in Chrome
   javascript_tool). It calls the JSON services the site's own search page uses.
   These are not an official API, so they can stop working when the site changes.

   Usage after injecting this file:
     const who = { name: 'John Q Sample', serviceNumber: '123 45 67' };
     let t = await NAVY.timeline(who);   // works for about 25 s, then returns
     t = await NAVY.timeline(who);       // call again until t.done is true
     NAVY.text(t)                        // the timeline as plain text
   With no service number, start with NAVY.numbers('John Q Sample'): it lists the
   numbers found under that name, so you can tell namesakes apart.

   Endpoints (from the site's network traffic, 30 Dec 2026):
     GET /api/search-results/collection-results
         name=Given_Surname, name_x=1_1 (exact), keyword, keyword_x=1, count, pg, collections=1143
         -> { page: { hitCount }, results: { items: [{ recordId, imageIds, fields }] } }
     GET /api/search-results/record/1143/<recordId>/
         -> { imageId, displayFields: [{ name, label, value }] }

   Ancestry answers 429 when requests come too fast. The tool sends one request at
   a time, stops at the first 429, and won't send more for two minutes.
*/
(() => {
  const COLLECTION = '1143'; // U.S., World War II Navy Muster Rolls, 1938-1949
  const COOL_OFF_MS = 120000;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const words = (s) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const details = new Map();  // record id -> details, kept until the page is reloaded
  const searches = new Map(); // search -> results
  let lastCall = 0;
  let blockedUntil = 0;

  class Paused extends Error {}

  async function get(path, params, delayMs) {
    if (Date.now() < blockedUntil) throw new Paused(`Ancestry asked us to slow down. Wait ${Math.ceil((blockedUntil - Date.now()) / 1000)} s, then call again.`);
    await sleep(Math.max(0, lastCall + delayMs - Date.now()));
    lastCall = Date.now();
    const r = await fetch(`${path}?${new URLSearchParams(params)}`, { credentials: 'include' });
    if (r.status === 429) {
      blockedUntil = Date.now() + COOL_OFF_MS;
      throw new Paused('Ancestry asked us to slow down (429). Wait two minutes, then call again. Nothing found so far is lost.');
    }
    if (r.status === 401 || r.status === 403) throw new Error('Ancestry refused the request: check the user is signed in in this tab.');
    const body = await r.text();
    if (!r.ok || !/^\s*\{/.test(body)) throw new Error(`Ancestry returned ${r.status} without data. Check the tab is signed in and the page is an ancestry.com page.`);
    return JSON.parse(body);
  }

  async function search(query, { max, delayMs }) {
    const key = JSON.stringify([query, max]);
    if (searches.has(key)) return searches.get(key);
    const ids = []; let total = 0;
    for (let pg = 1; ids.length < max; pg++) {
      const j = await get('/api/search-results/collection-results', { ...query, count: '50', pg: String(pg), collections: COLLECTION }, delayMs);
      const items = j.results?.items;
      if (!Array.isArray(items)) throw new Error("Ancestry's search answer has changed shape, so this tool needs updating.");
      total = j.page?.hitCount ?? items.length;
      ids.push(...items.map((i) => String(i.recordId)));
      if (!items.length || ids.length >= total) break;
    }
    const found = { ids: ids.slice(0, max), total };
    searches.set(key, found);
    return found;
  }

  async function record(id, delayMs) {
    if (details.has(id)) return details.get(id);
    const j = await get(`/api/search-results/record/${COLLECTION}/${id}/`,
      { client: 'searchui-resultsui', viewType: 'Hover', pageName: 'ancestry us : search : results', hasOremCorrections: 'UNKNOWN' }, delayMs);
    if (!Array.isArray(j.displayFields)) throw new Error("Ancestry's record answer has changed shape, so this tool needs updating.");
    const f = Object.fromEntries(j.displayFields.map((x) => [x.name, x.value]));
    const rec = {
      id, name: f.SelfName || '', serviceNumber: f.SelfMilitaryServiceNumber || '',
      enlistmentField: f.SelfMilitaryEnlistmentDate || '', enlistmentPlace: f.SelfMilitaryEnlistmentPlace || '',
      dateField: f.SelfMilitaryDate || '', ship: [f.SelfMilitaryShip, f.SelfMilitaryShip1].filter(Boolean).join(' '),
      unit: f.SourceDescription || '', imageId: j.imageId || j.imageIds?.[0] || '', fields: f,
    };
    details.set(id, rec);
    return rec;
  }

  // '26 Jun 1943' or 'Jun 1943' -> '1943-06-26' or '1943-06'
  function isoDate(s) {
    const m = String(s || '').match(/^(?:(\d{1,2})\s+)?([A-Za-z]{3})[a-z]*\s+(\d{4})$/);
    const month = m ? MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) + 1 : 0;
    return month ? `${m[3]}-${String(month).padStart(2, '0')}${m[1] ? `-${m[1].padStart(2, '0')}` : ''}` : '';
  }

  // '7/1/43 to 7/31/43' -> what the roll of film covers. 'Comm. 5/18/43 to 1/7/46' is
  // the unit's lifetime, which says nothing about when this entry was made.
  function period(unit) {
    const m = unit.match(/(\d{1,2})\/(\d{1,2})\/(\d{2})\s*(?:to|-)\s*(\d{1,2})\/(\d{1,2})\/(\d{2})/i);
    if (!m || /comm\b|comm\./i.test(unit)) return null;
    const d = (mo, day, y) => `19${y}-${mo.padStart(2, '0')}-${day.padStart(2, '0')}`;
    return { from: d(m[1], m[2], m[3]), to: d(m[4], m[5], m[6]) };
  }

  // Same length and exactly one different digit: usually an indexing slip.
  function oneDigitOff(a, b) {
    return a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;
  }

  function sameName(a, b) {
    const x = words(a); const y = words(b);
    return x.length > 1 && y.length > 1 && x.at(-1) === y.at(-1) && x[0] === y[0]
      && (x.length < 3 || y.length < 3 || x[1][0] === y[1][0]);
  }

  // An index slip changes letters, so two names for one man usually still share a word.
  // A surname read as 'Sarnple' shares 'John'; a wholly different name shares nothing.
  const shareWord = (a, b) => { const y = words(b); return words(a).some((w) => w.length > 2 && y.includes(w)); };

  // 'match', 'check' (a person must look at the image) or 'other' (someone else)
  function judge(rec, who) {
    const n = digits(rec.serviceNumber); const want = digits(who.serviceNumber); const named = sameName(rec.name, who.name);
    // '643 123 45 67': the index sometimes puts another column's digits in front.
    if (n && (n === want || (n.length > want.length && n.endsWith(want)))) {
      if (!shareWord(rec.name, who.name)) return { status: 'check', why: `same service number, but indexed under a different name, "${rec.name}": check the image` };
      const why = [n === want ? '' : `service number indexed as ${rec.serviceNumber}`, named ? '' : `same service number, indexed under the name "${rec.name}"`];
      return { status: 'match', why: why.filter(Boolean).join('; ') };
    }
    if (n && oneDigitOff(n, want) && named) return { status: 'match', why: `service number indexed as ${rec.serviceNumber}, one digit off: check the image` };
    if (n.length >= 4 && n.length < want.length && want.startsWith(n) && named) return { status: 'check', why: `service number cut short in the index (${rec.serviceNumber}): check the image` };
    if (!n && named) return { status: 'check', why: 'the index gives no service number: check the image' };
    return { status: 'other', why: '' };
  }

  // Put a date on each entry. Ancestry's "Enlistment Date" is sometimes the real
  // enlistment and sometimes the date of the roll, so the most common one is taken
  // as the enlistment (the earliest, if several tie), and any later one as the date of the roll.
  function arrange(recs, enlistedOn) {
    const full = recs.map((r) => isoDate(r.enlistmentField)).filter((d) => d.length === 10).sort();
    const count = (d) => full.filter((x) => x === d).length;
    const enlisted = isoDate(enlistedOn) || full.reduce((best, d) => (best && count(best) >= count(d) ? best : d), '');
    const out = recs.map((r) => {
      const field = isoDate(r.enlistmentField);
      const roll = isoDate(r.dateField) || (enlisted && field.length === 10 && field > enlisted ? field : '');
      const p = period(r.unit);
      return { ...r, from: roll || p?.from || '', to: roll || p?.to || '', basis: roll ? 'roll date' : p ? 'dates of the film roll' : '' };
    });
    // Images on one film roll run in date order, so an undated entry falls between its neighbours.
    const spot = (r) => { const m = r.imageId.match(/^(.*?)[-_](\d+)$/); return m ? { reel: m[1], n: +m[2] } : null; };
    const dated = out.filter((r) => r.basis === 'roll date');
    for (const r of out.filter((x) => !x.basis)) {
      const s = spot(r); if (!s) continue;
      const near = dated.map((d) => ({ d, s: spot(d) })).filter((x) => x.s?.reel === s.reel).sort((a, b) => a.s.n - b.s.n);
      const before = near.filter((x) => x.s.n <= s.n).at(-1)?.d; const after = near.find((x) => x.s.n >= s.n)?.d;
      if (before || after) Object.assign(r, { from: before?.from || '', to: after?.to || '', basis: 'position on the film roll, an estimate' });
    }
    out.sort((a, b) => (a.from || a.to || '9999').localeCompare(b.from || b.to || '9999') || (a.to || '9999').localeCompare(b.to || '9999') || a.imageId.localeCompare(b.imageId));
    return { enlisted, entries: out };
  }

  const nameQuery = (name) => {
    const w = String(name || '').trim().split(/\s+/);
    if (w.length < 2) throw new Error("Give the sailor's first name and surname.");
    return { name: `${w[0]}_${w.at(-1)}`, name_x: '1_1' };
  };

  async function collect(queries, { max, delayMs, budgetMs }) {
    const end = Date.now() + budgetMs;
    const ids = new Set(); const notes = []; const recs = []; let paused = '';
    let searched = false;
    try {
      for (const q of queries) {
        const { ids: got, total } = await search(q, { max, delayMs });
        got.forEach((i) => ids.add(i));
        if (total > got.length) notes.push(`${total} results for ${q.keyword || q.name}, and only the first ${got.length} were read. Raise max to read more.`);
      }
      searched = true;
      for (const id of ids) {
        if (!details.has(id) && Date.now() > end) break;
        recs.push(await record(id, delayMs));
      }
    } catch (e) {
      if (!(e instanceof Paused)) throw e;
      paused = e.message;
    }
    // Keep everything already read, even when a pause came first.
    const read = [...ids].filter((i) => details.has(i)).map((i) => details.get(i));
    return { recs: read, remaining: searched ? ids.size - read.length : null, done: searched && read.length === ids.size, paused, notes };
  }

  const link = (id) => `https://www.ancestry.com/search/collections/${COLLECTION}/records/${id}`;
  const image = (r) => (r.imageId ? `https://www.ancestry.com/imageviewer/collections/${COLLECTION}/images/${r.imageId}` : '');

  async function timeline(who, { max = 100, delayMs = 2500, budgetMs = 25000 } = {}) {
    const n = digits(who?.serviceNumber);
    if (n.length < 6) throw new Error('Give the service number, for example 123 45 67. NAVY.numbers(name) lists the numbers found under a name.');
    const got = await collect([{ keyword: who.serviceNumber.trim(), keyword_x: '1' }, nameQuery(who.name)], { max, delayMs, budgetMs });
    const kept = []; const others = [];
    for (const r of got.recs) {
      const j = judge(r, who);
      (j.status === 'other' ? others : kept).push({ ...r, ...j });
    }
    const { enlisted, entries } = arrange(kept, who.enlisted);
    return {
      name: who.name, serviceNumber: who.serviceNumber, enlisted, done: got.done, remaining: got.remaining, paused: got.paused, notes: got.notes,
      entries: entries.map(({ fields, enlistmentField, dateField, ...r }) => ({ ...r, record: link(r.id), image: image(r) })),
      otherPeople: others.map((r) => ({ id: r.id, name: r.name, serviceNumber: r.serviceNumber })),
    };
  }

  async function numbers(name, { max = 100, delayMs = 2500, budgetMs = 25000 } = {}) {
    const got = await collect([nameQuery(name)], { max, delayMs, budgetMs });
    const by = {};
    for (const r of got.recs) {
      const k = r.serviceNumber || '(none in the index)';
      by[k] ||= { serviceNumber: k, entries: 0, names: [], units: [] };
      by[k].entries++;
      if (!by[k].names.includes(r.name)) by[k].names.push(r.name);
      const u = r.ship || r.unit;
      if (u && !by[k].units.includes(u)) by[k].units.push(u);
    }
    return { done: got.done, remaining: got.remaining, paused: got.paused, notes: got.notes, numbers: Object.values(by).sort((a, b) => b.entries - a.entries) };
  }

  function text(t) {
    const when = (r) => (!r.from && !r.to ? 'no date' : r.from === r.to ? r.from : !r.from ? `by ${r.to}` : !r.to ? `after ${r.from}` : `${r.from} to ${r.to}`);
    const lines = t.entries.map((r) => `${r.status === 'check' ? '? ' : ''}${when(r)}${r.basis && r.basis !== 'roll date' ? ` (${r.basis})` : ''}: ${r.ship || r.unit || 'unit not indexed'} [record ${r.id}]${r.why ? ` - ${r.why}` : ''}`);
    return [
      `${t.name}, service number ${t.serviceNumber}${t.enlisted ? `, enlisted ${t.enlisted} (from the index)` : ''}`, ...lines,
      ...(t.otherPeople.length ? [`${t.otherPeople.length} entries belong to other people and were left out.`] : []),
      ...t.notes, ...(t.paused ? [t.paused] : []),
      ...(t.done ? [] : [`Not finished${t.remaining ? `: ${t.remaining} entries still to read` : ''}. Call timeline again.`]),
    ].join('\n');
  }

  window.NAVY = { timeline, numbers, text };
  return 'NAVY ready: NAVY.timeline({ name, serviceNumber }), NAVY.numbers(name), NAVY.text(result)';
})();
