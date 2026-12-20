# NYC Municipal Archives search

`nyma.mjs` searches the [NYC Municipal Archives digital collections](https://nycrecords.access.preservica.com/) (the 1940s and 1980s tax photos and other collections), reads an item's metadata, and downloads the full-size image. The catalog is public, so no sign-in is needed. It needs Node 18+ and network access to `nycrecords.access.preservica.com`.

## Examples

```sh
node nyc-archives/nyma.mjs search '"705 East 5 Street"'   # title search; quote a phrase
node nyc-archives/nyma.mjs taxphoto 375 66                # Manhattan block 375, lot 66
node nyc-archives/nyma.mjs block 375                      # every photo for the block
node nyc-archives/nyma.mjs item IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873
node nyc-archives/nyma.mjs download IO_8ccca09a-abd0-4f25-a7b5-31f9e12d6873 705-E-5th-1940.jpg
```

## How the site works

- Search page: `/?s=<query>&pg=<n>`. Results link to items as `/uncategorized/IO_<uuid>/`.
- Item page: metadata such as Identifier (`nynyma_rec0040_1_00375_0066`), Block, Lot, Start and End Date, Description.
- Download: `/download/file/IO_<uuid>` returns the full file (the 1940s photos are 2800 x 4200).

Tips:
- Titles use "East 5 Street", not "East 5th Street".
- The 1940s tax photo identifier is `nynyma_rec0040_<borough>_<block, 5 digits>_<lot, 4 digits>`. Manhattan is borough 1.
- Find a block and lot from an address with the city's property records first. For example, 705 E 5th St is block 375, lot 66.
- The item-page parser reads label and value pairs from the HTML. If the site changes its layout, `item()` may return an empty `meta`; the search and download still work.
