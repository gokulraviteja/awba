import test from 'node:test';
import assert from 'node:assert/strict';
import { cinema } from '../../src/games/movies.js';
import { indiaDate, dailyIndex, newRound, resolveAnswer, normalize, step, validRound, statsFor, shareText, searchSuggestions } from '../../src/games/engine.js';

test('daily changes at midnight IST, independent of local timezone', () => {
  assert.equal(indiaDate(new Date('2026-12-02T18:29:59Z')), '2026-12-02');
  assert.equal(indiaDate(new Date('2026-12-02T18:30:00Z')), '2026-12-03');
  assert.equal(dailyIndex('cinema', '2026-12-03', 20), dailyIndex('cinema', indiaDate(new Date('2026-12-03T07:00:00Z')), 20));
  assert.notEqual(dailyIndex('cinema', '2026-12-03', 20), dailyIndex('cinema', '2026-12-04', 20));
});
test('each title, alias and Telugu title resolves to the intended movie', () => {
  const seen = new Map();
  for (const movie of cinema) {
    assert.equal(movie.clues.length, 5);
    for (const name of [movie.name, movie.telugu, ...movie.aliases]) {
      const key = normalize(name);
      assert.ok(!seen.has(key) || seen.get(key) === movie.id, 'Ambiguous alias: ' + name);
      seen.set(key, movie.id);
      assert.equal(resolveAnswer(name, cinema).id, movie.id);
    }
  }
  assert.equal(resolveAnswer(' R. R. R. ', cinema).id, 'rrr');
  assert.equal(resolveAnswer('Unknown Movie', cinema), undefined);
  assert.notEqual(normalize('అతడు'), normalize('ఆతడు'));
});
test('scoring rewards the clue used, including after skipped clues', () => {
  for (let skip = 0; skip < 5; skip++) {
    let round = newRound('eega');
    for (let n = 0; n < skip; n++) round = step(round, {type:'skip'}, cinema).round;
    round = step(round, {type:'guess', value:'ఈగ'}, cinema).round;
    assert.equal(round.status, 'won');
    assert.equal(round.score, 100 - skip * 20);
    assert.ok(validRound(round, cinema));
  }
});
test('unknown and duplicate guesses use no clue, aliases cannot bypass duplicate check', () => {
  let round = newRound('eega');
  const unknown = step(round, {type:'guess', value:'Does not exist'}, cinema);
  assert.ok(unknown.error);
  assert.deepEqual(unknown.round, round);
  round = step(round, {type:'guess', value:'RRR'}, cinema).round;
  const duplicate = step(round, {type:'guess', value:'R R R'}, cinema);
  assert.ok(duplicate.error);
  assert.deepEqual(duplicate.round, round);
  assert.equal(round.history.length, 1);
});
test('five wrong guesses or five skips end the round and finished rounds cannot change', () => {
  let skipped = newRound('eega');
  let wrong = newRound('eega');
  for (const movie of cinema.filter(movie => movie.id !== 'eega').slice(0, 5)) {
    skipped = step(skipped, {type:'skip'}, cinema).round;
    wrong = step(wrong, {type:'guess', value:movie.name}, cinema).round;
  }
  for (const round of [skipped, wrong]) {
    assert.equal(round.status, 'lost');
    assert.equal(round.score, 0);
    assert.ok(validRound(round, cinema));
    assert.deepEqual(step(round, {type:'guess', value:'Eega'}, cinema).round, round);
  }
});
test('saved rounds are replayed and malformed or altered saves are rejected', () => {
  const round = step(newRound('eega'), {type:'guess', value:'Eega'}, cinema).round;
  assert.ok(validRound(JSON.parse(JSON.stringify(round)), cinema));
  assert.equal(validRound({...round, score:1000}, cinema), false);
  assert.equal(validRound({...round, history:[...round.history, {type:'skip'}]}, cinema), false);
  assert.equal(validRound({id:'missing',history:[]}, cinema), false);
  assert.equal(validRound(null, cinema), false);
});
test('daily streak survives a pending day, breaks on loss or missed day', () => {
  const records = {'2026-12-01':{status:'won'}, '2026-12-02':{status:'won'}};
  assert.equal(statsFor(records, '2026-12-03').streak, 2);
  assert.equal(statsFor({...records,'2026-12-03':{status:'playing'}}, '2026-12-03').streak, 2);
  assert.equal(statsFor({...records,'2026-12-03':{status:'lost'}}, '2026-12-03').streak, 0);
  assert.equal(statsFor(records, '2026-12-04').streak, 0);
  assert.deepEqual(statsFor({...records,'2026-12-03':{status:'lost'}}, '2026-12-03'), {played:3,won:2,rate:67,streak:0});
});
test('result sharing contains no answer, including wrong guesses', () => {
  let round = step(newRound('eega'), {type:'guess',value:'RRR'}, cinema).round;
  round = step(round, {type:'guess',value:'Eega'}, cinema).round;
  const text = shareText('Cinema Peru Cheppu', round, 'daily', '2026-12-03', 'https://example.com/#daily');
  assert.match(text, /🟥🟩/);
  assert.match(text, /80\/100/);
  assert.ok(!text.includes('Eega'));
  assert.ok(!text.includes('RRR'));
});
test('search stays empty without text and returns at most five matching titles', () => {
  for (const value of ['', '   ', ' ... ']) assert.deepEqual(searchSuggestions(value, cinema), []);
  const matches = searchSuggestions('a', cinema);
  assert.equal(matches.length, 5);
  assert.ok(matches.every(item => [item.name, item.telugu, ...item.aliases].some(name => normalize(name).includes('a'))));
  assert.equal(searchSuggestions('AVPL', cinema)[0].id, 'ala');
  assert.equal(searchSuggestions('ఈగ', cinema)[0].id, 'eega');
  assert.deepEqual(searchSuggestions('AVPL', cinema, ['ala']), []);
});

import { blankStore, cleanStore, ensureDaily, ensurePractice, nextPractice, dailyMovie } from '../../src/games/store.js';

test('practice excludes the daily answer and exhausts the deck before repeating', () => {
  let store = ensureDaily(blankStore(), '2026-12-03');
  const dailyId = dailyMovie('2026-12-03').id;
  const seen = new Set();
  for (let i=0;i<cinema.length-1;i++) {
    store=nextPractice(store,'2026-12-03');
    assert.notEqual(store.practice.id,dailyId);
    assert.ok(!seen.has(store.practice.id));
    seen.add(store.practice.id);
  }
  store=nextPractice(store,'2026-12-03');
  assert.notEqual(store.practice.id,dailyId);
  assert.equal(store.seen.length,1);
});
test('rollover preserves prior results and replaces a practice answer that becomes the daily', () => {
  let store=ensureDaily(blankStore(),'2026-12-03');
  const first=store.daily['2026-12-03'];
  store=ensureDaily(store,'2026-12-04');
  assert.deepEqual(store.daily['2026-12-03'],first);
  assert.equal(store.daily['2026-12-04'].id,dailyMovie('2026-12-04').id);
  store.practice=newRound(dailyMovie('2026-12-04').id);
  assert.notEqual(ensurePractice(store,'2026-12-04').practice.id,store.practice.id);
});
test('untrusted saved progress is validated without destroying valid history', () => {
  const good=ensureDaily(blankStore(),'2026-12-03');
  const cleaned=cleanStore({...good,daily:{...good.daily,bad:{status:'won'}}});
  assert.deepEqual(cleaned.daily,good.daily);
  assert.deepEqual(cleanStore(null),blankStore());
});
