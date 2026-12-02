export const VERSION = 1;
export function normalize(value) {
  return String(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
}
export function indiaDate(now = new Date()) {
  return new Date(now.getTime() + 19800000).toISOString().slice(0, 10);
}
export function dayNumber(date) { return Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000); }
export function dailyIndex(game, date, length) {
  return ((dayNumber(date) * 7 + (game === 'cinema' ? 3 : 11)) % length + length) % length;
}
export function newRound(id) { return { version: VERSION, id, history: [], status: 'playing', score: 0 }; }
export function resolveAnswer(value, bank) {
  const key = normalize(value);
  return key ? bank.find(item => [item.name, item.telugu, ...item.aliases].some(alias => normalize(alias) === key)) : undefined;
}
export function searchSuggestions(value, bank, excludedIds = []) {
  const query = normalize(value);
  if (!query) return [];
  const excluded = new Set(excludedIds);
  return bank.filter(item => !excluded.has(item.id) && [item.name, item.telugu, ...item.aliases].some(name => normalize(name).includes(query))).slice(0, 5);
}
export function step(round, action, bank) {
  if (round.status !== 'playing') return { round, error: 'This round is finished.' };
  if (action.type !== 'skip' && action.type !== 'guess') return { round, error: 'Choose a guess or the next clue.' };
  const target = bank.find(item => item.id === round.id);
  if (!target) return { round, error: 'This puzzle is unavailable.' };
  let guess;
  if (action.type === 'guess') {
    guess = resolveAnswer(action.value, bank);
    if (!guess) return { round, error: 'Choose a name from the search suggestions. No attempt used.' };
    if (round.history.some(item => item.id === guess.id)) return { round, error: 'Already tried that one! No attempt used.' };
  }
  const won = guess?.id === target.id;
  const history = [...round.history, { type: action.type, ...(guess ? { id: guess.id, name: guess.name } : {}), correct: Boolean(won) }];
  return { round: { ...round, history, status: won ? 'won' : history.length >= 5 ? 'lost' : 'playing', score: won ? 100 - (history.length - 1) * 20 : 0 } };
}
export function validRound(value, bank) {
  if (!value || value.version !== VERSION || !bank.some(item => item.id === value.id) || !Array.isArray(value.history) || value.history.length > 5) return false;
  let replay = newRound(value.id);
  for (const action of value.history) {
    if (!action || (action.type !== 'skip' && action.type !== 'guess')) return false;
    const result = step(replay, action.type === 'guess' ? { type: 'guess', value: bank.find(item => item.id === action.id)?.name || '' } : { type: 'skip' }, bank);
    if (result.error) return false;
    replay = result.round;
  }
  return JSON.stringify(replay) === JSON.stringify(value);
}
export function statsFor(records, today) {
  const dates = Object.keys(records).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today && ['won', 'lost'].includes(records[date]?.status));
  const won = dates.filter(date => records[date].status === 'won').length;
  let cursor = dayNumber(today);
  if (records[today]?.status === 'lost') return { played: dates.length, won, rate: dates.length ? Math.round(won / dates.length * 100) : 0, streak: 0 };
  if (records[today]?.status !== 'won') cursor--;
  let streak = 0;
  while (records[new Date(cursor * 86400000).toISOString().slice(0, 10)]?.status === 'won') { streak++; cursor--; }
  return { played: dates.length, won, rate: dates.length ? Math.round(won / dates.length * 100) : 0, streak };
}
export function shareText(title, round, mode, date, url) {
  const tiles = round.history.map(item => item.correct ? '🟩' : item.type === 'skip' ? '⬜' : '🟥').join('');
  return `${title}\n${mode === 'daily' ? date + ' · Daily' : 'Practice'}\n${tiles} · ${round.score}/100\n${url}`;
}
