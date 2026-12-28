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
| [ancestry/](ancestry/) | Adds facts to an Ancestry family tree (writes to the live tree) | Ancestry account |

Each folder's README lists the endpoints, example calls, and what was tested.

General use:
1. Open a tab on the site in Chrome with the Claude extension connected, signed in if the site needs it.
2. Run the tool file's contents with the JavaScript tool. It defines a global (`JG`, `FS`, `F3`, `YV` `NYMA` or `AN`).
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

## skills/

Instructions for Claude, one folder per task. Each is a `SKILL.md` that can be added to Claude as a skill.

| Skill | For |
|---|---|
| [record-site-search](skills/record-site-search/) | Searching a record site with the tools above |
| [trace-a-line](skills/trace-a-line/) | Tracing a family line back a generation, and weighing the evidence |
| [archive-films](skills/archive-films/) | Finding and reading digitized films and register pages |
| [hand-off-the-work](skills/hand-off-the-work/) | Handing research to another AI, thread or session, and checking it back |
| [dna-matches](skills/dna-matches/) | Working through DNA matches and ThruLines |
| [record-the-finding](skills/record-the-finding/) | Updating Ancestry, the GEDCOM and the write-up together |
| [order-from-archive](skills/order-from-archive/) | Ordering copies from an archive |
| [save-to-drive](skills/save-to-drive/) | Saving shared images to Drive with proper names |
| [read-a-record-image](skills/read-a-record-image/) | Reading and transcribing a headstone, census page, manifest or certificate |
| [burial-evidence](skills/burial-evidence/) | Plots, burial societies, interment searches and JOWBR |
| [when-i-cant-reach-it](skills/when-i-cant-reach-it/) | Blocked, paywalled or signed-out sites, and how to ask for help |
| [build-a-site-tool](skills/build-a-site-tool/) | Adding a tool for a new site to this repo |
| [research-an-address](skills/research-an-address/) | Block and lot, tax photos, and what became of a building |
| [write-the-family-document](skills/write-the-family-document/) | Writing a sourced write-up and saving both copies |
| [thrulines](skills/thrulines/) | Setting up, diagnosing and reading Ancestry ThruLines |

References the skills point at: [names-and-places](skills/references/names-and-places.md) (spellings, Hebrew and English name pairs, town forms) and [record-types](skills/references/record-types.md) (what each record names, and what it can't).
