/* FamilySearch search helper (historical records, catalog, family tree, read-only).
   Run inside a familysearch.org tab where the user is signed in
   (Claude in Chrome javascript_tool). It calls the JSON services the site's own
   pages use, sending the tab's own session; the session never leaves the page.

   Usage after injecting this file:
     const r = await FS.search({ surname: 'Karnis', given: 'Barnett' });
     r.hits.map(FS.line)
     await FS.search({ surname: 'Karnis', place: 'Bronx', birth: 1889, years: 3 })
     await FS.search({ surname: 'Karnis', collection: 2000219 })   // one collection
     await FS.record('1:1:KQTZ-WYK')        // every indexed field, people, relationships, citation, image ARKs
     await FS.catalog('Vidzy')              // record types the catalog holds for a place
     await FS.catalog('Vidzy', { subjectId }) // titles under one record type; FS.catalogItem(item) for films
     await FS.person('KWJ1-ABC')            // a Family Tree person with parents, spouses, children

   Search fields: surname, given, birth, death, marriage (years, +/- `years`, default 2),
   residence (year), place (any place), birthPlace, deathPlace, residencePlace,
   father, mother, spouse (given names), collection (numeric id), count (max 100), offset.

   Endpoints (from the site's network traffic, checked 20 Dec 2026; also documented in
   github.com/smwitkowski/ancestry-cli):
     GET /service/search/hr/v2/personas?q.surname=..&count=..&offset=..
     GET /ark:/61903/1:1:XXXX-XXX?useSLS=true   (Accept: application/x-gedcomx-v1+json)
     GET /service/search/catalog/v3/search?...
     GET /platform/tree/persons/<PID>[/parents|/spouses|/children]
*/
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tail = (s) => String(s || '').split('/').pop();
  let last = 0;

  async function call(path, accept = 'application/json') {
    const wait = last + 1500 - Date.now(); if (wait > 0) await sleep(wait); // keep requests spaced out
    last = Date.now();
    const ck = (document.cookie || '').split('; ').find((c) => c.startsWith('fssessionid='));
    const headers = { Accept: accept, 'X-Requested-With': 'XMLHttpRequest' };
    if (ck) headers.Authorization = 'Bearer ' + ck.slice('fssessionid='.length);
    const r = await fetch(path, { headers, credentials: 'include', cache: 'no-store' });
    const t = await r.text();
    if (r.status === 401 || r.status === 403) throw new Error(`FamilySearch said ${r.status}: the user needs to sign in again in this tab.`);
    if (r.status === 429) throw new Error('FamilySearch is rate-limiting: wait a few minutes, then search more slowly.');
    if (!r.ok) throw new Error(`FamilySearch returned ${r.status} for ${path}`);
    if (!/^\s*[[{]/.test(t)) throw new Error('FamilySearch returned a web page instead of data. Reload the tab and check the user is signed in.');
    return JSON.parse(t);
  }

  const fact = (f) => ({ type: tail(f.type), date: f.date?.original || '', place: f.place?.original || '' });
  const ark = (p) => {
    const ids = p.identifiers?.['http://gedcomx.org/Persistent'] || [];
    return (ids.join(' ').match(/1:1:[A-Z0-9-]+/) || [''])[0];
  };
  const person = (p) => ({
    name: p.names?.[0]?.nameForms?.[0]?.fullText || '',
    gender: tail(p.gender?.type), principal: !!p.principal, ark: ark(p),
    role: (p.fields || []).filter((f) => /Role$/.test(f.type || '')).flatMap((f) => f.values || []).map((v) => v.text)[0] || '',
    facts: (p.facts || []).map(fact),
  });
  const collectionOf = (sds = []) => {
    const sd = sds.find((s) => /Collection$/.test(s.resourceType || ''));
    return sd ? { id: tail(sd.about), title: sd.titles?.[0]?.value || '' } : null;
  };

  async function search(c, { maxPages = 1 } = {}) {
    if (!c.surname && !c.given) throw new Error('Give at least surname or given.');
    const y = c.years ?? 2;
    const q = {};
    const set = (k, v) => { if (v != null && v !== '') q[k] = String(v); };
    set('q.surname', c.surname); set('q.givenName', c.given);
    for (const ev of ['birth', 'death', 'marriage', 'residence']) if (c[ev]) {
      set(`q.${ev}LikeDate.from`, +c[ev] - y); set(`q.${ev}LikeDate.to`, +c[ev] + y);
    }
    set('q.anyPlace', c.place); set('q.birthLikePlace', c.birthPlace); set('q.deathLikePlace', c.deathPlace);
    set('q.residencePlace', c.residencePlace);
    set('q.fatherGivenName', c.father); set('q.motherGivenName', c.mother); set('q.spouseGivenName', c.spouse);
    set('q.collectionId', c.collection);
    const count = Math.min(+(c.count || 50), 100);
    const hits = []; let total = 0;
    for (let page = 0; page < maxPages; page++) {
      const params = new URLSearchParams({ ...q, count, offset: (+(c.offset || 0)) + page * count,
        'm.defaultFacets': 'on', 'm.queryRequireDefault': 'on' });
      const j = await call('/service/search/hr/v2/personas?' + params);
      total = j.results || 0;
      for (const e of j.entries || []) {
        const g = e.content?.gedcomx || {};
        const people = (g.persons || []).map(person);
        const main = people.find((p) => p.principal) || people[0] || {};
        hits.push({ ark: main.ark, collection: collectionOf(g.sourceDescriptions), principal: main,
          others: people.filter((p) => p !== main).slice(0, 10).map((p) => ({ name: p.name, role: p.role, ark: p.ark })),
          url: main.ark ? `https://www.familysearch.org/ark:/61903/${main.ark}` : '' });
      }
      if (!j.entries?.length || hits.length >= total) break;
    }
    return { total, hits };
  }

  // Every indexed field of one record.
  async function record(id) {
    const short = (String(id).match(/1:1:[A-Z0-9-]+/) || [])[0];
    if (!short) throw new Error('Give a record ARK like 1:1:KQTZ-WYK');
    const g = await call(`/ark:/61903/${short}?useSLS=true&useRolesOverride=false`, 'application/x-gedcomx-v1+json');
    const fields = {};
    for (const f of g.fields || []) {
      const label = tail(f.type); const vals = (f.values || []).map((v) => v.text).filter(Boolean);
      if (vals.length && label !== 'ExtData') fields[label] = vals.length === 1 ? vals[0] : vals;
    }
    const byId = Object.fromEntries((g.persons || []).map((p) => [p.id, person(p)]));
    const people = (g.persons || []).map((p) => ({ ...byId[p.id],
      fields: Object.fromEntries((p.fields || []).map((f) => [tail(f.type), (f.values || []).map((v) => v.text).filter(Boolean).join('; ')]).filter(([, v]) => v)) }));
    const relationships = (g.relationships || []).map((r) => ({ type: tail(r.type),
      person1: byId[String(r.person1?.resource || '').replace('#', '')]?.name, person2: byId[String(r.person2?.resource || '').replace('#', '')]?.name }));
    const sds = g.sourceDescriptions || [];
    const citation = sds.filter((s) => String(s.about || '').endsWith(short)).flatMap((s) => s.citations || []).map((c) => c.value.replace(/<[^>]+>/g, ''))[0] || '';
    const images = [...new Set(JSON.stringify(g).match(/3:1:[A-Z0-9-]+/g) || [])];
    return { ark: short, url: `https://www.familysearch.org/ark:/61903/${short}`, collection: collectionOf(sds), citation, fields, people, relationships, images };
  }

  // Catalog for a place. Without subjectId: the record types (subjects) held for the place.
  // With subjectId: the catalog titles under that subject, with item ids for catalogItem().
  async function catalog(place, { subjectId = null, exact = false } = {}) {
    const q = { count: subjectId ? 50 : 20, offset: 0, 'm.defaultFacets': 'on', 'm.queryRequireDefault': 'on', 'q.place': place };
    if (exact) q['q.place.exact'] = 'on';
    if (subjectId) q['q.subjectId'] = subjectId; else q.groupBy = 'placeSubject';
    const j = await call('/service/search/catalog/v3/search?' + new URLSearchParams(q));
    const md = (h) => h.metadataHit?.metadata || {};
    if (!subjectId) return { total: j.totalHits, subjects: (j.searchHits || []).map((h) => ({
      subjectId: md(h).identifier?.value, subject: (md(h).title?.[0]?.value || '').trim() })) };
    return { total: j.totalHits, items: (j.searchHits || []).map((h) => ({
      item: tail(md(h).identifier?.value), title: md(h).title?.[0]?.value, creator: md(h).creator?.[0],
      online: (md(h).repositoryCalls || []).some((c) => c.title === 'Online') })) };
  }
  // One catalog title: film notes with DGS numbers, when the films were filmed, etc.
  const catalogItem = (item) => call(`/service/search/catalog/item/${encodeURIComponent(item)}`);

  // A Family Tree person and close relatives (read-only).
  async function personTree(pid) {
    const base = `/platform/tree/persons/${encodeURIComponent(pid)}`;
    const [self, parents, spouses, children] = await Promise.all(['', '/parents', '/spouses', '/children']
      .map((s) => call(base + s, 'application/x-fs-v1+json').catch(() => ({}))));
    const brief = (j) => (j.persons || []).filter((p) => p.id !== pid).map((p) => ({ id: p.id, name: p.display?.name, life: p.display?.lifespan }));
    const me = (self.persons || [])[0] || {};
    return { id: pid, name: me.display?.name, life: me.display?.lifespan, birth: me.display?.birthPlace, death: me.display?.deathPlace,
      parents: brief(parents), spouses: brief(spouses), children: brief(children), url: `https://www.familysearch.org/tree/person/details/${pid}` };
  }

  const line = (h) => `${h.ark} | ${h.principal.name} | ${h.collection?.title || ''} | ` +
    h.principal.facts.map((f) => [f.type, f.date, f.place].filter(Boolean).join(' ')).join('; ') +
    (h.others.length ? ` | with ${h.others.map((o) => o.name + (o.role ? ` (${o.role})` : '')).join(', ')}` : '');

  window.FS = { search, record, catalog, catalogItem, person: personTree, line, call };
  return 'FS ready: FS.search, FS.record, FS.catalog, FS.person, FS.line';
})();
