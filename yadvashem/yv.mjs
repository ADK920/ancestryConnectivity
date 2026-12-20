#!/usr/bin/env node
/* Yad Vashem Central Database of Shoah Victims' Names: search helper.

   The names site (collections.yadvashem.org/en/names) loads its data from a
   public JSON API at yv360.yadvashem.org. No sign-in or cookies are needed.

   Node 18+ (command line):
     node yadvashem/yv.mjs search --last Suntup --place Panevezys
     node yadvashem/yv.mjs search --last Karnis --last-type dmSoundex --place Panevezys
     node yadvashem/yv.mjs search --last Smilg --first Chaya --birth 1899
     node yadvashem/yv.mjs record 6711267        # cluster + summary for one person
     add --json to any command for raw JSON

   As a module:
     import { search, cluster, summary, fullRecord } from './yadvashem/yv.mjs';

   The API needs no session, so the command line is the normal way to use it.
   It only needs network access to yv360.yadvashem.org.
*/

const API = 'https://yv360.yadvashem.org/api';

// Search fields. Each key maps to the API's field names; several names are OR'ed.
export const FIELDS = {
  last:        ['last_name_search_en', 'maiden_name_search_en'],
  first:       ['first_name_search_en'],
  maiden:      ['maiden_name_search_en'],
  place:       ['place_birth_search_en', 'place_permanent_search_en', 'place_war_search_en'],
  birthPlace:  ['place_birth_search_en'],
  residence:   ['place_permanent_search_en'],
  warPlace:    ['place_war_search_en'],
  deathPlace:  ['place_death_search_en'],
  father:      ['father_first_name_search_en'],
  mother:      ['mother_first_name_search_en'],
  motherMaiden:['mother_maiden_name_search_en'],
  spouse:      ['spouse_first_name_search_en'],
  birth:       ['year_birth_search'],   // year
  death:       ['year_death_search'],   // year
};
const YEAR_FIELDS = new Set(['birth', 'death']);

// searchType values the site uses: yvSynonym (name variants, the default),
// dmSoundex (Daitch-Mokotoff), beginsWith, literal, exactly, rangeFive (years +/-5).
const DEFAULT_TYPE = (key) => (YEAR_FIELDS.has(key) ? 'rangeFive' : 'yvSynonym');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, init) {
  const r = await fetch(url, init);
  if (!r.ok) throw new Error(`Yad Vashem API ${r.status} ${r.statusText} for ${url}`);
  return r.json();
}

/* criteria: { last:'Suntup', place:'Panevezys', birth:1899, types:{ last:'dmSoundex' } }
   opts: { pageSize=50, maxPages=20, delayMs=1000, sourceFilter:['Page of Testimony'] } */
export async function search(criteria, { pageSize = 50, maxPages = 20, delayMs = 1000, sourceFilter = null } = {}) {
  const types = criteria.types || {};
  const dataToQuery = Object.entries(criteria)
    .filter(([k, v]) => k !== 'types' && v != null && v !== '')
    .map(([k, v]) => {
      if (!FIELDS[k]) throw new Error(`Unknown field "${k}". Use one of: ${Object.keys(FIELDS).join(', ')}`);
      return {
        fieldsNames: FIELDS[k],
        valueToSearch: String(v),
        searchType: types[k] || DEFAULT_TYPE(k),
        useLang: !YEAR_FIELDS.has(k),
        queryOperator: FIELDS[k].length > 1 ? 1 : 0, // OR within the field group
      };
    });
  if (!dataToQuery.length) throw new Error('Give at least one search field.');
  const filters = sourceFilter
    ? [{ fieldName: 'source_en', filterType: 0, filterOperator: 0, values: sourceFilter }]
    : [];
  const body = JSON.stringify({ dataToQuery, filters: { filters, logicOperator: 0 }, queryOperator: 0 });

  const cards = []; let count = null;
  for (let page = 1; page <= maxPages; page++) {
    const url = `${API}/Search/GetDataResultsWithBuildQuery?lang=en&cardType=namesCard&pageNumber=${page}&pageSize=${pageSize}`;
    const j = await getJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    count = j.count ?? count;
    const got = j.cards || [];
    cards.push(...got);
    if (got.length < pageSize || cards.length >= count) break;
    await sleep(delayMs); // be gentle
  }
  return { count, cards: cards.map(simplify) };
}

