# JewishGen search helper

`jg-tool.js` lets Claude search JewishGen through your own signed-in Chrome session, reading the JSON the site's own results pages load instead of clicking through pages.

How Claude uses it:
1. You sign in to jewishgen.org in Chrome with the Claude extension connected.
2. Claude opens a jewishgen.org tab and runs the file's contents with the Chrome JavaScript tool.
3. Then it calls, for example:
   - `await JG.find({term:'Cohen', field:'S', match:'S'})`: every database with a match, with all records as text
   - `await JG.records(JG.DF.taxpayers, {term:'Vilnius', field:'T', match:'E'}, {filter:/COHEN/i})`: a whole town's records, filtered on the client
   - `await JG.burials('Karnis')`: every Burial Registry (JOWBR) record for a surname, worldwide. This is the same as `JG.find(..., {region: JG.REGION.jowbr})`. JOWBR datasets are per country or state, for example `J_NY` (USA - New York) and `J_ISRAEL`.

Endpoints (found 19 Dec 2026):
- `POST /databases/searchjson.php`: form fields SrchBOOL, GeoRegion, allcountry, dates, Months, Years, srch1, srch1v (field), srch1t (match type). Returns the matching databases with `df_id` and counts.
- `GET /databases/recordlistjson.php?georegion=..&srchbool=AND&dates=all&Months=01&Years=2018&srch1=..&srch1v=..&srch1t=..&df=<df_id>&recstart=<0,50,100..>`: 50 result groups per page, with `pagination.total_count` and `has_next`.

Regions: `00lithuania` (default) and `01jowbr` (Burial Registry). The search also answers `{"error":"NOT_LOGGED_IN"}` when the user is signed out, and the tool reports that plainly.

Limits by design: it uses one search criterion per query, like the free search form. Combining criteria is a donor feature, so the tool filters on the client instead. It fetches 2 pages at a time with a 0.6 s pause. Heavy all-region scans got throttled once (the site returned its home page for a few minutes), so keep searches targeted.
