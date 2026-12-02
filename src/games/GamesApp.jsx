import { useEffect, useRef, useState } from 'react'
import LogoMark from '../components/LogoMark'
import { cinema } from './movies'
import { indiaDate, searchSuggestions, shareText, statsFor, step } from './engine'
import { dailyMovie, ensureDaily, ensurePractice, GAME_STORE_KEY, loadStore, nextPractice } from './store'
import './games.css'

const MOVIE_PATH = '/games/cinema-peru-cheppu'

function initialTheme() {
  try { const saved = localStorage.getItem('awba-theme'); if (['light', 'dark'].includes(saved)) return saved } catch {}
  return 'light'
}

function MovieSearch({ round, onGuess }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef(null)
  const matches = searchSuggestions(query, cinema, round.history.map(item => item.id))
  const visible = open && matches.length > 0
  function select(movie) { setQuery(movie.name); setOpen(false); setActive(-1); input.current?.focus() }
  function keyDown(event) {
    if (event.key === 'Escape') { setOpen(false); setActive(-1) }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!matches.length) return
      setOpen(true)
      setActive(current => current < 0 ? event.key === 'ArrowDown' ? 0 : matches.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
    }
    if (event.key === 'Enter' && visible && active >= 0) { event.preventDefault(); select(matches[active]) }
  }
  return <form className="ag-guess-form" noValidate onSubmit={event => { event.preventDefault(); setOpen(false); onGuess(query) }}>
    <div className="ag-search">
      <input ref={input} id="movie-answer" aria-label="Movie title" value={query} onChange={event => { setQuery(event.target.value); setOpen(true); setActive(-1) }} onFocus={() => { if (query.trim()) setOpen(true) }} onBlur={() => { setOpen(false); setActive(-1) }} onKeyDown={keyDown} role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls="movie-suggestions" aria-activedescendant={visible && active >= 0 ? `movie-option-${active}` : undefined} placeholder="Movie name" autoComplete="off" autoCapitalize="off" spellCheck={false} />
      <ul className="ag-suggestions" id="movie-suggestions" role="listbox" aria-label="Matching movies" hidden={!visible}>
        {visible && matches.map((movie, index) => <li key={movie.id} id={`movie-option-${index}`} role="option" aria-selected={active === index} onPointerDown={event => event.preventDefault()} onClick={() => select(movie)}>{movie.name}</li>)}
      </ul>
    </div>
    <button className="ag-button" type="submit">Guess</button>
  </form>
}

function GameCatalog() {
  return <main className="ag-catalog" id="game-content">
    <div className="ag-home-intro"><p className="ag-eyebrow">A LITTLE PLAY. A LITTLE TELUGU.</p><h1>Pick a game.<br /><span>Take a break.</span></h1><p>For the love of cinema, cricket, and a good guess.</p></div>
    <section className="ag-game-grid" aria-label="Game catalog">
      <a className="ag-game-card ag-cinema-card" href={MOVIE_PATH} aria-label="Play Cinema Peru Cheppu">
        <div className="ag-card-top"><span className="ag-category">CINEMA</span><span className="ag-badge">Ready to play</span></div>
        <div className="ag-card-symbol" aria-hidden="true"><svg viewBox="0 0 100 80"><rect x="17" y="29" width="67" height="39" rx="5" /><path d="m17 29-3-12 64-13 3 13Z" /><path d="m26 14 9 9m9-13 9 9m10-13 9 9M44 41l17 9-17 9Z" /></svg></div>
        <h2>Cinema Peru Cheppu<span>.</span></h2><p>One Telugu movie. Five clues.<br />How soon can you name it?</p><span className="ag-card-action">Play now</span>
      </a>
      <article className="ag-game-card ag-cricket-card" aria-label="Player Evaru, coming soon">
        <div className="ag-card-top"><span className="ag-category">CRICKET</span><span className="ag-badge">Coming soon</span></div>
        <div className="ag-card-symbol" aria-hidden="true"><svg viewBox="0 0 100 80"><path d="m45 9 7 4-11 20-7-4Z" /><path d="m34 28 9 5-21 37-9-5Z" /><circle cx="70" cy="54" r="14" /><path d="M65 42q13 12 8 25" /></svg></div>
        <h2>Player Evaru<span>?</span></h2><p>The clues are warming up.<br />Cricket’s turn is coming.</p><span className="ag-card-soon">In the nets</span>
      </article>
    </section>
    <p className="ag-home-note">Open a game. Make a guess. No account needed.</p>
  </main>
}

