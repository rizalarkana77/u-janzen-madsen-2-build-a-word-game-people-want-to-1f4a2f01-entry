import { createGame, playWord, render } from './game.js';
const g = createGame();
const input = document.querySelector('#word');
const fb = document.querySelector('#feedback');
render(g, document);
document.querySelector('#go').addEventListener('click', () => {
  const r = playWord(g, input.value);
  fb.textContent = r.reason;
  fb.className = r.ok ? 'ok' : 'bad';
  input.value = '';
  render(g, document);
});
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('#go').click(); });
