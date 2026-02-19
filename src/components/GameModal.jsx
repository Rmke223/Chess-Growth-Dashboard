import React, { useState, useEffect } from 'react'
import { Chess } from 'chess.js'

function PieceIcon({ piece }) {
  if (!piece) return null
  const isWhite = piece.color === 'w'
  const fill = isWhite ? 'var(--piece-light-fill)' : 'var(--piece-dark-fill)'
  const stroke = isWhite ? 'var(--piece-light-stroke)' : 'var(--piece-dark-stroke)'
  const common = { fill, stroke, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' }

  if (piece.type === 'p') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="26" r="12" {...common} />
        <path d="M32 82h36l-5-30c-1-8-7-14-13-14s-12 6-13 14z" {...common} />
      </svg>
    )
  }
  if (piece.type === 'r') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <rect x="28" y="18" width="10" height="12" {...common} />
        <rect x="45" y="18" width="10" height="12" {...common} />
        <rect x="62" y="18" width="10" height="12" {...common} />
        <rect x="30" y="30" width="40" height="18" rx="2" {...common} />
        <path d="M34 82h32l4-34H30z" {...common} />
      </svg>
    )
  }
  if (piece.type === 'n') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M31 82h36l-2-14-20-7 10-14-8-19-16 14 3 11-8 12z" {...common} />
        <circle cx="52" cy="40" r="2.8" fill={stroke} />
      </svg>
    )
  }
  if (piece.type === 'b') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <ellipse cx="50" cy="32" rx="13" ry="16" {...common} />
        <path d="M50 18v30" {...common} />
        <path d="M33 82h34l-5-22c-2-8-6-14-12-14s-10 6-12 14z" {...common} />
      </svg>
    )
  }
  if (piece.type === 'q') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="28" cy="24" r="5" {...common} />
        <circle cx="50" cy="18" r="5" {...common} />
        <circle cx="72" cy="24" r="5" {...common} />
        <path d="M28 30h44l-4 16H32z" {...common} />
        <path d="M32 82h36l6-30H26z" {...common} />
      </svg>
    )
  }
  if (piece.type === 'k') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 14v18M41 23h18" {...common} />
        <path d="M35 40h30l-4 14H39z" {...common} />
        <path d="M33 82h34l5-28H28z" {...common} />
      </svg>
    )
  }

  return null
}

function Board({ fen }) {
  // Instead we'll parse FEN manually to matrix
  const rows = fen.split(' ')[0].split('/')
  const cells = []
  rows.forEach(rank => {
    for (const ch of rank) {
      if (/[1-8]/.test(ch)) {
        const n = parseInt(ch, 10)
        for (let i = 0; i < n; i++) cells.push(null)
      } else {
        const isUpper = ch === ch.toUpperCase()
        const type = ch.toLowerCase()
        const color = isUpper ? 'w' : 'b'
        cells.push({ type, color })
      }
    }
  })

  return (
    <div className="board">
      {cells.map((p, i) => (
        <div key={i} className={`square ${(Math.floor(i/8) + i) % 2 === 0 ? 'light' : 'dark'}`}>
          <div className="piece">{p ? <PieceIcon piece={p} /> : null}</div>
        </div>
      ))}
    </div>
  )
}

export default function GameModal({ game, onClose }) {
  const [moves, setMoves] = useState([])
  const [curIndex, setCurIndex] = useState(0)
  const [fen, setFen] = useState(game.fen || '8/8/8/8/8/8/8/8 w - - 0 1')

  useEffect(() => {
    const pgn = game.pgn || ''
    const parts = pgn.split('\n\n')
    const body = parts.slice(1).join('\n\n')
    const tokens = body.replace(/\{[^}]*\}/g, '').replace(/\d+\./g, '').replace(/\r|\n/g, ' ').trim().split(/\s+/)
    const clean = tokens.filter(
      t =>
        t &&
        !t.includes('(') &&
        !t.includes(')') &&
        t !== '1-0' &&
        t !== '0-1' &&
        t !== '1/2-1/2' &&
        t !== '*'
    )
    setMoves(clean)
    setCurIndex(0)
    setFen(game.fen || '8/8/8/8/8/8/8/8 w - - 0 1')
  }, [game])

  useEffect(() => {
    const chess = new Chess()
    for (let i = 0; i < curIndex; i++) {
      try { chess.move(moves[i]) } catch (e) { /* ignore illegal move tokens like result markers */ }
    }
    setFen(chess.fen())
  }, [curIndex, moves])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const progress = moves.length ? Math.round((curIndex / moves.length) * 100) : 0

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="gm-head">
          <div>
            <h3>{game.white?.username} vs {game.black?.username}</h3>
            <div className="meta">Time class: {game.time_class} · Rated: {game.rated ? 'Yes' : 'No'}</div>
          </div>
          <button className="close" onClick={onClose}>Close</button>
        </div>

        <div className="gm-progress">
          <div className="gm-progress-bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="modal-grid">
          <div className="left">
            <Board fen={fen} />

            <div className="gm-controls">
              <button onClick={() => setCurIndex(0)}>Start</button>
              <button onClick={() => setCurIndex(i => Math.max(0, i - 1))}>◀</button>
              <span>Move {curIndex} / {moves.length}</span>
              <button onClick={() => setCurIndex(i => Math.min(moves.length, i + 1))}>▶</button>
              <button onClick={() => setCurIndex(moves.length)}>End</button>
            </div>
          </div>

          <div className="right">
            <h4>Move Timeline</h4>
            <div className="moves-list">
              {moves.map((m, i) => (
                <div key={i} className={`move ${i === curIndex - 1 ? 'active' : ''}`} onClick={() => setCurIndex(i + 1)}>
                  <span className="index">{i + 1}.</span> {m}
                </div>
              ))}
            </div>

            <h4>PGN</h4>
            <pre className="pgn">{game.pgn}</pre>
          </div>
        </div>
      </div>
    </div>
  )
}
