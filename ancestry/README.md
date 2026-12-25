# Ancestry family tree

`an-tool.js` adds a fact to a person in an Ancestry tree, and reads a person's page to check it. **It writes to the live tree.**

It runs in an `ancestry.com` tab where the user is signed in, and sends the same save request as the site's "Add fact" form. This is not an official API and may stop working when the site changes. The tree id and user id are read from the page, so neither is stored here.

## How Claude uses it

1. The user signs in to ancestry.com in Chrome with the Claude extension connected.
2. Open a person's facts page in the tree and run the file's contents with the Chrome JavaScript tool. It defines `window.AN`.
3. Preview, save, then check:

```js
const fact = { pid: '<person id>', surname: 'Cohen', gender: 'Male', eventType: 'residence', date: '1889',
               location: { placeName: 'Vidzy, Vitebsk, Belarus', GPID: '346123,0,344242,5034' },
               description: 'Taxpayer list. Source: ...' };
await AN.addFact(fact);                   // preview, sends nothing
await AN.addFact(fact, { save: true });   // saves, returns the new fact's id
await AN.readPerson('<person id>');       // page text, to confirm the fact is there
```

## Notes

- Copy `surname` and `gender` exactly from the person's page, because the request carries both.
- Leave `location` out when a fact has no place. The tool then sends an empty string, which Ancestry needs to save the fact.
- `GPID` is Ancestry's place id, in the order city, county, state, country. Read it from the page data of a fact that already uses the place.
- `occupation`, `residence` and `census` facts have been saved this way.
- Editing, deleting, and attaching sources or media are not supported. Put the source in `description`.
- Ancestry's [terms](https://www.ancestry.com/c/legal/termsandconditions) bar automated access that "exceeds the intended standard human use of the Services". Add a few facts at a time, and don't use this for bulk work. To sync a whole tree, use [RootsMagic TreeShare](https://rootsmagic.com/Ancestry), which connects with Ancestry's support.

## Tested

The save request was used on a live tree on 22 and 23 Dec 2026, and each fact was confirmed on the person's page. This tidied file was tested against a simulated page only (preview, save, failed save, read).

The handling of facts with no place (25 Dec 2026) was tested against a simulated page only, not the live site.
