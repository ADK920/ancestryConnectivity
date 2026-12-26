# Yad Vashem names search

`yv-tool.js` searches Yad Vashem's [Central Database of Shoah Victims' Names](https://collections.yadvashem.org/en/names) (Pages of Testimony, deportation and victim lists) through the JSON endpoints the site's own search pages use.

No account is needed, but it has to run in a browser tab on `collections.yadvashem.org`. The API refuses requests from servers and scripts outside the site.

## How Claude uses it

1. Open any `collections.yadvashem.org` page in Chrome with the Claude extension connected.
2. Run the file's contents with the Chrome JavaScript tool. It defines `window.YV`.
3. Then call, for example:

```js
const r = await YV.search({ last: 'Suntup', place: 'Panevezys' });
r.cards.map(YV.line);
await YV.search({ last: 'Smilig', place: 'Panevezys' }, { pagesOfTestimony: true });
await YV.search({ last: 'Karnis', types: { last: 'dmSoundex' } });
await YV.record(1033411);   // linked records, Yad Vashem's English summary, full Page of Testimony fields, scan URLs
r.cards.map(YV.cite);       // one-line citations
```

Fields (combined with AND): `last` (surname or maiden name), `first`, `maiden`, `place` (birth, residence or wartime place), `birthPlace`, `residence`, `warPlace`, `deathPlace`, `father`, `mother`, `motherMaiden`, `spouse`, `birth` (year), `death` (year).

Match types (`types: { field: ... }`): `yvSynonym` (default for names, includes spelling variants), `literal`, `dmSoundex`, `exactly`, `rangeTwo`, `rangeFive` (default for years).

## Endpoints (same origin, checked 20 Dec 2026)

- `POST /api/Search/GetDataResultsWithBuildQuery?lang=en&cardType=namesCard&pageNumber=N&pageSize=50` with `{ dataToQuery, filters, queryOperator }`. Returns `{ cards, count }`.
- `GET /api/Names/GetClusterDetails?lang=en&id=ID`: every record linked to one person, plus scan images.
- `GET /api/Names/GetSingleFullDetails?lang=en&id=ID&source=pot`: one Page of Testimony's fields, as coded rows (`YSLN` last name, `YSFN` first name, `YSMN` maiden name, and so on).
- `GET /api/Names/GetSummary?id=ID&lang=en`: an English narrative built from the linked records.

Record pages are `https://collections.yadvashem.org/en/names/<id>`.

## Tips

- Place matching depends on the name the testimony used. Try the period names too: Panevezys finds "Panevėžys", but Vilnius found 1 Cohen where Wilno found 23. Also try Poniewiez, Kovno, Widze and so on.
- Spellings vary a lot: Motel Suntup is filed as "Matl Shuntup", and Smilg as "Smilig".
- Pages of Testimony were filled in decades later, sometimes by researchers rather than relatives. Check names, parents and dates against civil records.
- The tool pauses between result pages. Keep searches targeted.
- The approach and endpoint names first came from [holocaustio/agent-plugins](https://github.com/holocaustio/agent-plugins) (Yad Vashem source notes).
