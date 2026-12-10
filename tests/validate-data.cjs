const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync('data.js', 'utf8'), context, { timeout: 10000 });
const data = context.window.ALLIANCE_DATA;
assert.ok(data && Array.isArray(data.events) && data.events.length, 'Expected recorded events');
assert.ok(Array.isArray(data.players) && data.players.length, 'Expected governor profiles');
for (const [label, rows] of [['events', data.events], ['players', data.players]]) {
  const ids = rows.map(row => {
    assert.ok(row.id != null && String(row.id).trim(), label + ': missing ID');
    return String(row.id);
  });
  assert.equal(new Set(ids).size, ids.length, label + ': duplicate IDs');
}
for (const event of data.events) {
  assert.ok(event.name && Array.isArray(event.rows), 'Expected named event and recorded rows');
}
console.log('Validated ' + data.events.length + ' events and ' + data.players.length + ' governor profiles.');
