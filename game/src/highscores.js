// The high-score table, kept in this browser's localStorage. A fresh cabinet starts with the
// harbour crew's scores to chase; storage that is off (a private window) keeps them for the visit.
import { BEST_KEY } from './config.js';

const CREW = [
  { name: 'KEEPER', score: 3000000 },
  { name: 'GULL', score: 2000000 },
  { name: 'SKIPPER', score: 1250000 },
  { name: 'DECKHAND', score: 750000 },
  { name: 'HERRING', score: 300000 },
];

export function loadHighScores() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? 'null');
    if (Array.isArray(saved) && saved.length === 5 && saved.every((e) => typeof e.name === 'string' && Number.isFinite(e.score))) return saved;
  } catch {
    // Unreadable or blocked storage: start from the crew's table.
  }
  return CREW.map((e) => ({ ...e }));
}

/** Insert a finished game's score; returns its rank (0-based) or null when it did not make the table. */
export function recordHighScore(table, score) {
  const rank = table.findIndex((e) => score > e.score);
  if (rank === -1) return null;
  table.splice(rank, 0, { name: 'YOU', score });
  table.length = 5;
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(table));
  } catch {
    // Storage off: the table lasts this visit only.
  }
  return rank;
}
