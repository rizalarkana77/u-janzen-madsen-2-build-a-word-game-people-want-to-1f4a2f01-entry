// Chain Reaction Words — make.fun entrypoint.
// Copies game/ to the output dir, renders 3 staged screenshots deterministically
// from the game's own logic (loaded headless in a VM), writes dossier.json.
// Usage: node main.ts  (output dir: env MAKEFUN_OUTPUT_DIR, default /output)
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { createContext, runInContext } from 'node:vm';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const gameSrc = join(here, 'game');

function loadGameCode() {
  const strip = (file: string) =>
    readFileSync(join(gameSrc, 'src', file), 'utf8')
      .replace(/^import[\s\S]*?from\s+'[^']+';$/gm, '')
      .replace(/^export\s+/gm, '');
  const code = [strip('words.js'), strip('game.js')].join('\n');
  const ctx = createContext({ console });
  runInContext(code, ctx);
  return ctx as any;
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(width: number, height: number, rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0;
    Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(raw, y * (1 + width * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '..#..', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

type RGB = [number, number, number];

function renderShot(g: any, stage: string, W: number, H: number): Uint8Array {
  const rgb = new Uint8Array(W * H * 3);
  const bg: RGB = [16, 34, 46];
  const panel: RGB = [26, 52, 70];
  const gold: RGB = [255, 217, 61];
  const white: RGB = [232, 242, 248];
  const green: RGB = [123, 228, 149];
  const red: RGB = [255, 138, 138];
  const set = (x: number, y: number, c: RGB) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3; rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2];
  };
  const fillRect = (x0: number, y0: number, w: number, h: number, c: RGB) => {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y0 + h); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x0 + w); x++) set(x, y, c);
  };
  const drawText = (x: number, y: number, str: string, c: RGB, scale: number) => {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const glyph = FONT[ch] || FONT[' '];
      for (let gy = 0; gy < 7; gy++)
        for (let gx = 0; gx < 5; gx++)
          if (glyph[gy][gx] === '#') fillRect(cx + gx * scale, y + gy * scale, scale, scale, c);
      cx += 6 * scale;
    }
  };
  fillRect(0, 0, W, H, bg);
  drawText(60, 50, 'CHAIN REACTION WORDS', gold, 6);

  const game = g.createGame();
  if (stage === 'howto') {
    fillRect(60, 140, 1160, 220, panel);
    drawText(90, 170, 'HOW TO PLAY', white, 4);
    drawText(90, 220, 'TYPE A WORD THAT STARTS WITH THE LAST LETTER', white, 2);
    drawText(90, 250, 'OF THE PREVIOUS WORD AND CONTAINS THE TARGET', white, 2);
    drawText(90, 280, 'LETTER. SCORE IS LENGTH PLUS RARE BONUS.', white, 2);
    drawText(90, 320, 'FIVE ROUNDS. WORDS MUST BE IN THE DICTIONARY.', white, 2);
    drawText(60, 400, 'CHAIN: APPLE', white, 3);
    drawText(60, 450, 'ROUND 1 OF 5 TARGET: A', gold, 3);
    drawText(60, 500, 'SCORE: 0', white, 3);
  } else if (stage === 'play') {
    const r1 = g.playWord(game, 'eagle');
    drawText(60, 140, 'ROUND 2 OF 5 TARGET: E', gold, 4);
    drawText(60, 200, 'CHAIN: APPLE - EAGLE', white, 4);
    drawText(60, 260, 'FEEDBACK: ' + r1.reason, green, 3);
    drawText(60, 320, 'SCORE: ' + game.score, white, 4);
    drawText(60, 400, 'NEXT WORD MUST START WITH E', white, 3);
  } else {
    g.playWord(game, 'eagle'); g.playWord(game, 'elephant'); g.playWord(game, 'tiger'); g.playWord(game, 'river'); g.playWord(game, 'rocket');
    drawText(60, 140, 'GAME COMPLETE', green, 5);
    drawText(60, 210, 'FINAL SCORE: ' + game.score, gold, 5);
    drawText(60, 280, 'CHAIN: ' + game.chain.join(' - '), white, 3);
    drawText(60, 340, '5 ROUNDS FINISHED', white, 3);
  }
  return rgb;
}

function main() {
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) rmSync(join(outDir, entry), { recursive: true, force: true });
  cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
  const g = loadGameCode();
  const W = 1280, H = 640;
  const shotsDir = join(outDir, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });
  const shots = [
    { name: '01-howto.png', stage: 'howto' },
    { name: '02-play.png', stage: 'play' },
    { name: '03-result.png', stage: 'result' },
  ];
  for (const shot of shots) {
    const rgb = renderShot(g, shot.stage, W, H);
    writeFileSync(join(shotsDir, shot.name), encodePng(W, H, rgb));
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('Chain Reaction Words: wrote game/, 3 screenshots and dossier.json to ' + outDir);
}

main();
