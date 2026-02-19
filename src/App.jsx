import React, { useState, useEffect } from 'react'
import PlayerCard from './components/PlayerCard'
import GameModal from './components/GameModal'

const API_BASE = '/api'

async function fetchJsonOrThrow(url) {
  const res = await fetch(url)
  const contentType = res.headers.get('content-type') || ''
  const text = await res.text()

  if (!res.ok) {
    try {
      const parsed = JSON.parse(text)
      throw new Error(parsed.error || `Request failed (${res.status})`)
    } catch {
      throw new Error(`Request failed (${res.status})`)
    }
  }

  if (!contentType.includes('application/json')) {
    throw new Error('API returned non-JSON data. Ensure backend is running.')
  }

  try {
    return JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON returned by API.')
  }
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') return saved
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [query, setQuery] = useState('')
  const [player, setPlayer] = useState(null)
  const [games, setGames] = useState([])
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('favorites') || '[]') } catch { return [] }
  })
  const [selectedGame, setSelectedGame] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem('theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  async function search(usernameInput = query) {
    const rawUsername = typeof usernameInput === 'string' ? usernameInput : query
    const username = (rawUsername || '').trim()
    if (!username) return
    setLoading(true)
    setError(null)
    setPlayer(null)
    setGames([])
    try {
      const pjson = await fetchJsonOrThrow(`${API_BASE}/player/${encodeURIComponent(username)}/profile`)
      setPlayer(pjson)

      const gjson = await fetchJsonOrThrow(`${API_BASE}/player/${encodeURIComponent(username)}/games?count=20`)
      setGames(gjson)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function toggleFavorite(username) {
    setFavorites(prev => prev.includes(username) ? prev.filter(u => u !== username) : [...prev, username])
  }

  async function openFavorite(user) {
    setQuery(user)
    await search(user)
  }

  function removeFavorite(user) {
    setFavorites(prev => prev.filter(f => f !== user))
  }

  function onSearchKeyDown(e) {
    if (e.key === 'Enter') search()
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <div className="eyebrow">Performance Intelligence</div>
          <h1>Chess Growth Dashboard</h1>
          <p>Track form, replay games, and monitor rating momentum.</p>
        </div>
        <button className="theme-toggle" onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
      </header>

      <section className="search-panel">
        <label htmlFor="username-input">Search Chess.com username</label>
        <div className="search-row">
          <input
            id="username-input"
            value={query}
            placeholder="e.g. hikaru"
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onSearchKeyDown}
          />
          <button onClick={() => search()} disabled={loading}>
            {loading ? 'Loading...' : 'Analyze'}
          </button>
        </div>
      </section>

      <section className="favorites-panel">
        <div className="favorites-title">Favorites</div>
        {favorites.length === 0 && <div className="empty-favorites">Pin players for one-click analysis.</div>}
        {favorites.length > 0 && (
          <div className="favorites-grid">
            {favorites.map(u => (
              <div key={u} className="favorite-chip">
                <button className="favorite-open" onClick={() => openFavorite(u)}>{u}</button>
                <button className="favorite-remove" onClick={() => removeFavorite(u)} aria-label={`Remove ${u}`}>×</button>
              </div>
            ))}
          </div>
        )}
      </section>

      {error && <div className="status error">{error}</div>}
      {loading && <div className="status">Fetching player profile and latest games...</div>}

      {player ? (
        <PlayerCard
          player={player}
          games={games}
          onToggleFav={() => toggleFavorite(player.username)}
          onOpenGame={setSelectedGame}
          isFavorite={favorites.includes(player.username)}
        />
      ) : (
        !loading && <section className="empty-state">Search a username to load insights, recent outcomes, and move replay.</section>
      )}

      {selectedGame && <GameModal game={selectedGame} onClose={() => setSelectedGame(null)} />}

      <footer className="app-footer">
        <small>Data: Chess.com public API</small>
      </footer>
    </div>
  )
}
