import React from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

function summarizeGames(games, username) {
  let wins = 0, losses = 0, draws = 0
  const ratings = []
  const opponentRatings = []

  const drawResults = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'])
  const lossResults = new Set(['checkmated', 'timeout', 'resigned', 'lose', 'abandoned'])

  games.forEach(g => {
    const isWhite = g.white && g.white.username && g.white.username.toLowerCase() === username.toLowerCase()
    const playerObj = isWhite ? g.white : g.black
    const opponentObj = isWhite ? g.black : g.white
    const result = playerObj ? playerObj.result : null

    if (result === 'win') wins += 1
    else if (lossResults.has(result)) losses += 1
    else if (drawResults.has(result)) draws += 1
    else draws++

    ratings.push({ rating: playerObj ? playerObj.rating : null, time: g.end_time })
    if (opponentObj && opponentObj.rating) opponentRatings.push(opponentObj.rating)
  })

  const total = games.length || 1
  const winRate = Math.round((wins / total) * 100)
  const currentRating = ratings[0]?.rating || null
  const oldestRating = ratings[ratings.length - 1]?.rating || null
  const ratingDelta = currentRating && oldestRating ? currentRating - oldestRating : null
  const avgOpponent = opponentRatings.length
    ? Math.round(opponentRatings.reduce((sum, rating) => sum + rating, 0) / opponentRatings.length)
    : null

  return { wins, losses, draws, ratings, winRate, ratingDelta, avgOpponent, currentRating }
}

function resultClass(result) {
  if (result === 'win') return 'win'
  if (['checkmated', 'timeout', 'resigned', 'lose', 'abandoned'].includes(result)) return 'loss'
  return 'draw'
}

export default function PlayerCard({ player, games, onToggleFav, onOpenGame, isFavorite }) {
  const username = player.username
  const summary = summarizeGames(games, username)

  const recentRatings = summary.ratings.slice(0, 20).reverse()
  const labels = recentRatings.map(r => (r.time ? new Date(r.time * 1000).toLocaleDateString() : ''))
  const data = {
    labels,
    datasets: [
      {
        label: 'Rating Trend',
        data: recentRatings.map(r => r.rating || null),
        fill: true,
        borderColor: 'rgb(53, 160, 255)',
        backgroundColor: 'rgba(53, 160, 255, 0.12)',
        tension: 0.24,
        pointRadius: 2
      }
    ]
  }
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: false }
    }
  }

  return (
    <div className="player-card">
      <div className="player-header">
        <img src={player.avatar || '/default-avatar.svg'} alt="avatar" />
        <div className="player-title">
          <h2>{player.username}</h2>
          <div className="player-meta">
            {player.name || 'Unknown'} · Joined {player.joined ? new Date(player.joined * 1000).toLocaleDateString() : 'n/a'}
          </div>
        </div>
        <div className="fav-actions">
          <button className="favorite-toggle" onClick={onToggleFav}>{isFavorite ? '★ Favorited' : '☆ Add Favorite'}</button>
        </div>
      </div>

      <div className="insight-grid">
        <div className="insight-card">
          <span>Current Rating</span>
          <strong>{summary.currentRating ?? 'n/a'}</strong>
        </div>
        <div className="insight-card">
          <span>Win Rate (20 games)</span>
          <strong>{games.length ? `${summary.winRate}%` : 'n/a'}</strong>
        </div>
        <div className="insight-card">
          <span>Rating Delta</span>
          <strong>{summary.ratingDelta === null ? 'n/a' : `${summary.ratingDelta > 0 ? '+' : ''}${summary.ratingDelta}`}</strong>
        </div>
        <div className="insight-card">
          <span>Avg Opponent</span>
          <strong>{summary.avgOpponent ?? 'n/a'}</strong>
        </div>
      </div>

      <div className="summary-bar">
        Last {games.length} games: <b>{summary.wins}W</b> / <b>{summary.losses}L</b> / <b>{summary.draws}D</b>
      </div>

      <div className="chart-card">
        <h3>Rating Momentum</h3>
        <div className="chart">
          <Line data={data} options={chartOptions} />
        </div>
      </div>

      <div className="games-list">
        <h3>Recent Games</h3>
        {games.length === 0 && <div className="muted">No recent games available.</div>}
        <ul className="games-ul">
          {games.map((g, i) => {
            const isWhite = g.white && g.white.username && g.white.username.toLowerCase() === username.toLowerCase()
            const opponent = isWhite ? g.black : g.white
            const result = isWhite ? (g.white ? g.white.result : '') : (g.black ? g.black.result : '')
            const date = g.end_time ? new Date(g.end_time * 1000).toLocaleDateString() : ''
            return (
              <li key={i} onClick={() => onOpenGame(g)} className="game-item">
                <div className="game-row">
                  <div className="game-left">
                    <div className="opponent">{opponent?.username || 'Unknown'}</div>
                    <div className="game-meta-row">{g.time_class || 'n/a'} · {date}</div>
                  </div>
                  <div className="game-right">
                    <span className={`result-pill ${resultClass(result)}`}>{result || 'unknown'}</span>
                    <span className="opp-rating">{opponent?.rating ? `Opp ${opponent.rating}` : 'Opp n/a'}</span>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
