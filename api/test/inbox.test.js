import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tempData, writeState, sampleState } from './helpers.mjs';

const dir = tempData();
const jobs = await import('../coach/jobs.js');

test('the panel inbox becomes routine additions, acked by key', () => {
  writeState(dir, 'u1', sampleState());
  const items = [
    { key: 'a', scheda: 'r1', fase: 'rin', esercizi: [{ nome: 'Copenhagen plank tutto nuovo', serie: 2, rip: 20 }, { id: '0001' }], da: 'corpo:X' },
    { key: 'b', scheda: 'sparita', fase: 'mob', esercizi: [{ nome: 'x' }] }
  ];
  fs.writeFileSync(path.join(dir, 'inbox-u1.json'), JSON.stringify(items));
  const { changes, keys } = jobs.inboxChanges('u1');
  assert.deepEqual(keys, ['a', 'b']);
  assert.equal(changes.length, 1);                    // the deleted routine is dropped
  const c = changes[0];
  assert.equal(c.op, 'add-ex'); assert.equal(c.id, 'r1'); assert.equal(c.ph, 'rin');
  assert.equal(c.ex.length, 2);
  assert.equal(c.ex[0].sets, 2); assert.equal(c.ex[0].reps, 20); assert.equal(c.ex[0].ph, 'rin');
  assert.equal(c.newEx.length, 1);                    // unknown name: a custom exercise
  jobs.inboxAck('u1', ['a']);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'inbox-u1.json'), 'utf8')).map(i => i.key), ['b']);
  jobs.inboxAck('u1', ['b']);
  assert.equal(fs.existsSync(path.join(dir, 'inbox-u1.json')), false);
  assert.deepEqual(jobs.inboxChanges('u1'), { changes: [], keys: [] });
});
