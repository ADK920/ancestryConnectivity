# Fold3 search

`f3-tool.js` searches Fold3 (draft cards, military service records, census, city directories and more) through the JSON search service the site's own search page uses.

It runs in a `fold3.com` tab where the user is signed in, with the tab's own session.

## How Claude uses it

1. The user signs in to fold3.com in Chrome with the Claude extension connected.
2. Open any fold3.com page and run the file's contents with the Chrome JavaScript tool. It defines `window.F3`.
3. Then call, for example:

```js
const r = await F3.search('Karnis,Barnett');               // comma-separated keywords, all must match
r.hits.map(F3.line);
await F3.search('Karnis', { max: 300, publication: /draft/i });   // filter by publication title
r.hits.map(F3.cite);
```

Each hit has `title`, `publication`, the indexed `fields` (birth date, residence and so on), `images` and `url`.

## Endpoints (checked 20 Dec 2026)

- `POST /fold31-search/doc-search` with `{ "keywords": "Karnis,Barnett", "maxCount": 50, "offset": 0 }`. Returns `{ total, hits: [{ doc }] }`. Each `doc` has `id: { ct, id }`, `t` (title), `md` (fields), `pid` (publication id) and `sl` (URL slug).
- `GET /node/cache/publications`: publication id to title (about 2 MB, fetched once per tab).
- Record pages are `/<type>/<id>/<slug>`, where the type comes from `doc.id.ct`: `FILE` is `/file/`, `IMAGE` is `/image/`, `SUB_IMAGE` is `/sub-image/`, `INDEX_RECORD` is `/record/`, and `STORY_PAGE` is `/memorial/`.

## Notes

- The site's own filters (place, conflict, collection) use a query format the tool doesn't send yet. Filter on `publication` in the browser instead, or add keywords.
- No existing open-source Fold3 integration turned up on GitHub, so this one is built from the site's own traffic.
