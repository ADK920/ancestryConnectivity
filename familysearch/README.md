# FamilySearch search

`fs-tool.js` searches FamilySearch's historical records, reads a full record, browses the catalog for a place, and reads Family Tree people. It is read-only, and it never changes the tree.

It runs in a `familysearch.org` tab where the user is signed in. It sends the tab's own session (the `fssessionid` cookie as a bearer token, the same thing the site's pages do), and the session never leaves the page. Never ask for or type the user's password.

## How Claude uses it

1. The user signs in to familysearch.org in Chrome with the Claude extension connected.
2. Open any familysearch.org page and run the file's contents with the Chrome JavaScript tool. It defines `window.FS`.
3. Then call, for example:

```js
const r = await FS.search({ surname: 'Karnis', given: 'Max', place: 'Bronx' });
r.hits.map(FS.line);
await FS.search({ surname: 'Karnis', birth: 1887, years: 3, count: 100 }, { maxPages: 3 });
await FS.search({ surname: 'Karnis', collection: 2000219 });   // one collection
await FS.record('1:1:KQTZ-WYK');      // all indexed fields, each person's fields, relationships, citation, image ARKs
await FS.catalog('Panevėžys');         // record types held for a place, with subject ids
await FS.catalog('Panevėžys', { subjectId: '533503877' });   // titles under one record type
await FS.catalogItem('olib:3164600');  // film notes and DGS numbers
await FS.person('XXXX-XXX');           // a Family Tree person with parents, spouses, children
```

Search fields: `surname`, `given`, `birth`, `death`, `marriage`, `residence` (years, plus or minus `years`, default 2), `place` (any place), `birthPlace`, `deathPlace`, `residencePlace`, `father`, `mother`, `spouse` (given names), `collection` (numeric id), `count` (up to 100), `offset`.

## Endpoints (checked 20 Dec 2026)

- `GET /service/search/hr/v2/personas?q.surname=..&q.givenName=..&q.birthLikeDate.from=..&count=..&offset=..`
- `GET /ark:/61903/1:1:XXXX-XXX?useSLS=true&useRolesOverride=false`, with `Accept: application/x-gedcomx-v1+json`
- `GET /service/search/catalog/v3/search?q.place=..&groupBy=placeSubject` (or `q.subjectId=..`)
- `GET /service/search/catalog/item/<item>`
- `GET /platform/tree/persons/<PID>[/parents|/spouses|/children]`, with `Accept: application/x-fs-v1+json`

`FS.search`, `FS.record` and `FS.catalog` were tested live. `FS.person` hasn't been tested yet.

## Notes

- The tool waits 1.5 seconds between requests. A 429 means slow down further.
- [smwitkowski/ancestry-cli](https://github.com/smwitkowski/ancestry-cli) documents these same endpoints, plus image tiles, full-text search and film browsing, which this tool doesn't cover yet.
