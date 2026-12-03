import { WORDS, RARE, TARGETS } from './words.js';
export function createGame() {
  // Chain starts from APPLE; five rounds, targets A E O I R.
  return { chain: ['apple'], round: 0, score: 0, over: false, last: '' };
}
export function scoreWord(w) {
  let s = w.length;
  for (const ch of w) if (RARE[ch]) s += RARE[ch];
  return s;
}
export function playWord(g, raw) {
  const w = String(raw).toLowerCase().trim();
  if (g.over) return { ok: false, reason: 'Game over' };
  if (!w) return { ok: false, reason: 'Type a word first' };
  if (!WORDS.includes(w)) return { ok: false, reason: w + ' is not in the dictionary' };
  const prev = g.chain[g.chain.length - 1];
  if (w[0] !== prev[prev.length - 1]) return { ok: false, reason: 'Must start with ' + prev[prev.length - 1].toUpperCase() };
  const target = TARGETS[g.round];
  if (!w.includes(target)) return { ok: false, reason: 'Must contain target letter ' + target.toUpperCase() };
  if (g.chain.includes(w)) return { ok: false, reason: 'Already used' };
  const gained = scoreWord(w);
  g.chain.push(w);
  g.score += gained;
  g.last = w;
  g.round += 1;
  if (g.round >= 5) g.over = true;
  return { ok: true, reason: '+' + gained + ' points', gained };
}
export function render(g, doc) {
  const target = TARGETS[Math.min(g.round, 4)];
  doc.querySelector('#round').textContent = g.over ? 'Game complete' : 'Round ' + (g.round + 1) + ' of 5 - target letter: ' + target.toUpperCase();
  doc.querySelector('#chain').textContent = g.chain.join(' -> ');
  doc.querySelector('#score').textContent = 'Score: ' + g.score;
  if (g.over) doc.querySelector('#result').textContent = 'Final score: ' + g.score + '. Chain: ' + g.chain.join(', ');
}