export default function GamesApp({ movie = false }) {
  const [theme, setTheme] = useState(initialTheme)
  const [today, setToday] = useState(indiaDate)
  const [mode, setMode] = useState(() => location.hash === '#practice' ? 'practice' : 'daily')
  const [store, setStore] = useState(() => {
    let state = ensureDaily(loadStore(), indiaDate())
    return location.hash === '#practice' ? ensurePractice(state, indiaDate()) : state
  })
  const [message, setMessage] = useState('')
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [modal, setModal] = useState(null)
  const [shareValue, setShareValue] = useState('')
  const dialog = useRef(null)
  const resultPanel = useRef(null)
  const round = mode === 'daily' ? store.daily[today] : store.practice
  const target = cinema.find(item => item.id === round?.id)
  const used = round?.history.length ?? 0
  const done = round?.status !== 'playing'

  useEffect(() => {
    document.body.dataset.awbaGames = ''
    document.title = movie ? 'Cinema Peru Cheppu — Awba' : 'Awba — Telugu games for your next break'
    document.querySelector('meta[name="description"]')?.setAttribute('content', movie ? 'Guess the Telugu movie in five clues. Play the daily puzzle or keep going in practice mode.' : 'A little cinema, cricket, and friendly competition. Play free Telugu guessing games on Awba.')
    return () => { delete document.body.dataset.awbaGames }
  }, [movie])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141513' : '#fafafa')
    try { localStorage.setItem('awba-theme', theme) } catch {}
  }, [theme])
  useEffect(() => {
    try { localStorage.setItem(GAME_STORE_KEY, JSON.stringify(store)); setStorageAvailable(true) } catch { setStorageAvailable(false) }
  }, [store])
  useEffect(() => {
    function refreshDate() {
      const date = indiaDate()
      if (date === today) return
      setToday(date)
      setStore(current => {
        const next = ensureDaily(current, date)
        return mode === 'practice' ? ensurePractice(next, date) : next
      })
      setMessage('A new daily movie is ready.')
    }
    const interval = setInterval(refreshDate, 30000)
    document.addEventListener('visibilitychange', refreshDate)
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', refreshDate) }
  }, [today, mode])
  useEffect(() => {
    function onHash() { if (['#daily', '#practice'].includes(location.hash)) changeMode(location.hash.slice(1), false) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [today])
  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal()
    if (!modal && dialog.current?.open) dialog.current?.close()
  }, [modal])

  function changeMode(next, updateUrl = true) {
    if (next === 'practice') setStore(current => ensurePractice(current, today))
    setMode(next); setMessage('')
    if (updateUrl) history.replaceState(null, '', `${MOVIE_PATH}#${next}`)
  }
  function act(action) {
    const date = indiaDate()
    if (date !== today) {
      setStore(current => mode === 'practice' ? ensurePractice(ensureDaily(current, date), date) : ensureDaily(current, date))
      setToday(date); setMessage('A new daily movie is ready. Try this one.'); return
    }
    if (action.type === 'guess' && !action.value.trim()) { setMessage('Type a movie title first. No clue used.'); return }
    const result = step(round, action, cinema)
    if (result.error) { setMessage(result.error); return }
    setStore(current => mode === 'daily' ? { ...current, daily: { ...current.daily, [today]: result.round } } : { ...current, practice: result.round })
    setMessage(action.type === 'guess' && result.round.status === 'playing' ? 'Not that one. Here’s another clue.' : '')
    if (result.round.status !== 'playing') requestAnimationFrame(() => resultPanel.current?.focus({ preventScroll: true }))
  }
  function next() { setStore(current => nextPractice(current, today)); setMode('practice'); setMessage(''); history.replaceState(null, '', `${MOVIE_PATH}#practice`) }
  async function share() {
    const text = shareText('Cinema Peru Cheppu', round, mode, today, location.origin + MOVIE_PATH)
    if (navigator.share) {
      try { await navigator.share({ title: 'Cinema Peru Cheppu', text }); return } catch (error) { if (error.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(text); setMessage('Result copied. Share it with your movie gang!') } catch { setShareValue(text); setModal('share') }
  }
  const stats = statsFor(store.daily, today)
  const dateLabel = new Date(today + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

  return <div className="awba-games" data-theme={theme}>
    <a className="ag-skip" href="#game-content">Skip to content</a>
    <header className="ag-header"><a className="ag-brand" href="/" aria-label="Awba games home"><LogoMark />awba<span> / games</span></a><div className="ag-header-actions">{movie && <a className="ag-all-games" href="/">All games</a>}<button className="ag-theme" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>{theme === 'dark' ? 'Light' : 'Dark'}</button>{movie && <button className="ag-help" aria-label="How to play" onClick={() => setModal('help')}>?</button>}</div></header>
    {!movie ? <GameCatalog /> : <main className="ag-movie-main" id="game-content">
      <section className="ag-ticket" aria-label="Cinema Peru Cheppu game">
        <div className="ag-ticket-intro"><p className="ag-eyebrow">TELUGU MOVIE GAME</p><h1>Cinema <br />peru <br />cheppu.</h1><p>Guess the movie in five clues.</p></div>
        <div className="ag-play-panel"><div className="ag-panel-top"><div className="ag-modes" role="group" aria-label="Game mode"><button aria-pressed={mode === 'daily'} onClick={() => changeMode('daily')}>Daily</button><button aria-pressed={mode === 'practice'} onClick={() => changeMode('practice')}>Practice</button></div><span className="ag-date">{mode === 'daily' ? dateLabel : 'Play anytime'}</span></div>
          {!storageAvailable && <p className="ag-storage">Progress can’t be saved in this browser. You can still play.</p>}
          {!done && target ? <div className="ag-play-body"><div className="ag-clue-heading"><span>CLUE {String(used + 1).padStart(2, '0')} / 05</span><span>{100 - used * 20} points</span></div><div className="ag-progress" aria-label={`${used + 1} of 5 clues revealed`}>{[0, 1, 2, 3, 4].map(index => <span key={index} className={index <= used ? 'open' : ''} />)}</div><p className="ag-clue" aria-live="polite">{target.clues[used]}</p><MovieSearch key={`${mode}-${today}-${round.id}-${used}`} round={round} onGuess={value => act({ type: 'guess', value })} /><div className="ag-guess-actions"><button onClick={() => act({ type: 'skip' })}>{used === 4 ? 'Reveal the movie' : 'Another clue'}</button>{used > 0 && <button onClick={() => setModal('clues')}>Earlier clues</button>}</div><p className="ag-message" role="status">{message}</p></div> : target && <section className="ag-result" ref={resultPanel} tabIndex="-1" aria-label="Round result"><p className="ag-result-label">{round.status === 'won' ? 'THAT’S THE ONE.' : 'ROLL THE END CREDITS.'}</p><h2>{target.name}</h2><p lang="te">{target.telugu}</p><p>{target.detail}</p><strong className="ag-result-score">{round.score}<small> / 100</small></strong><p aria-label={round.status === 'won' ? `Solved in ${used} clues` : 'Round finished'}>{round.history.map(item => item.correct ? '🟩' : item.type === 'skip' ? '⬜' : '🟥').join('')}</p><div className="ag-result-actions"><button className="ag-secondary" onClick={share}>Share result</button><button className="ag-button" onClick={next}>{mode === 'daily' ? 'Play practice' : 'Next movie'}</button></div><button className="ag-review" onClick={() => setModal('clues')}>See all clues</button><p className="ag-message" role="status">{message}</p></section>}
        </div>
      </section><div className="ag-under-game"><button onClick={() => setModal('stats')}>Your daily stats</button><span>Free to play. No login needed.</span></div>
    </main>}
    <footer className="ag-footer"><a href="/">awba</a><p>A little Telugu. A little play.</p></footer>
    <dialog className="ag-dialog" ref={dialog} aria-labelledby="ag-dialog-title" onCancel={() => setModal(null)} onClick={event => { if (event.target !== event.currentTarget) return; const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setModal(null) }}>
      {modal === 'help' && <><h2 id="ag-dialog-title">Five clues. One movie.</h2><p>Read the clue, search for a movie title, and make your guess.</p><ol><li>A wrong guess or “Another clue” reveals the next hint.</li><li>Solve on clues 1–5 for 100, 80, 60, 40 or 20 points.</li><li>After clue five, a wrong guess or reveal finishes the round.</li></ol><p>Suggestions appear only after typing, with up to five matches. Unknown titles and repeated guesses don’t cost a clue.</p><p>Daily gives everyone the same movie and resets at midnight IST. Practice lets you play more rounds.</p><p className="ag-fine-print">The starter collection has {cinema.length} movies; daily answers rotate. Clues are in English, with common aliases and Telugu titles accepted.</p></>}
      {modal === 'stats' && <><h2 id="ag-dialog-title">Your daily record.</h2><div className="ag-stats-grid"><div><strong>{stats.played}</strong><span>Played</span></div><div><strong>{stats.rate}%</strong><span>Win rate</span></div><div><strong>{stats.streak}</strong><span>Day streak</span></div></div><p>Saved on this browser. Practice doesn’t affect your daily streak. Clearing browser data resets your record.</p></>}
      {modal === 'clues' && target && <><h2 id="ag-dialog-title">The story so far.</h2><ol>{target.clues.slice(0, done ? 5 : used).map(clue => <li key={clue}>{clue}</li>)}</ol></>}
      {modal === 'share' && <><h2 id="ag-dialog-title">Send it to the gang.</h2><p>Copy this result to share. The answer stays secret.</p><textarea readOnly value={shareValue} aria-label="Shareable result" onFocus={event => event.target.select()} /></>}
      <button className="ag-button ag-close" onClick={() => setModal(null)}>Back to the game</button>
    </dialog>
  </div>
}