// Keep the fields a researcher needs, plus a link to the public record page.
export function simplify(c) {
  return {
    id: c.id,
    name: c.title || [c.firstName, c.lastName].filter(Boolean).join(' '),
    firstName: c.firstName, lastName: c.lastName,
    birth: c.birthYear, fate: c.fate,
    places: c.places || c.place || undefined,
    sources: (c.relatedList || []).map((x) => x.value),
    url: `https://collections.yadvashem.org/en/names/${c.id}`,
    raw: c,
  };
}

// Every linked record for one person (Pages of Testimony, lists, etc.).
export const cluster = (id) => getJSON(`${API}/Names/GetClusterDetails?lang=en&id=${encodeURIComponent(id)}`);
// One full record. source: 'pot' for a Page of Testimony; list records use their own codes from cluster().
export const fullRecord = (id, source = 'pot') =>
  getJSON(`${API}/Names/GetSingleFullDetails?lang=en&id=${encodeURIComponent(id)}&source=${encodeURIComponent(source)}`);
// Yad Vashem's own English narrative built from all the linked records.
export const summary = (id) => getJSON(`${API}/Names/GetSummary?id=${encodeURIComponent(id)}&lang=en`);

// One-line citation for a transcription file or the GEDCOM.
export const cite = (r) =>
  `Yad Vashem, Central Database of Shoah Victims' Names, record ${r.id} (${r.name}${r.birth ? ', b. ' + r.birth : ''}${r.sources?.length ? '; ' + r.sources.join(', ') : ''}), ${r.url}`;

// ---------- command line ----------
const isCLI = typeof process !== 'undefined' && process.argv?.[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href;

if (isCLI) {
  const [cmd, ...rest] = process.argv.slice(2);
  const args = {}; const pos = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true;
      args[k] = v;
    } else pos.push(a);
  }
  const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const out = (x) => console.log(JSON.stringify(x, null, 2));
  try {
    if (cmd === 'search') {
      const crit = { types: {} };
      for (const [k, v] of Object.entries(args)) {
        if (['json', 'pot', 'page-size', 'max-pages'].includes(k)) continue;
        if (k.endsWith('-type')) crit.types[camel(k.slice(0, -5))] = v;
        else crit[camel(k)] = v;
      }
      const res = await search(crit, {
        pageSize: Number(args['page-size'] || 50), maxPages: Number(args['max-pages'] || 20),
        sourceFilter: args.pot ? ['Page of Testimony'] : null,
      });
      if (args.json) out(res);
      else {
        console.log(`${res.count} result(s)`);
        for (const r of res.cards)
          console.log(`${r.id}\t${r.name}\t${r.birth || ''}\t${r.fate || ''}\t${r.sources.join('; ')}\t${r.url}`);
      }
    } else if (cmd === 'record') {
      const id = pos[0]; if (!id) throw new Error('record needs an id');
      const [c, s] = await Promise.all([cluster(id), summary(id).catch((e) => ({ error: e.message }))]);
      out({ id, url: `https://collections.yadvashem.org/en/names/${id}`, summary: s, cluster: c });
    } else if (cmd === 'full') {
      out(await fullRecord(pos[0], pos[1] || 'pot'));
    } else {
      console.log(`Usage:
  node yv.mjs search --last NAME [--first NAME] [--place TOWN] [--birth YEAR] [--father NAME] [--spouse NAME]
                     [--last-type dmSoundex|beginsWith|literal|yvSynonym] [--pot] [--json]
  node yv.mjs record ID      cluster of linked records + narrative summary
  node yv.mjs full ID [SOURCE]   one full record (SOURCE defaults to pot)
Fields: ${Object.keys(FIELDS).join(', ')}`);
    }
  } catch (e) { console.error(e.message); process.exit(1); }
}
