const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const panel = document.getElementById('panel');
const title = document.getElementById('title');
const subtitle = document.getElementById('subtitle');
const startButton = document.getElementById('start');

const W = canvas.width, H = canvas.height;
const groundY = 430;
const levelLength = 6200;
const speed = 330;

let state = 'menu';
let cameraX = 0;
let lastTime = 0;
let attempts = 1;
let progress = 0;

const player = { x: 170, y: groundY - 44, size: 44, vy: 0, rotation: 0, grounded: true };

const spikes = [
  [850, 1], [1200, 1], [1238, 1], [1660, 2], [2090, 1], [2370, 1],
  [2640, 2], [2980, 1], [3018, 1], [3370, 3], [3860, 1], [4210, 2],
  [4590, 1], [4628, 1], [5030, 1], [5360, 3], [5800, 1]
].map(([x, count]) => ({ x, count }));

const pads = [{x: 1970, y: groundY - 18}, {x: 3500, y: groundY - 18}, {x: 4700, y: groundY - 18}];

function reset() {
  cameraX = 0;
  player.x = 170;
  player.y = groundY - player.size;
  player.vy = 0;
  player.rotation = 0;
  player.grounded = true;
  progress = 0;
}

function startGame() {
  reset();
  state = 'playing';
  overlay.classList.add('hidden');
  attempts++;
}

function endGame(won = false) {
  state = 'ended';
  overlay.classList.remove('hidden');
  title.textContent = won ? 'LEVEL COMPLETE!' : 'CRASHED!';
  subtitle.textContent = won ? `Time: ${((Date.now() - runStart) / 1000).toFixed(2)} seconds` : `Attempt ${attempts}`;
  startButton.textContent = won ? 'PLAY AGAIN' : 'TRY AGAIN';
}

let runStart = 0;
startButton.addEventListener('click', () => { runStart = Date.now(); startGame(); });

function jump() {
  if (state !== 'playing') return;
  if (player.grounded) {
    player.vy = -760;
    player.grounded = false;
  }
}
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); jump(); }
  if (e.code === 'Enter' && state !== 'playing') { runStart = Date.now(); startGame(); }
});
canvas.addEventListener('pointerdown', jump);

function collisionSpike(s) {
  const sx = s.x - cameraX;
  for (let i = 0; i < s.count; i++) {
    const x = sx + i * 38;
    const left = x + 7, right = x + 31, top = groundY - 40;
    const px = player.x, py = player.y, ps = player.size;
    if (px + ps > left && px < right && py + ps > top + 8) return true;
  }
  return false;
}

function update(dt) {
  if (state !== 'playing') return;
  cameraX += speed * dt;
  progress = Math.min(1, cameraX / levelLength);

  player.vy += 2100 * dt;
  player.y += player.vy * dt;

  if (player.y + player.size >= groundY) {
    player.y = groundY - player.size;
    player.vy = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  if (player.grounded) player.rotation = 0;
  else player.rotation += 5.5 * dt;

  for (const pad of pads) {
    const px = pad.x - cameraX;
    if (player.grounded && player.x + player.size > px && player.x < px + 38) {
      player.vy = -820;
      player.grounded = false;
    }
  }

  if (spikes.some(collisionSpike)) endGame(false);
  if (player.y > H + 100) endGame(false);

  if (cameraX >= levelLength - 400) endGame(true);
}

function spike(x, count) {
  for (let i = 0; i < count; i++) {
    const sx = x - cameraX + i * 38;
    ctx.beginPath();
    ctx.moveTo(sx, groundY);
    ctx.lineTo(sx + 19, groundY - 44);
    ctx.lineTo(sx + 38, groundY);
    ctx.closePath();
    ctx.fillStyle = '#ff4b75';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawBackground(time) {
  const hue = 220 + Math.sin(time * 0.0005) * 18;
  ctx.fillStyle = `hsl(${hue} 62% 12%)`;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(95, 130, 255, .15)';
  ctx.lineWidth = 2;
  const grid = 60;
  const offset = -(cameraX * 0.35) % grid;
  for (let x = offset; x < W; x += grid) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 40; y < H; y += grid) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  ctx.fillStyle = '#172052';
  ctx.beginPath(); ctx.moveTo(0, groundY);
  for (let x = -60; x <= W + 60; x += 120) {
    const wx = x - (cameraX * 0.12 % 120);
    ctx.lineTo(wx, groundY - 90 - Math.abs(Math.sin((wx + cameraX) * 0.006)) * 70);
  }
  ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();
}

function draw(time) {
  drawBackground(time);

  ctx.fillStyle = '#171a3a';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#586be8';
  ctx.fillRect(0, groundY, W, 8);
  ctx.fillStyle = '#29346e';
  for (let x = -(cameraX % 48); x < W; x += 48) ctx.fillRect(x, groundY + 8, 44, 9);

  for (const s of spikes) spike(s.x, s.count);

  for (const pad of pads) {
    const x = pad.x - cameraX;
    ctx.fillStyle = '#43ffd0';
    ctx.fillRect(x, groundY - 9, 38, 9);
  }

  const portalX = levelLength - cameraX - 110;
  ctx.save();
  ctx.translate(portalX + 35, groundY - 85);
  ctx.rotate(time * 0.002);
  ctx.fillStyle = '#a54cff';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, 0, 38, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(player.x + player.size / 2, player.y + player.size / 2);
  ctx.rotate(player.grounded ? 0 : player.rotation);
  ctx.fillStyle = '#ffcc38';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.fillRect(-player.size / 2, -player.size / 2, player.size, player.size);
  ctx.strokeRect(-player.size / 2, -player.size / 2, player.size, player.size);
  ctx.fillStyle = '#20285d';
  ctx.fillRect(2, -14, 11, 11);
  ctx.restore();

  ctx.fillStyle = '#4ff0e6';
  ctx.fillRect(0, 0, W * progress, 8);
}

function loop(time) {
  const dt = Math.min((time - lastTime) / 1000 || 0, 0.032);
  lastTime = time;
  update(dt);
  draw(time);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
