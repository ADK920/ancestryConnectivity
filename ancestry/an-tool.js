/* Ancestry family tree helper: add a fact to a person, and read a person's page.
   Run inside an ancestry.com tab where the user is signed in, on a page of the
   tree to work in (Claude in Chrome javascript_tool). It sends the same save
   request the site's own "Add fact" form sends. This is not an official API, so
   it can stop working whenever Ancestry changes the page.

   Usage after injecting this file:
     const fact = { pid: '<person id>', surname: 'Cohen', gender: 'Male',
                    eventType: 'residence', date: '1889',
                    location: 'Vidzy, Vitebsk, Belarus',
                    description: 'Taxpayer list. Source: ...' };
     await AN.addFact(fact);                  // preview only, nothing is sent
     await AN.addFact(fact, { save: true });  // writes to the live tree
     await AN.readPerson('<person id>');      // text of the facts page, to check a save

   Leave location out for a fact with no place.

   eventType: occupation, residence, census, military, arrival, burial and
   description have been used.
   Editing, deleting, and attaching sources or media are not supported.
*/
(() => {
  const treeId = () => {
    const id = (location.pathname.match(/\/tree\/(\d+)/) || [])[1];
    if (!id) throw new Error('Open a page of the family tree first: the tree id is read from its address.');
    return id;
  };
  // Read from the page each time. Never print it or store it.
  const userId = () => {
    const id = (document.documentElement.innerHTML.match(/user\/([0-9a-f-]{20,})/i) || [])[1];
    if (!id) throw new Error("No user id on this page. Open a person's facts page and check the user is signed in.");
    return id;
  };
  const personId = (pid) => {
    if (!/^\d+$/.test(String(pid))) throw new Error('pid must be the number in the person page address.');
    return String(pid);
  };

  async function addFact({ pid, surname, gender, eventType, date = '', location: place, description = '' }, { save = false } = {}) {
    const person = personId(pid);
    // The request carries the person's surname and gender, so they must match the page.
    if (!surname) throw new Error("Give surname exactly as it is on the person's page.");
    if (!['Male', 'Female'].includes(gender)) throw new Error("gender must be 'Male' or 'Female', as on the person's page.");
    if (!eventType) throw new Error('Give eventType, for example residence.');
    // Ancestry answers 400 unless location is plain text, or an empty string for no place.
    const where = typeof place === 'string' ? place.trim() : place?.placeName;
    if (place && !where) throw new Error("Give location as the place's name, or leave it out.");
    const body = {
      assertionId: '0', date, description, eventType, gender,
      location: where || '',
      name: { givenName: '', surname, suffix: '' },
      preferred: null, showMap: false, showOnLifeStory: true, title: '',
    };
    if (!save) return { saved: false, preview: { tree: treeId(), pid: person, ...body } };
    const r = await fetch(`/family-tree/person/factedit/user/${userId()}/tree/${treeId()}/person/${person}/assertion/0/save`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    let j = null;
    try { j = JSON.parse(await r.text()); } catch { /* a web page came back instead of data */ }
    if (!r.ok || !j?.status || !j.AttributeIds?.length) {
      throw new Error(`Ancestry did not confirm the save (HTTP ${r.status}). Check the person's page before trying again, so the fact isn't added twice.`);
    }
    return { saved: true, factIds: j.AttributeIds };
  }

  // Load the person's facts page in a hidden frame and return its text.
  async function readPerson(pid, { timeoutMs = 21000 } = {}) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-3000px;width:1400px;height:2000px';
    f.src = `/family-tree/person/tree/${treeId()}/person/${personId(pid)}/facts`;
    document.body.append(f);
    try {
      for (const end = Date.now() + timeoutMs; Date.now() < end;) {
        await new Promise((r) => setTimeout(r, 700));
        const s = f.contentDocument?.querySelector('main')?.innerText || '';
        if (/Relationships/.test(s) && /Birth|Death|Add fact/.test(s)) return s;
      }
      throw new Error("The person's page did not finish loading. Check the tab is still signed in.");
    } finally { f.remove(); }
  }

  window.AN = { addFact, readPerson };
  return 'AN ready: AN.addFact (preview unless { save: true }), AN.readPerson';
})();
