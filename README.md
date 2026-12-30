# ancestryConnectivity

Tools for pulling genealogy records from online databases. Each tool runs inside a browser tab on the site it searches (through Claude in Chrome's JavaScript tool), calling the same JSON endpoints or pages the site's own search uses. That way it works with the user's own sign-in, and with sites that refuse requests from servers. No tool stores passwords, cookies or tokens. `nyc-vital-records/` and `gedcom/` are different: they are plain Python scripts that need no browser. The first uses an official public API, and the second only reads files on your computer.

| Folder | Source | Sign-in |
|---|---|---|
| [jewishgen/](jewishgen/) | JewishGen databases (LitvakSIG and others) | Free JewishGen account |
| [familysearch/](familysearch/) | FamilySearch historical records, catalog, Family Tree (read-only) | Free FamilySearch account |
| [fold3/](fold3/) | Fold3 military and other records | Fold3 subscription |
| [yadvashem/](yadvashem/) | Yad Vashem names database (Pages of Testimony, victim lists) | None |
| [nyc-archives/](nyc-archives/) | NYC Municipal Archives digital collections (1940s and 1980s tax photos and more) | None |
| [nyc-vital-records/](nyc-vital-records/) | NYC birth, marriage and death certificate indexes (official Open Data API, Python) | None |
| [gedcom/](gedcom/) | Checks a GEDCOM tree file and compares two versions (Python, offline) | None |
| [ancestry/](ancestry/) | Adds facts to an Ancestry family tree (writes to the live tree), and builds a WWII Navy service timeline (read-only) | Ancestry account |

Each folder's README lists the endpoints, example calls, and what was tested.

General use:
1. Open a tab on the site in Chrome with the Claude extension connected, signed in if the site needs it.
2. Run the tool file's contents with the JavaScript tool. It defines a global (`JG`, `FS`, `F3`, `YV`, `NYMA`, `AN` or `NAVY`).
3. Call its functions. Re-inject after the tab navigates to a new page.

Keep searches targeted. Every tool paces its requests.

## Can a script sign in instead?

Checked 23 Dec 2026. Only the NYC indexes have an official API that an individual can call from a script.

| Site | Official API for an individual | Notes |
|---|---|---|
| NYC birth, marriage and death indexes | Yes, no sign-in | [NYC Open Data](https://www.nyc.gov/opendata/get-started/user-guides/open-data-apis) |
| Ancestry | None found | [Terms](https://www.ancestry.com/c/legal/termsandconditions) bar automated access that "exceeds the intended standard human use". [RootsMagic TreeShare](https://rootsmagic.com/Ancestry) is a supported way to sync a tree. |
| Fold3 | None found | Covered by the Ancestry terms |
| FamilySearch | No | Production keys go to [registered businesses and non-profits](https://developers.familysearch.org/main/docs/compatibility-review-process), and the API doesn't search historical records. [Terms](https://www.familysearch.org/terms) bar harvesting without written permission. |
| JewishGen | None found | [Terms](https://www.jewishgen.org/JewishGen/Terms.html) are being rewritten. Ask info@jewishgen.org. |
| Yad Vashem names | None found | No sign-in, but it refuses requests from outside a browser |
| NYC Municipal Archives photos | No | No sign-in, but behind a Cloudflare bot check |

Never put a password, cookie or session token in this repo. It is public.
