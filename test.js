// Run with: node test.js  (no dependencies; exits non-zero on the first failing check)
'use strict';
const assert = require('node:assert/strict');
const { parse } = require('./carbon_serial.js');

const VERRA = '12788-445112270-445113045-VCS-VCU-259-VER-CD-14-934-01012018-31122018-1';
const GOLD = 'GS1-1-CN-GS2640-4-2013-17450-22501-33998';
const ACR = 'ACR-US-374-2019-1147-1 to 48522';
const CAR = 'CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000';

const field = (r, label) => (r.fields.find((f) => f[0] === label) || [])[1];

// Verra VCU
let r = parse(VERRA);
assert.equal(r.ok, true);
assert.equal(r.registry, 'Verra');
assert.equal(r.projectId, 'VCS934');
assert.equal(r.quantity, 776);
assert.equal(field(r, 'Vintage start'), '2018-01-01');
assert.equal(field(r, 'Vintage end'), '2018-12-31');
assert.equal(field(r, 'Country code'), 'CD');
assert.equal(r.lookupUrl, '/tools/carbon-credit-project-lookup?q=VCS934');
assert.equal(r.searchUrl, 'https://registry.verra.org/app/search/VCS');

// Gold Standard
r = parse(GOLD);
assert.equal(r.ok, true);
assert.equal(r.registry, 'Gold Standard');
assert.equal(r.projectId, 'GS2640');
assert.equal(r.quantity, 11498);
assert.equal(field(r, 'Vintage year'), '2013');
assert.equal(r.searchUrl, 'https://registry.goldstandard.org/projects');

// ACR: no project ID and no lookup link by design
r = parse(ACR);
assert.equal(r.ok, true);
assert.equal(r.registry, 'ACR');
assert.equal(r.projectId, null);
assert.equal(r.lookupUrl, undefined);
assert.equal(r.quantity, 48522);
assert.equal(field(r, 'Vintage year'), '2019');

// CAR: unit type 1 is a CRT, anything else a ROC
r = parse(CAR);
assert.equal(r.ok, true);
assert.equal(r.registry, 'CAR');
assert.equal(r.projectId, 'CAR102');
assert.equal(r.quantity, 16892);
assert.equal(field(r, 'Unit type'), 'Climate Reserve Tonne (CRT)');
assert.equal(field(r, 'Project state'), 'CA');
assert.equal(parse(CAR.replace('CAR-1-', 'CAR-ROC-')).fields[1][1], 'Registry Offset Credit (ROC)');

// Input normalisation: case, en dashes, extra spaces, and a dash in place of "to"
assert.equal(parse('  gs1–1–cn–gs2640–4–2013–17450–22501–33998  ').projectId, 'GS2640');
assert.equal(parse('ACR-US-374-2019-1147-1   -   48522').quantity, 48522);

// Block end below block start: a warning and no credit count
r = parse('ACR-US-374-2019-1147-500-10');
assert.equal(r.ok, true);
assert.equal(r.quantity, undefined);
assert.match(r.warning, /block end is lower/);

// Malformed inputs
r = parse('hello world');
assert.equal(r.ok, false);
assert.match(r.error, /not a serial number format/);
assert.equal(typeof r.supported, 'string');
assert.match(r.supported, /Verra.*Gold Standard.*ACR.*CAR/);

r = parse('GS1-1-CN');
assert.equal(r.ok, false);

r = parse('   ');
assert.equal(r.ok, false);
assert.equal(r.error, 'Paste a serial number to decode it.');

console.log('test.js: all checks passed');
