# NYC Municipal Archives search

`nyma-tool.js` searches the [NYC Municipal Archives digital collections](https://nycrecords.access.preservica.com/) (the 1940s and 1980s tax photos and other collections), reads an item's metadata, and saves the full-size image.

No account is needed, but the site is behind a Cloudflare bot check, so it has to run in a browser tab on `nycrecords.access.preservica.com`.

## How Claude uses it

1. Open any `nycrecords.access.preservica.com` page in Chrome with the Claude extension connected.
2. Run the file's contents with the Chrome JavaScript tool. It defines `window.NYMA`.
3. Then call, for example:

```js
await NYMA.search('"705 East 5 Street"');                       // quote a phrase
await NYMA.taxPhotos(375, 66, { borough: 'Manhattan' });        // one lot
await NYMA.taxPhotos(375, null, { borough: 'Manhattan' });      // a whole block (reads each item, so slower)
await NYMA.item('IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873');      // Identifier, Block, Lot, dates, etc.
NYMA.save('IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873', '705-E-5th-1940.jpg');   // to the user's Downloads
```

## How the site works (checked 20 Dec 2026)

- Search: `/?s=<query>&pg=<n>`, 24 results a page, with "N total results". Each result row (`.result-item`) has the title link and the description ("Block 375 Lot 66").
- Item: `/uncategorized/IO_<uuid>/`. Metadata is in `p.metadata-entry`, with `span.metadata-title` and `span.metadata-content`.
- Download: `/download/file/IO_<uuid>` returns the original file (the 1940s photos are 2800 x 4200).

## Tips

- Titles use "East 5 Street", not "East 5th Street".
- Block numbers repeat across boroughs, so a block search mixes Manhattan and Queens. Pass `borough`.
- 1940s tax photo identifiers are `nynyma_rec0040_<borough>_<block, 5 digits>_<lot, 4 digits>`. Boroughs: 1 Manhattan, 2 Bronx, 3 Brooklyn, 4 Queens, 5 Staten Island.
- Look up a block and lot from an address first. For example, 705 E 5th St is Manhattan block 375, lot 66.
