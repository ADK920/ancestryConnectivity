/* Yad Vashem names search helper.
   Run inside a collections.yadvashem.org tab (Claude in Chrome javascript_tool).
   No sign-in is needed, but the API only answers requests from the site's own
   pages: scripts run from a server are refused. It calls the same-origin JSON
   endpoints (/api/...) that the site's search pages use.

   Usage after injecting this file:
     const r = await YV.search({ last: 'Suntup', place: 'Panevezys' });
     r.cards.map(YV.line)
     await YV.search({ last: 'Karnis', place: 'Panevezys', types: { last: 'dmSoundex' } });
     await YV.search({ last: 'Smilg', first: 'Chaya', birth: 1899 }, { pagesOfTestimony: true });
     await YV.record(6711267)     // linked records, summary, full Page of Testimony fields

   Fields (combined with AND): last (surname or maiden), first, maiden,
     place (birth, residence or wartime place), birthPlace, residence, warPlace,
     deathPlace, father, mother, motherMaiden, spouse, birth (year), death (year)
   Match types: yvSynonym (default for names; includes spelling variants),
     dmSoundex (Daitch-Mokotoff), beginsWith, literal, exactly,
     rangeFive (default for years, +/- 5)
*/
(() => {
  const FIELDS = {
    last:         ['last_name_search_en', 'maiden_name_search_en'],
    first:        ['first_name_search_en'],
    maiden:       ['maiden_name_search_en'],
    place:        ['place_birth_search_en', 'place_permanent_search_en', 'place_war_search_en'],
    birthPlace:   ['place_birth_search_en'],
    residence:    ['place_permanent_search_en'],
    warPlace:     ['place_war_search_en'],
    deathPlace:   ['place_death_search_en'],
    father:       ['father_first_name_search_en'],
    mother:       ['mother_first_name_search_en'],
    motherMaiden: ['mother_maiden_name_search_en'],
    spouse:       ['spouse_first_name_search_en'],
    birth:        ['year_birth_search'],
    death:        ['year_death_search'],
  };
  const YEARS = new Set(['birth', 'death']);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const SITE = 'https://collections.yadvashem.org';

  const getJSON = async (url, init) => {
    const r = await fetch(url, init);
    const t = await r.text();
    if (!r.ok || !/^\s*[[{]/.test(t)) throw new Error(`Yad Vashem returned ${r.status} without data for ${url}. Run this in a collections.yadvashem.org tab.`);
    return JSON.parse(t);
  };

  function query(criteria) {
    const types = criteria.types || {};
    const dataToQuery = Object.entries(criteria)
      .filter(([k, v]) => k !== 'types' && v != null && v !== '')
      .map(([k, v]) => {
        if (!FIELDS[k]) throw new Error(`Unknown field "${k}". Fields: ${Object.keys(FIELDS).join(', ')}`);
        return {
          fieldsNames: FIELDS[k], valueToSearch: String(v),
          searchType: types[k] || (YEARS.has(k) ? 'rangeFive' : 'yvSynonym'),
          useLang: !YEARS.has(k), queryOperator: FIELDS[k].length > 1 ? 1 : 0,
        };
      });
    if (!dataToQuery.length) throw new Error('Give at least one search field.');
    return dataToQuery;
  }

  const simplify = (c) => ({
    id: c.id,
    name: c.title || [c.firstName, c.lastName].filter(Boolean).join(' '),
    birth: c.birthYear || '', fate: c.fate || '',
    places: (c.placesTags || []).map((s) => s.trim()).join(', '),
    sources: (c.relatedList || []).map((x) => x.value),
    linkedRecords: c.clusterNumber,
    url: `${SITE}/en/names/${c.id}`,
  });

  // All matching people, 50 per page, with a pause between pages.
  async function search(criteria, { pagesOfTestimony = false, maxPages = 20, delayMs = 800 } = {}) {
    const filters = pagesOfTestimony
      ? [{ fieldName: 'source_en', filterType: 0, filterOperator: 0, values: ['Page of Testimony', 'Page of Testimony (digital signed)'] }]
      : [];
    const body = JSON.stringify({ dataToQuery: query(criteria), filters: { filters, logicOperator: 0 }, queryOperator: 0 });
    const cards = []; let count = 0;
    for (let page = 1; page <= maxPages; page++) {
      const j = await getJSON(`/api/Search/GetDataResultsWithBuildQuery?lang=en&cardType=namesCard&pageNumber=${page}&pageSize=50`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      count = j.count || 0;
      cards.push(...(j.cards || []).map(simplify));
      if (!j.cards || j.cards.length < 50 || cards.length >= count) break;
      await sleep(delayMs);
    }
    return { count, cards };
  }

  const cluster = (id) => getJSON(`/api/Names/GetClusterDetails?lang=en&id=${encodeURIComponent(id)}`);
  const summary = (id) => getJSON(`/api/Names/GetSummary?id=${encodeURIComponent(id)}&lang=en`)
    .then((j) => (j.story || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
  // Full fields of one record. source 'pot' = Page of Testimony. Values come as coded rows,
  // e.g. YSLN last name, YSFN first name, YSMN maiden name; repeated codes are joined.
  async function full(id, source = 'pot') {
    const j = await getJSON(`/api/Names/GetSingleFullDetails?lang=en&id=${encodeURIComponent(id)}&source=${encodeURIComponent(source)}`);
    const fields = {};
    for (const d of j.details || []) if (d.value) fields[d.id] = fields[d.id] ? `${fields[d.id]}; ${d.value}` : d.value;
    return { fields, raw: j };
  }

  // Everything about one person: linked records, the site's summary, and the full Page of Testimony.
  async function record(id) {
    const c = await cluster(id);
    const linked = (c.shortClusters || []).map((s) => ({ id: s.id, name: `${s.firstName || ''} ${s.lastName || ''}`.trim(),
      birth: s.birthYear, residence: s.placeOfResidence, source: s.source }));
    const images = (c.images || []).map((i) => i.url && `https:${i.url.replace(/^\/+/, '//')}`).filter(Boolean);
    return { id: String(id), url: `${SITE}/en/names/${id}`, title: c.title, fate: c.tag,
      summary: await summary(id).catch(() => ''), linked,
      full: (await full(id).catch(() => ({ fields: {} }))).fields, images };
  }

  const line = (r) => `${r.id} | ${r.name} | b. ${r.birth || '?'} | ${r.places} | ${r.fate} | ${r.sources.join(', ')}`;
  const cite = (r) => `Yad Vashem, Central Database of Shoah Victims' Names, record ${r.id}: ${r.name}` +
    `${r.birth ? `, born ${r.birth}` : ''}${r.sources?.length ? ` (${r.sources.join(', ')})` : ''}. ${r.url}`;

  window.YV = { FIELDS, search, cluster, summary, full, record, line, cite };
  return 'YV ready: YV.search, YV.record, YV.cluster, YV.summary, YV.full, YV.line, YV.cite';
})();
