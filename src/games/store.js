import { cinema } from './movies.js'
import { dailyIndex, indiaDate, newRound, validRound } from './engine.js'

export const GAME_STORE_KEY = 'telugu-cinema-v1'
export function blankStore() { return { daily: {}, practice: null, seen: [] } }
export function cleanStore(raw) {
  const store = blankStore()
  if (!raw || typeof raw !== 'object') return store
  store.daily = Object.fromEntries(Object.entries(raw.daily || {}).filter(([date, round]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && validRound(round, cinema)).slice(-400))
  store.practice = validRound(raw.practice, cinema) ? raw.practice : null
  store.seen = Array.isArray(raw.seen) ? [...new Set(raw.seen.filter(id => cinema.some(movie => movie.id === id)))].slice(-cinema.length) : []
  return store
}
export function loadStore() {
  try { return cleanStore(JSON.parse(localStorage.getItem(GAME_STORE_KEY) || 'null')) } catch { return blankStore() }
}
export function dailyMovie(date = indiaDate()) { return cinema[dailyIndex('cinema', date, cinema.length)] }
export function ensureDaily(store, date) {
  const target = dailyMovie(date)
  if (store.daily[date]?.id === target.id && validRound(store.daily[date], cinema)) return store
  return { ...store, daily: { ...store.daily, [date]: newRound(target.id) } }
}
export function nextPractice(store, date) {
  const exclude = dailyMovie(date).id
  let seen = store.seen
  let pool = cinema.filter(movie => movie.id !== exclude && !seen.includes(movie.id))
  if (!pool.length) { seen = []; pool = cinema.filter(movie => movie.id !== exclude && movie.id !== store.practice?.id) }
  const target = pool[Math.floor(Math.random() * pool.length)]
  return { ...store, practice: newRound(target.id), seen: [...seen, target.id] }
}
export function ensurePractice(store, date) {
  return !store.practice || store.practice.id === dailyMovie(date).id ? nextPractice(store, date) : store
}
