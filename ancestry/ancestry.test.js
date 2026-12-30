// Tests with made-up people and a stand-in for the site: node --test ancestry/ancestry.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

function load(file, fetchStub, extra = {}) {
  const window = {};
  const env = { window, fetch: fetchStub, location: { pathname: '/family-tree/person/tree/1/person/2/facts' }, document: {}, ...extra };
  new Function(...Object.keys(env), fs.readFileSync(path.join(__dirname, file), 'utf8'))(...Object.values(env));
  return window;
}
const reply = (body, status = 200) => ({ status, ok: status < 400, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

const rec = (imageId, f) => ({ imageId, displayFields: Object.entries(f).map(([name, value]) => ({ name, value })) });
const N = 'SelfMilitaryServiceNumber'; const E = 'SelfMilitaryEnlistmentDate'; const U = 'SourceDescription';
const RECORDS = {
  1: rec('a_R1-00010', { SelfName: 'John Quincy Sample', [N]: '123 45 61', [E]: '5 Mar 1943', [U]: '1st Battalion Comm.1/1/43 to 1/7/46 Decomm.' }), // one digit off, undated
  2: rec('a_R1-00050', { SelfName: 'John Quincy Sample', [N]: '123 45 67', [E]: '30 Jun 1944', [U]: '1st Battalion Comm.1/1/43 to 1/7/46 Decomm.' }),
  3: rec('b_R2-00001', { SelfName: 'John Q Sample', [N]: '123 45 67', [E]: '5 Mar 1943', [U]: 'Camp Example 4/1/43 to 4/30/43' }),
  4: rec('c_R3-00001', { SelfName: 'John Q Sample', SelfMilitaryDate: '10 Dec 1943', SelfMilitaryShip: 'Example' }), // no number
  5: rec('a_R1-00090', { SelfName: 'John Sarnple', [N]: '1234567', [E]: '31 Oct 1944' }), // name misread
  6: rec('d_R4-00001', { SelfName: 'John A Sample', [N]: '765 43 21' }), // someone else
  7: rec('d_R4-00002', { SelfName: 'Peter Other', [N]: '123 45 61' }), // one digit off, wrong name
};
const site = ({ limitAfter = Infinity } = {}) => {
  const calls = [];
  return { calls, fetch: async (url) => {
    calls.push(url);
    if (calls.length > limitAfter) return reply('', 429);
    const m = url.match(/record\/1143\/(\d+)\//);
    if (m) return reply(RECORDS[m[1]]);
    const ids = /keyword=/.test(url) ? [2, 3, 5, 7] : [1, 2, 3, 4, 6];
    return reply({ page: { hitCount: ids.length }, results: { items: ids.map((recordId) => ({ recordId })) } });
  } };
};
const who = { name: 'John Q Sample', serviceNumber: '123 45 67' };

test('timeline orders entries, keeps misindexed ones and leaves out other people', async () => {
  const s = site(); const { NAVY } = load('navy-tool.js', s.fetch);
  const t = await NAVY.timeline(who, { delayMs: 0 });
  assert.equal(t.done, true);
  assert.equal(t.enlisted, '1943-03-05');
  assert.deepEqual(t.entries.map((e) => e.id), ['3', '4', '1', '2', '5']);
  const by = Object.fromEntries(t.entries.map((e) => [e.id, e]));
  assert.equal(by[4].status, 'check');
  assert.match(by[1].why, /one digit off/);
  assert.match(by[5].why, /indexed under the name/);
  assert.equal(by[1].from, ''); assert.equal(by[1].to, '1944-06-30');
  assert.deepEqual(t.otherPeople.map((o) => o.id).sort(), ['6', '7']);
  assert.match(NAVY.text(t), /2 entries belong to other people/);
  const before = s.calls.length;
  await NAVY.timeline(who, { delayMs: 0 });
  assert.equal(s.calls.length, before, 'a second call sends nothing new');
});

test('awkward index entries: misread dates, other names, long and short numbers', async () => {
  const f = (name, number, date) => rec('', { SelfName: name, [N]: number, [E]: date });
  const records = {
    1: f('John Q Sample', '123 45 67', '5 Feb 1943'), 2: f('John Q Sample', '123 45 67', '5 Feb 1943'), // misread, and it repeats
    3: f('John Q Sample', '123 45 67', '5 Mar 1943'), 4: f('John Q Sample', '123 45 67', '5 Mar 1943'),
    5: f('John Q Sample', '643 123 45 67', '5 Mar 1943'), // extra digits in front
    6: f('Peter Other', '123 45 67', ''), // right number, wholly different name
    7: f('John Q Sample', '123 45', ''), // cut short
    8: f('Peter Other', '123 45', ''),
  };
  const { NAVY } = load('navy-tool.js', async (url) => {
    const m = url.match(/record\/1143\/(\d+)\//);
    return reply(m ? records[m[1]] : { page: { hitCount: 8 }, results: { items: Object.keys(records).map((recordId) => ({ recordId })) } });
  });
  const t = await NAVY.timeline(who, { delayMs: 0 });
  assert.equal(t.enlisted, '1943-03-05');
  const status = Object.fromEntries(t.entries.map((e) => [e.id, e.status]));
  assert.deepEqual(status, { 1: 'match', 2: 'match', 3: 'match', 4: 'match', 5: 'match', 6: 'check', 7: 'check' });
  assert.deepEqual(t.otherPeople.map((o) => o.id), ['8']);
});

test('a 429 stops at once, keeps what was read, and blocks further requests', async () => {
  const s = site({ limitAfter: 4 }); const { NAVY } = load('navy-tool.js', s.fetch);
  const t = await NAVY.timeline(who, { delayMs: 0 });
  assert.equal(t.done, false); assert.match(t.paused, /429/); assert.equal(t.entries.length, 2);
  assert.equal(s.calls.length, 5);
  assert.match(NAVY.text(t), /Not finished/);
  const again = await NAVY.timeline(who, { delayMs: 0 });
  assert.equal(s.calls.length, 5); assert.match(again.paused, /slow down/); assert.equal(again.entries.length, 2);
});

test('timeline returns when its time is up and continues on the next call', async () => {
  const s = site(); const { NAVY } = load('navy-tool.js', s.fetch);
  const t = await NAVY.timeline(who, { delayMs: 0, budgetMs: -1 });
  assert.equal(t.done, false); assert.equal(t.remaining, 7);
  assert.equal((await NAVY.timeline(who, { delayMs: 0 })).done, true);
});

test('numbers groups entries by service number', async () => {
  const { NAVY } = load('navy-tool.js', site().fetch);
  const r = await NAVY.numbers('John Q Sample', { delayMs: 0 });
  assert.equal(r.numbers[0].serviceNumber, '123 45 67'); assert.equal(r.numbers[0].entries, 2);
});

test('bad input is refused', async () => {
  const { NAVY } = load('navy-tool.js', site().fetch);
  await assert.rejects(NAVY.timeline({ name: 'John Q Sample' }), /service number/);
  await assert.rejects(NAVY.numbers('Sample'), /first name and surname/);
});

test('addFact always sends the place as text', async () => {
  const sent = [];
  const document = { documentElement: { innerHTML: 'user/00000000-0000-0000-0000-000000000000' } };
  const { AN } = load('an-tool.js', async (url, o) => { sent.push(JSON.parse(o.body)); return reply({ status: true, AttributeIds: ['9'] }); }, { document });
  const fact = { pid: '2', surname: 'Sample', gender: 'Male', eventType: 'residence' };
  for (const place of ['Exampletown', { placeName: 'Exampletown', GPID: '1,2' }, undefined, '']) await AN.addFact({ ...fact, location: place }, { save: true });
  assert.deepEqual(sent.map((b) => b.location), ['Exampletown', 'Exampletown', '', '']);
  await assert.rejects(AN.addFact({ ...fact, location: { GPID: '1,2' } }), /location/);
  assert.equal((await AN.addFact({ ...fact, location: 'Exampletown' })).saved, false);
  assert.equal(sent.length, 4, 'a preview sends nothing');
});
