---
name: build-a-site-tool
description: Build a reusable search or write tool for a genealogy site and add it to ADK920/ancestryConnectivity. Use when a site has no tool yet, or an existing one needs extending.
---

# Building a tool for a new site

Clicking through a results page reads a few records. Reading the data the page itself requests reads thousands. Every tool in this repo exists because that swap was made once and then kept.

## 1. Look for prior art first

Search GitHub before building. The Yad Vashem tool came from notes in `holocaustio/agent-plugins`, and the FamilySearch endpoints were already documented in `smwitkowski/ancestry-cli`. Only Fold3 had to be worked out from scratch. Credit whatever you use in the folder README.

## 2. Capture the feed while the tab is open

A signed-in tab is a scarce thing. When one is available, take what you need from it then: the request the results page makes, its form fields, its parameters, the shape of what comes back. The JewishGen burial registry stalled for a whole round only because its address wasn't saved the last time the site was signed in.

For reading, find the JSON request behind the results page. For writing, do one change by hand, watch what the page sends, then reuse that request for the rest. That is how the Ancestry fact tool was built.

## 3. Build it to run in the user's tab

Yad Vashem and the NYC Municipal Archives refuse requests from a server, and the rest need the user's own sign-in, so every tool is an IIFE that defines one global on `window` and is injected into a tab on that site with the Chrome JavaScript tool. Follow the house shape:

- A header comment with usage examples, the fields and match types, the endpoints, and the date they were checked.
- A pause between requests, and a small number of pages in flight at once.
- A plain error when the site answers with a web page instead of data, saying whether it means signed out or throttled.
- Client-side filtering where the site's free search allows only one criterion.
- Nothing that touches credentials, cookies or tokens, and nothing beyond searching or writing to that one site.

## 4. Test it live, then say what you tested

A tool that has only been run against a mock is not finished. Test each function in the user's browser against the real site, and when something is untested, say so in those words in both the README and the pull request. The first push of the Yad Vashem and Archives tools said exactly that, and both needed rebuilding afterwards.

## 5. Document and open a pull request

Each tool gets its own folder with a README: what it covers, how Claude uses it, the endpoints with the date checked, example calls, and the tips that cost time to learn. Add it to the table in the main README.

In the pull request, say what was added, what was tested live, what was left out and why. Watch for comments and push updates rather than opening a second pull request.

## Limits to keep

Respect each site's terms. Ancestry bars automated access beyond ordinary human use, so keep scripted writes small, a dozen or so at a time, and check each one afterwards. Keep searches targeted. The repository is public: no credentials, no cookies, no search results, no living people's details.
