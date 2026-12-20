# ancestryConnectivity

Tools for pulling genealogy records from online databases. Each tool runs inside a browser tab on the site it searches (through Claude in Chrome's JavaScript tool), calling the same JSON endpoints or pages the site's own search uses. That way it works with the user's own sign-in, and with sites that refuse requests from servers. No tool stores passwords, cookies or tokens.

| Folder | Source | Sign-in |
|---|---|---|
| [jewishgen/](jewishgen/) | JewishGen databases (LitvakSIG and others) | Free JewishGen account |
| [familysearch/](familysearch/) | FamilySearch historical records, catalog, Family Tree (read-only) | Free FamilySearch account |
| [fold3/](fold3/) | Fold3 military and other records | Fold3 subscription |
| [yadvashem/](yadvashem/) | Yad Vashem names database (Pages of Testimony, victim lists) | None |
| [nyc-archives/](nyc-archives/) | NYC Municipal Archives digital collections (1940s and 1980s tax photos and more) | None |

Each folder's README lists the endpoints, example calls, and what was tested.

General use:
1. Open a tab on the site in Chrome with the Claude extension connected, signed in if the site needs it.
2. Run the tool file's contents with the JavaScript tool. It defines a global (`JG`, `FS`, `F3`, `YV` or `NYMA`).
3. Call its functions. Re-inject after the tab navigates to a new page.

Keep searches targeted. Every tool paces its requests.
