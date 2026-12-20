/* JewishGen search helper.
   Run inside a jewishgen.org tab where the user is already signed in
   (Claude in Chrome javascript_tool). It calls the same JSON endpoints
   the site's own results pages use, with the user's own session.

   Usage after injecting this file:
     const hits = await JG.find({term:'Cohen', field:'S', match:'S'});
     // or scan one dataset and filter on the client:
     const rows = await JG.records(JG.DF.revision, {term:'Vilnius', field:'T', match:'E'},
                                   {filter:/COHEN|KAGAN/i});
   One search criterion per query, the same as the free search form.
   Narrow further with the client-side `filter` regex.

   field: S surname, G given name, T town, X any field
   match: Q phonetic (Beider-Morse), D sounds like (Daitch-Mokotoff), S starts with,
          E exact, F1/F2/FM fuzzy
   region: '00lithuania' (default), or another GeoRegion value the site uses:
           JG.REGION.jowbr ('01jowbr') is the Burial Registry (JOWBR); its datasets
           are per country or state, e.g. df 'J_NY' (USA - New York), 'J_ISRAEL'.
   Burials shortcut: await JG.burials('Karnis')   // every JOWBR record for a surname
*/
(() => {
  const DF = {
    revision:   'a65ea3e9-3398-4a5f-8b01-fa24df1f2960', // LitvakSIG revision lists (and some family/tax lists)
    taxpayers:  'd891c762-a9bc-49cb-bc5f-42886202793f',
    passports:  '3267ca61-07fc-45b1-a4c0-5dfce69a8f60',
    births:     '84eb2a78-44ad-47b0-bf48-c531bf1192e3',
    marriages:  'c9c76611-676d-487a-b0d6-da5d59e590f3',
    deaths:     '57d9db67-59fb-4a36-8392-b2f60979e2c2',
    census1897: 'LITHCENS',
    jowbrNY:    'J_NY',   // JOWBR, USA - New York (use with region JG.REGION.jowbr)
  };
  const REGION = { lithuania: '00lithuania', jowbr: '01jowbr' };

  const baseParams = (c, region) => ({
    SrchBOOL: 'AND', GeoRegion: region, allcountry: region,
    dates: 'all', Months: '01', Years: '2018',
    srch1: c.term, srch1v: c.field || 'S', srch1t: c.match || 'Q',
  });

  // Turn one result group (a household or a single record) into plain text.
  const flat = (o) => {
    const out = [];
    const walk = (x) => {
      if (x == null) return;
      if (typeof x === 'string' || typeof x === 'number') {
        const s = String(x).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
          .replace(/&#8209;/g, '-').replace(/\s+/g, ' ').trim();
        if (s && !/^https?:/.test(s) && s.length < 300) out.push(s);
      } else if (Array.isArray(x)) x.forEach(walk);
      else Object.entries(x).forEach(([k, v]) => { if (!/id$|url|glue/i.test(k)) walk(v); });
    };
    walk(o);
    return out.join(' | ')
      .replace(/This record is from the LitvakSIG ?All.Lithuania Database ?\( ?about LitvakSIG ?\)/g, '')
      .replace(/\s*\|\s*(\|\s*)+/g, ' | ');
  };

  // JewishGen returns its home page instead of JSON when the session has ended.
  const getJSON = async (resp) => {
    const t = await resp.text();
    if (!t.trim().startsWith('{')) throw new Error('JewishGen returned a web page instead of data. Usually this is temporary throttling after many requests: wait a minute and retry more slowly. If it persists, check that the user is still signed in.');
    const j = JSON.parse(t);
    if (j && j.error) throw new Error(j.error === 'NOT_LOGGED_IN'
      ? 'JewishGen says NOT_LOGGED_IN: the user needs to sign in to jewishgen.org in this browser.'
      : `JewishGen error: ${j.error}`);
    return j;
  };

  // Which databases match, with counts and df ids.
  async function search(c, { region = '00lithuania' } = {}) {
    const body = new URLSearchParams(baseParams(c, region));
    const j = await fetch('/databases/searchjson.php', { method: 'POST', body, credentials: 'include' })
      .then(getJSON);
    return {
      summary: j.search_summary,
      databases: (j.research_divisions || []).flatMap(d =>
        d.databases.map(x => ({ division: d.name, title: x.title, df: x.df_id, count: x.count }))),
    };
  }

  // All records in one dataset for one criterion, 50 per page, a few pages at a time.
  async function records(df, c, { region = '00lithuania', filter = null, maxPages = 200, parallel = 2, delayMs = 600 } = {}) {
    const q = new URLSearchParams(baseParams(c, region));
    q.delete('GeoRegion'); q.delete('allcountry'); q.delete('SrchBOOL');
    const url = (start) => `/databases/recordlistjson.php?georegion=${region}&srchbool=AND&${q}&df=${df}&recstart=${start}`;
    const out = []; let total = null;
    for (let p = 0; p < maxPages; p += parallel) {
      const pages = await Promise.all([...Array(parallel).keys()].map(k =>
        fetch(url((p + k) * 50), { credentials: 'include' }).then(getJSON)));
      let more = false;
      for (const j of pages) {
        if (!j || !j.groups) continue;
        total = j.pagination.total_count;
        if (j.pagination.has_next) more = true;
        for (const g of j.groups) { const t = flat(g); if (!filter || filter.test(t)) out.push(t); }
      }
      if (!more) break;
      await new Promise(r => setTimeout(r, delayMs)); // stay gentle on the site
    }
    return { total, count: out.length, records: [...new Set(out)] };
  }

  // search() then records() for every matching database.
  async function find(c, opts = {}) {
    const s = await search(c, opts);
    const result = { summary: s.summary?.description, total: s.summary?.total_matches, databases: [] };
    for (const d of s.databases) {
      if (!d.df) continue;
      const r = await records(d.df, c, opts);
      result.databases.push({ title: d.title, count: d.count, records: r.records });
    }
    return result;
  }

  // Every Burial Registry (JOWBR) record for a term, worldwide. match defaults to exact.
  const burials = (term, { field = 'S', match = 'E', ...opts } = {}) =>
    find({ term, field, match }, { ...opts, region: REGION.jowbr });

  window.JG = { DF, REGION, search, records, find, burials, flat };
  return 'JG ready: JG.search, JG.records, JG.find, JG.burials';
})();
