'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dataDir=fs.mkdtempSync(path.join(__dirname,'tmp-updates-'));
process.env.DATA_DIR=dataDir;

const updates=require('../src/updates');

test.after(() => {
  require('../src/db').db.close();
  fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:3,retryDelay:50});
});

test('current version has no unseen changes', () => {
  const changes=updates.changesSince(updates.APP_VERSION);
  assert.equal(updates.hasChanges(changes),false);
});

test('missed releases are grouped instead of shown as version history', () => {
  const changes=updates.changesSince('1.9.0');
  assert.deepEqual(changes.games,['Kingdomino','Cascadia','Isle of Skye','The Deep Bleu C','CycClub','Ragnarok','Bakkermans Jones','Elements Arena','Lutro','The Big Blue C heeft nu een volledige Catch → Cook → Create-speellus met een bestuurbare kano, persoonlijke grondstoffen, een uitbreidbare bootbasis, Bijl II-progressie en het nieuwe Kelp-eiland Wierlicht.','De Slag om Waas','Kasteel Strijd','Gravity','Prism Beasts','Dominoes','Bolt Brawl','Bankroll']);
  assert.ok(changes.features.some((item) => item.includes('updatepopup')));
});

test('first guest visit establishes a silent baseline', () => {
  const payload=updates.payloadFor();
  assert.equal(payload.currentVersion,updates.APP_VERSION);
  assert.equal(updates.hasChanges(payload.changes),false);
});

test('guest with an older seen version gets only relevant grouped changes', () => {
  const payload=updates.payloadFor({since:'1.11.0'});
  assert.deepEqual(payload.changes.games,['Isle of Skye','The Deep Bleu C','CycClub','Ragnarok','Bakkermans Jones','Elements Arena','Lutro','The Big Blue C heeft nu een volledige Catch → Cook → Create-speellus met een bestuurbare kano, persoonlijke grondstoffen, een uitbreidbare bootbasis, Bijl II-progressie en het nieuwe Kelp-eiland Wierlicht.','De Slag om Waas','Kasteel Strijd','Gravity','Prism Beasts','Dominoes','Bolt Brawl','Bankroll']);
  assert.ok(payload.changes.features.length>=46);
  assert.ok(payload.changes.improvements.length>=91);
  assert.ok(payload.changes.features.some((item)=>item.includes('Light theme')));
  assert.ok(payload.changes.features.some((item)=>item.includes('gameheader')));
  assert.ok(payload.changes.features.some((item)=>item.includes('72, 36 of 18 tegels')));
  assert.ok(payload.changes.features.some((item)=>item.includes('burgers per speler')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('planeet-')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('ruimtebanner')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('schermvullende, randloze ondergrond')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('geen dubbele titel meer')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('in plaats van room')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('passende, gecentreerde breedte')));
  assert.ok(payload.changes.features.some((item)=>item.includes('2 tot 7 spelers')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('vernieuwde vaste gebouwen')));
  assert.ok(payload.changes.features.some((item)=>item.includes('wielerploeg')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('huidige versie')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('upgradepopups')));
  assert.ok(payload.changes.features.some((item)=>item.includes('persoonlijke speelgeschiedenis')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('Hartenjagen en Hofslag')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('mobiele ondernavigatie')));
  assert.ok(payload.changes.features.some((item)=>item.includes('tijdelijk hervatbaar')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('knop Vernieuwen')));
  assert.ok(payload.changes.features.some((item)=>item.includes('accountnaam')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('sessiecheck')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('timeout van 40 seconden')));
  assert.ok(payload.changes.features.some((item)=>item.includes('hexagonaal tegelraster')));
  assert.ok(payload.changes.features.some((item)=>item.includes('Harald Hardrada')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('x1.5 per niveau')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('minstens +2 op de stat')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('maar één keer per spel ontketend')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('meteen zodra je ze aanduidt')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('Tijdperk × 10% van je huidige stat')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('gelijktijdige segment-systeem')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('echte voornaam')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('centraal symbool')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('vaste legenda')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('totale Attack')));
  assert.ok(payload.changes.features.some((item)=>item.includes('Ragnarok')));
  assert.ok(payload.changes.features.some((item)=>item.includes('Bakkermans Jones')));
  assert.ok(payload.changes.features.some((item)=>item.includes('Lutro')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('alchemistenatelier-interface')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('knopvormige titelbubbel')));
  assert.ok(payload.changes.improvements.some((item)=>item.includes('zonder afgeronde hoeken')));
});
