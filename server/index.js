const express = require('express')
const fetch = require('node-fetch')
const cors = require('cors')
const path = require('path')

const app = express()
app.use(cors())
app.use(express.json())

const CHESS_API = 'https://api.chess.com/pub'

// Simple cache to avoid hammering chess.com during development
const simpleCache = new Map()
function cache(key, value, ttl = 30) {
  const expires = Date.now() + ttl * 1000
  simpleCache.set(key, { value, expires })
}
function getCache(key) {
  const r = simpleCache.get(key)
  if (!r) return null
  if (Date.now() > r.expires) {
    simpleCache.delete(key)
    return null
  }
  return r.value
}

app.get('/api/player/:username/profile', async (req, res) => {
  try {
    const username = req.params.username.toLowerCase()
    const cacheKey = `profile:${username}`
    const cached = getCache(cacheKey)
    if (cached) return res.json(cached)

    const r = await fetch(`${CHESS_API}/player/${encodeURIComponent(username)}`)
    if (r.status === 404) return res.status(404).json({ error: 'Player not found' })
    const data = await r.json()
    cache(cacheKey, data, 30)
    res.json(data)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// Return up to `count` recent games for the player (default 20)
app.get('/api/player/:username/games', async (req, res) => {
  try {
    const username = req.params.username.toLowerCase()
    const count = parseInt(req.query.count || '20', 10)
    const cacheKey = `games:${username}:${count}`
    const cached = getCache(cacheKey)
    if (cached) return res.json(cached)

    // Get archives list
    const archivesRes = await fetch(`${CHESS_API}/player/${encodeURIComponent(username)}/games/archives`)
    if (archivesRes.status === 404) return res.status(404).json({ error: 'Player or archives not found' })
    const archivesJson = await archivesRes.json()
    const archives = archivesJson.archives || []

    // Fetch most recent archives until we gather enough games
    const games = []
    for (let i = archives.length - 1; i >= 0 && games.length < count; i--) {
      const url = archives[i]
      const gres = await fetch(url)
      const gjson = await gres.json()
      if (Array.isArray(gjson.games)) {
        // Prepend newer games first
        for (let j = gjson.games.length - 1; j >= 0 && games.length < count; j--) {
          games.push(gjson.games[j])
        }
      }
    }

    // Simplify the games to essential fields to send to client
    const simple = games.map(game => ({
      url: game.url,
      pgn: game.pgn,
      time_control: game.time_control,
      end_time: game.end_time,
      time_class: game.time_class,
      rated: game.rated,
      fen: game.fen,
      white: game.white,
      black: game.black,
      white_result: game.white ? game.white.result : null,
      black_result: game.black ? game.black.result : null
    }))

    cache(cacheKey, simple, 30)
    res.json(simple)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// Serve static frontend in production (if built)
app.use(express.static(path.join(__dirname, '..', 'dist')))
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'))
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`Server listening on ${PORT}`))
