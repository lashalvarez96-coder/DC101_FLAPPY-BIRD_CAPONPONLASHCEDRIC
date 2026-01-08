/*
Minimal Flappy Bird - Canvas version

This file is intentionally short and commented for learning:
- Tweak the constants below to balance difficulty.
- Try exposing functions via the `window.game` object and test changes from the console.
- Exercise: Add sprites, sounds, or a pause button as a feature branch.
*/

// === DOM elements ===
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = document.getElementById('ui');
const startBtn = document.getElementById('startBtn');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const messageEl = document.getElementById('message');

// Enable/disable debug helpers for students
const DEBUG = true;

// Game constants
const W = (canvas.width = 400);
const H = (canvas.height = 600);
const GRAVITY = 1400; // px / s^2
const FLAP_V = -420; // impulse velocity (px/s)
const PIPE_SPEED = 200; // px/s
const PIPE_GAP = 150;
const PIPE_WIDTH = 70;
let spawnTimer = 0;
let spawnInterval = 1400; // ms

let lastTime = 0;
let dt = 0;
let state = 'menu'; // 'menu' | 'playing' | 'over'

const bird = {
  x: 100,
  y: H / 2,
  vx: 0,
  vy: 0,
  w: 34,
  h: 24,
  rotation: 0,
  alive: true,
};

let pipes = [];
let score = 0;
let best = parseInt(localStorage.getItem('flappy_best') || '0', 10);

function reset() {
  bird.y = H / 2;
  bird.vy = 0;
  bird.rotation = 0;
  pipes = [];
  score = 0;
  spawnTimer = 0;
  state = 'menu';
  updateUI();
  showUI('Click / Space to start');
}

function spawnPipe() {
  const top = Math.floor(Math.random() * (H - PIPE_GAP - 160)) + 40;
  pipes.push({ x: W + 10, top: top, bottom: top + PIPE_GAP, w: PIPE_WIDTH, passed: false });
}

function flap() {
  bird.vy = FLAP_V;
}

function pointInRect(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}

function rectsIntersect(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function update(dtSec) {
  if (state === 'playing') {
    // bird physics
    bird.vy += GRAVITY * dtSec;
    bird.y += bird.vy * dtSec;
    bird.rotation = Math.max(-0.6, Math.min(0.8, bird.vy / 400));

    // spawn pipes
    spawnTimer += dtSec * 1000;
    if (spawnTimer >= spawnInterval) {
      spawnTimer = 0;
      spawnPipe();
    }

    // update pipes
    for (let i = pipes.length - 1; i >= 0; i--) {
      const p = pipes[i];
      p.x -= PIPE_SPEED * dtSec;

      // score
      if (!p.passed && p.x + p.w < bird.x) {
        p.passed = true;
        score++;
        updateUI();
        // small visual message
        messageEl.textContent = 'Nice! +1';
        setTimeout(() => (messageEl.textContent = ''), 600);
      }

      // remove offscreen
      if (p.x + p.w < -50) pipes.splice(i, 1);

      // collisions
      if (
        rectsIntersect(bird.x - bird.w / 2, bird.y - bird.h / 2, bird.w, bird.h, p.x, 0, p.w, p.top) ||
        rectsIntersect(bird.x - bird.w / 2, bird.y - bird.h / 2, bird.w, bird.h, p.x, p.bottom, p.w, H - p.bottom)
      ) {
        state = 'over';
        bird.alive = false;
        if (score > best) {
          best = score;
          localStorage.setItem('flappy_best', String(best));
        }
        updateUI();
        showUI('Game Over — Click to restart');
      }
    }

    // ground / ceiling
    if (bird.y + bird.h / 2 >= H || bird.y - bird.h / 2 <= 0) {
      state = 'over';
      bird.alive = false;
      if (score > best) {
        best = score;
        localStorage.setItem('flappy_best', String(best));
      }
      updateUI();
      showUI('Game Over — Click to restart');
    }
  }
}

function draw() {
  // background
  ctx.clearRect(0, 0, W, H);
  // sky gradient
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#70c5ce');
  g.addColorStop(1, '#8ed9db');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // pipes
  ctx.fillStyle = '#2ecc71';
  for (const p of pipes) {
    // top
    ctx.fillRect(p.x, 0, p.w, p.top);
    // bottom
    ctx.fillRect(p.x, p.bottom, p.w, H - p.bottom);
    // draw pipe caps
    ctx.fillStyle = '#1e9b55';
    ctx.fillRect(p.x, p.top - 8, p.w, 8);
    ctx.fillRect(p.x, p.bottom, p.w, 8);
    ctx.fillStyle = '#2ecc71';
  }

  // bird
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);
  ctx.fillStyle = '#FFDD57';
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.w / 2, bird.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // eye
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(6, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.fillStyle = '#ff7f50';
  ctx.beginPath();
  ctx.moveTo(bird.w / 2, 0);
  ctx.lineTo(bird.w / 2 + 10, -4);
  ctx.lineTo(bird.w / 2 + 10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  dt = (ts - lastTime) / 1000;
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function updateUI() {
  scoreEl.textContent = String(score);
  bestEl.textContent = 'Best: ' + String(best);
}

function showUI(text = '') {
  ui.style.pointerEvents = 'auto';
  startBtn.style.display = state === 'menu' ? 'inline-block' : 'none';
  messageEl.textContent = text;
}

// inputs
function handleInput() {
  if (state === 'menu') {
    state = 'playing';
    ui.style.pointerEvents = 'none';
    startBtn.style.display = 'none';
    messageEl.textContent = '';
    flap();
  } else if (state === 'playing') {
    flap();
  } else if (state === 'over') {
    reset();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    handleInput();
  }
});

canvas.addEventListener('mousedown', handleInput);
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  handleInput();
});
startBtn.addEventListener('click', handleInput);

// expose a small debug API for learning and experimentation
if (typeof window !== 'undefined' && DEBUG) {
  window.game = {
    reset,
    flap,
    spawnPipe,
    get state() { return state; },
    get score() { return score; },
    get best() { return best; },
    constants: { W, H, GRAVITY, FLAP_V, PIPE_SPEED, PIPE_GAP, PIPE_WIDTH },
  };
}

// init
reset();
updateUI();
requestAnimationFrame(loop);