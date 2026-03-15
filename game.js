// Tokyo Driver Full Edition
// by Yugveer

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Resize canvas to window
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// ─── Constants ───────────────────────────────────────────────
const ROAD_WIDTH = 480;
const LANE_COUNT = 4;
const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT;
const PLAYER_WIDTH = 44;
const PLAYER_HEIGHT = 80;
const TRAFFIC_WIDTH = 42;
const TRAFFIC_HEIGHT = 76;
const STAR_RADIUS = 12;

// ─── Car Definitions ─────────────────────────────────────────
const CAR_DEFS = [
  {
    name: 'VIPER',
    color: '#ff3c3c',
    accentColor: '#ff8a80',
    glowColor: '#ff3c3c',
    windshield: 'rgba(0,229,255,0.6)',
    speedBonus: 0,      // base speed multiplier added to gameSpeed
    agilityBonus: 0,    // extra lane-snap factor
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    // visual style: sleek sports car (default)
    style: 'sports',
  },
  {
    name: 'SHOGUN',
    color: '#00e5ff',
    accentColor: '#80d8ff',
    glowColor: '#00e5ff',
    windshield: 'rgba(255,60,60,0.5)',
    speedBonus: 1.2,
    agilityBonus: -0.03,
    width: PLAYER_WIDTH + 4,
    height: PLAYER_HEIGHT + 6,
    // visual style: wide muscle car
    style: 'muscle',
  },
  {
    name: 'PHANTOM',
    color: '#ce93d8',
    accentColor: '#e040fb',
    glowColor: '#e040fb',
    windshield: 'rgba(255,255,100,0.45)',
    speedBonus: -0.5,
    agilityBonus: 0.06,
    width: PLAYER_WIDTH - 4,
    height: PLAYER_HEIGHT - 4,
    // visual style: narrow agile car
    style: 'agile',
  },
  {
    name: 'RONIN',
    color: '#ff9800',
    accentColor: '#ffcc02',
    glowColor: '#ff9800',
    windshield: 'rgba(255,200,0,0.4)',
    speedBonus: 0.7,
    agilityBonus: 0.02,
    width: PLAYER_WIDTH + 2,
    height: PLAYER_HEIGHT - 2,
    // visual style: tuner with rear spoiler
    style: 'tuner',
  },
];

let selectedCarIndex = 0;

// ─── Game State ───────────────────────────────────────────────
let state = 'title'; // 'title' | 'carselect' | 'playing' | 'gameover'
let score = 0;
let lives = 3;
let gameSpeed = 4;
let frameCount = 0;

// ─── Player ───────────────────────────────────────────────────
const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  width: PLAYER_WIDTH,
  height: PLAYER_HEIGHT,
  color: '#ff3c3c',
  glowColor: '#ff3c3c',
  windshield: 'rgba(0,229,255,0.6)',
  style: 'sports',
  speedBonus: 0,
  agilityBonus: 0,
  lane: 1,
  invincible: 0,
};

// ─── Collections ──────────────────────────────────────────────
let trafficCars = [];
let stars = [];
let particles = [];
let roadLines = [];
let buildings = [];
let bgStars = [];

// ─── Input ────────────────────────────────────────────────────
const keys = {};
window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup', e => { keys[e.key] = false; });

// ─── Road helpers ─────────────────────────────────────────────
function roadLeft() { return (canvas.width - ROAD_WIDTH) / 2; }
function laneCenter(lane) { return roadLeft() + lane * LANE_WIDTH + LANE_WIDTH / 2; }

// ─── Apply selected car to player ─────────────────────────────
function applyCarDef() {
  const def = CAR_DEFS[selectedCarIndex];
  player.color = def.color;
  player.glowColor = def.glowColor;
  player.windshield = def.windshield;
  player.style = def.style;
  player.width = def.width;
  player.height = def.height;
  player.speedBonus = def.speedBonus;
  player.agilityBonus = def.agilityBonus;
}

// ─── Initialise game ──────────────────────────────────────────
function initGame() {
  score = 0;
  lives = 3;
  gameSpeed = 4;
  frameCount = 0;
  trafficCars = [];
  stars = [];
  particles = [];

  applyCarDef();

  player.x = laneCenter(1);
  player.y = canvas.height - 160;
  player.vx = 0;
  player.vy = 0;
  player.invincible = 0;

  // Road lines
  roadLines = [];
  for (let i = 0; i < 20; i++) {
    roadLines.push({ y: i * 80 });
  }

  // Background buildings
  buildings = [];
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? 'left' : 'right';
    buildings.push({
      side,
      x: side === 'left'
        ? Math.random() * (roadLeft() - 20)
        : roadLeft() + ROAD_WIDTH + Math.random() * (canvas.width - roadLeft() - ROAD_WIDTH - 20),
      y: Math.random() * canvas.height,
      w: 30 + Math.random() * 60,
      h: 60 + Math.random() * 200,
      color: `hsl(${200 + Math.random() * 60}, 60%, ${10 + Math.random() * 20}%)`,
      windowColor: `hsl(${40 + Math.random() * 30}, 100%, 70%)`,
      speed: 0.3 + Math.random() * 0.5,
    });
  }

  // Background stars
  bgStars = [];
  for (let i = 0; i < 120; i++) {
    bgStars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5,
      brightness: Math.random(),
    });
  }

  // Initial traffic
  for (let i = 0; i < 5; i++) {
    spawnTraffic(true);
  }
}

// ─── Traffic ──────────────────────────────────────────────────
const TRAFFIC_COLORS = ['#4fc3f7', '#81c784', '#ffb74d', '#ce93d8', '#80cbc4', '#f48fb1'];

function spawnTraffic(scatter = false) {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  const y = scatter
    ? -Math.random() * canvas.height
    : -TRAFFIC_HEIGHT - Math.random() * 200;
  trafficCars.push({
    x: laneCenter(lane),
    y,
    width: TRAFFIC_WIDTH,
    height: TRAFFIC_HEIGHT,
    color: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)],
    speed: gameSpeed * (0.5 + Math.random() * 0.5),
  });
}

// ─── Stars (collectibles) ─────────────────────────────────────
function spawnStar() {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  stars.push({
    x: laneCenter(lane),
    y: -STAR_RADIUS - 20,
    r: STAR_RADIUS,
    angle: 0,
    pulse: 0,
  });
}

// ─── Particles ────────────────────────────────────────────────
function burst(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const speed = 2 + Math.random() * 4;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 3 + Math.random() * 4,
      color,
      life: 1,
    });
  }
}

// ─── Collision ────────────────────────────────────────────────
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax - aw / 2 < bx + bw / 2 &&
         ax + aw / 2 > bx - bw / 2 &&
         ay - ah / 2 < by + bh / 2 &&
         ay + ah / 2 > by - bh / 2;
}

function circleRect(cx, cy, cr, rx, ry, rw, rh) {
  const dx = Math.abs(cx - rx);
  const dy = Math.abs(cy - ry);
  if (dx > rw / 2 + cr || dy > rh / 2 + cr) return false;
  if (dx <= rw / 2 || dy <= rh / 2) return true;
  return (dx - rw / 2) ** 2 + (dy - rh / 2) ** 2 <= cr ** 2;
}

// ─── Draw helpers ─────────────────────────────────────────────
function drawCar(x, y, w, h, color, isPlayer = false, opts = {}) {
  const style = opts.style || 'sports';
  const glowColor = opts.glowColor || color;
  const windshield = opts.windshield || (isPlayer ? 'rgba(0,229,255,0.6)' : 'rgba(255,255,255,0.3)');

  ctx.save();
  ctx.translate(x, y);

  if (style === 'muscle') {
    // Wider, blockier body with hood scoop
    const r = 4;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    // Hood scoop
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-6, -h / 2 + 10, 12, 18);
    // Side vents
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-w / 2 + 2, -10, 6, 20);
    ctx.fillRect(w / 2 - 8, -10, 6, 20);
  } else if (style === 'agile') {
    // Narrow, wedge-shaped
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);            // nose
    ctx.lineTo(w / 2, -h / 2 + 16);
    ctx.lineTo(w / 2, h / 2 - 6);
    ctx.lineTo(-w / 2, h / 2 - 6);
    ctx.lineTo(-w / 2, -h / 2 + 16);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  } else if (style === 'tuner') {
    // Low wide tuner body
    const r = 5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    // Rear spoiler wing
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-w / 2 - 4, h / 2 - 14, w + 8, 5);
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2 - 4, h / 2 - 18, 5, 8);
    ctx.fillRect(w / 2 - 1, h / 2 - 18, 5, 8);
    // Hood stripe
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-5, -h / 2 + 6, 10, h * 0.45);
  } else {
    // Default sports
    const r = 6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Windshield
  ctx.fillStyle = windshield;
  ctx.fillRect(-w / 2 + 6, isPlayer ? -h / 2 + 14 : -h / 2 + 8, w - 12, h * 0.28);

  // Headlights / taillights
  if (isPlayer) {
    ctx.fillStyle = '#fffde7';
    ctx.shadowColor = '#fffde7';
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(-w / 2 + 7, -h / 2 + 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 7, -h / 2 + 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff1744';
    ctx.shadowColor = '#ff1744';
    ctx.beginPath(); ctx.arc(-w / 2 + 7, h / 2 - 6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 7, h / 2 - 6, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#ff1744';
    ctx.beginPath(); ctx.arc(-w / 2 + 7, -h / 2 + 6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 7, -h / 2 + 6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffde7';
    ctx.beginPath(); ctx.arc(-w / 2 + 7, h / 2 - 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 - 7, h / 2 - 6, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Neon underglow
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 1.5;
  if (style === 'agile') {
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, -h / 2 + 16);
    ctx.lineTo(w / 2, h / 2 - 6);
    ctx.lineTo(-w / 2, h / 2 - 6);
    ctx.lineTo(-w / 2, -h / 2 + 16);
    ctx.closePath();
    ctx.stroke();
  } else if (style === 'tuner') {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 5);
    ctx.stroke();
    // Spoiler glow
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, h / 2 - 11);
    ctx.lineTo(w / 2 + 4, h / 2 - 11);
    ctx.stroke();
  } else {
    const r = style === 'muscle' ? 4 : 6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    ctx.stroke();
  }

  ctx.restore();
}

function drawStar5(x, y, outerR, innerR, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    i === 0 ? ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r)
            : ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.restore();
}

// ─── Update ───────────────────────────────────────────────────
const MOVE_SPEED = 4;

function update() {
  frameCount++;

  // Speed ramp (with car speed bonus)
  gameSpeed = 4 + player.speedBonus + score / 300;

  // Player movement
  const targetX = laneCenter(player.lane);
  player.x += (targetX - player.x) * (0.15 + player.agilityBonus);

  // Lane change input
  if ((keys['ArrowLeft'] || keys['a'] || keys['A']) && !keys._leftHeld) {
    if (player.lane > 0) player.lane--;
    keys._leftHeld = true;
  }
  if (!keys['ArrowLeft'] && !keys['a'] && !keys['A']) keys._leftHeld = false;

  if ((keys['ArrowRight'] || keys['d'] || keys['D']) && !keys._rightHeld) {
    if (player.lane < LANE_COUNT - 1) player.lane++;
    keys._rightHeld = true;
  }
  if (!keys['ArrowRight'] && !keys['d'] && !keys['D']) keys._rightHeld = false;

  // Vertical speed boost
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    player.y = Math.max(80, player.y - MOVE_SPEED);
  }
  if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    player.y = Math.min(canvas.height - 80, player.y + MOVE_SPEED * 0.6);
  }

  // Road lines scroll
  for (const line of roadLines) {
    line.y += gameSpeed * 2;
    if (line.y > canvas.height + 80) line.y -= roadLines.length * 80;
  }

  // Buildings scroll
  for (const b of buildings) {
    b.y += gameSpeed * b.speed;
    if (b.y > canvas.height + b.h) b.y = -b.h - Math.random() * 200;
  }

  // Traffic
  for (let i = trafficCars.length - 1; i >= 0; i--) {
    const car = trafficCars[i];
    car.y += car.speed;
    if (car.y > canvas.height + 100) {
      trafficCars.splice(i, 1);
      score += 10;
    }

    // Collision
    if (player.invincible <= 0 &&
        rectsOverlap(player.x, player.y, player.width - 8, player.height - 8,
                     car.x, car.y, car.width - 8, car.height - 8)) {
      burst(player.x, player.y, '#ff3c3c', 24);
      lives--;
      player.invincible = 120;
      if (lives <= 0) {
        state = 'gameover';
        document.getElementById('game-over-screen').classList.remove('hidden');
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('final-score').textContent = `SCORE: ${score}`;
      }
    }
  }

  if (player.invincible > 0) player.invincible--;

  // Spawn traffic
  if (frameCount % Math.max(30, 80 - Math.floor(score / 100)) === 0) {
    spawnTraffic();
  }

  // Stars
  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i];
    s.y += gameSpeed * 1.2;
    s.angle += 0.05;
    s.pulse = (s.pulse + 0.08) % (Math.PI * 2);

    if (s.y > canvas.height + 30) {
      stars.splice(i, 1);
      continue;
    }

    if (circleRect(s.x, s.y, s.r + 6, player.x, player.y, player.width, player.height)) {
      burst(s.x, s.y, '#ffd700', 14);
      score += 50;
      stars.splice(i, 1);
    }
  }

  if (frameCount % 90 === 0) spawnStar();

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.93;
    p.vy *= 0.93;
    p.life -= 0.025;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // HUD
  document.getElementById('score-display').textContent = `SCORE: ${score}`;
  document.getElementById('speed-display').textContent = `SPEED: ${Math.floor(gameSpeed * 30)} km/h`;
  document.getElementById('lives-display').textContent = `LIVES: ${'♥'.repeat(lives)}`;
}

// ─── Draw ─────────────────────────────────────────────────────
function draw() {
  const W = canvas.width;
  const H = canvas.height;
  const rl = roadLeft();

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0010');
  sky.addColorStop(1, '#1a0030');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Background stars
  for (const s of bgStars) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + s.brightness * 0.7})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Buildings
  for (const b of buildings) {
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y - b.h, b.w, b.h);
    // Windows
    const cols = Math.floor(b.w / 14);
    const rows = Math.floor(b.h / 18);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() > 0.35) {
          ctx.fillStyle = b.windowColor;
          ctx.globalAlpha = 0.6 + Math.random() * 0.4;
          ctx.fillRect(b.x + c * 14 + 3, b.y - b.h + r * 18 + 4, 8, 10);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Road surface
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(rl, 0, ROAD_WIDTH, H);

  // Road edge glow
  ctx.shadowColor = '#ff3c3c';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#ff3c3c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rl, 0); ctx.lineTo(rl, H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rl + ROAD_WIDTH, 0); ctx.lineTo(rl + ROAD_WIDTH, H); ctx.stroke();
  ctx.shadowBlur = 0;

  // Lane dividers
  for (let l = 1; l < LANE_COUNT; l++) {
    const lx = rl + l * LANE_WIDTH;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([40, 40]);
    ctx.beginPath();
    for (const line of roadLines) {
      ctx.moveTo(lx, line.y);
      ctx.lineTo(lx, line.y + 36);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Road center line (between lane 1 and 2)
  const cx = rl + ROAD_WIDTH / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();

  // Traffic cars
  for (const car of trafficCars) {
    drawCar(car.x, car.y, car.width, car.height, car.color);
  }

  // Stars (collectibles)
  for (const s of stars) {
    const pulse = 1 + Math.sin(s.pulse) * 0.15;
    drawStar5(s.x, s.y, s.r * pulse, s.r * pulse * 0.45, '#ffd700');
  }

  // Player (blink when invincible)
  if (player.invincible <= 0 || Math.floor(player.invincible / 6) % 2 === 0) {
    drawCar(player.x, player.y, player.width, player.height, player.color, true,
      { style: player.style, glowColor: player.glowColor, windshield: player.windshield });
    // Speed lines behind player
    if (state === 'playing') {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = player.glowColor;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ox = (i % 3 - 1) * 12;
        const len = 20 + Math.random() * 20;
        ctx.beginPath();
        ctx.moveTo(player.x + ox, player.y + player.height / 2 + 4);
        ctx.lineTo(player.x + ox, player.y + player.height / 2 + len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

// ─── Game Loop ────────────────────────────────────────────────
function loop() {
  if (state === 'playing') {
    update();
    draw();
  } else if (state === 'title' || state === 'carselect' || state === 'gameover') {
    // Animate background only
    for (const line of roadLines) line.y = (line.y + 2) % (roadLines.length * 80);
    for (const b of buildings) {
      b.y += 0.8 * b.speed;
      if (b.y > canvas.height + b.h) b.y = -b.h;
    }
    draw();
  }
  requestAnimationFrame(loop);
}

// ─── Car Select Previews ──────────────────────────────────────
function drawCarPreview(canvasEl, def) {
  const c = canvasEl.getContext('2d');
  c.clearRect(0, 0, canvasEl.width, canvasEl.height);
  c.save();
  c.translate(canvasEl.width / 2, canvasEl.height / 2);

  const w = def.width;
  const h = def.height;

  if (def.style === 'muscle') {
    const r = 4;
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, r);
    c.fillStyle = def.color;
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fillRect(-6, -h / 2 + 10, 12, 18);
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(-w / 2 + 2, -10, 6, 20);
    c.fillRect(w / 2 - 8, -10, 6, 20);
  } else if (def.style === 'agile') {
    c.beginPath();
    c.moveTo(0, -h / 2);
    c.lineTo(w / 2, -h / 2 + 16);
    c.lineTo(w / 2, h / 2 - 6);
    c.lineTo(-w / 2, h / 2 - 6);
    c.lineTo(-w / 2, -h / 2 + 16);
    c.closePath();
    c.fillStyle = def.color;
    c.fill();
  } else if (def.style === 'tuner') {
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 5);
    c.fillStyle = def.color;
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(-w / 2 - 4, h / 2 - 14, w + 8, 5);
    c.fillStyle = def.color;
    c.fillRect(-w / 2 - 4, h / 2 - 18, 5, 8);
    c.fillRect(w / 2 - 1, h / 2 - 18, 5, 8);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(-5, -h / 2 + 6, 10, h * 0.45);
  } else {
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 6);
    c.fillStyle = def.color;
    c.fill();
  }

  c.fillStyle = def.windshield;
  c.fillRect(-w / 2 + 6, -h / 2 + 14, w - 12, h * 0.28);

  c.fillStyle = '#fffde7';
  c.beginPath(); c.arc(-w / 2 + 7, -h / 2 + 6, 4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(w / 2 - 7, -h / 2 + 6, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ff1744';
  c.beginPath(); c.arc(-w / 2 + 7, h / 2 - 6, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(w / 2 - 7, h / 2 - 6, 3, 0, Math.PI * 2); c.fill();

  c.shadowColor = def.glowColor;
  c.shadowBlur = 12;
  c.strokeStyle = def.glowColor;
  c.lineWidth = 1.5;
  if (def.style === 'agile') {
    c.beginPath();
    c.moveTo(0, -h / 2);
    c.lineTo(w / 2, -h / 2 + 16);
    c.lineTo(w / 2, h / 2 - 6);
    c.lineTo(-w / 2, h / 2 - 6);
    c.lineTo(-w / 2, -h / 2 + 16);
    c.closePath();
    c.stroke();
  } else if (def.style === 'tuner') {
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 5); c.stroke();
    c.beginPath();
    c.moveTo(-w / 2 - 4, h / 2 - 11);
    c.lineTo(w / 2 + 4, h / 2 - 11);
    c.stroke();
  } else {
    const r = def.style === 'muscle' ? 4 : 6;
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.stroke();
  }

  c.restore();
}

function renderCarPreviews() {
  document.querySelectorAll('.car-preview').forEach((el, i) => {
    drawCarPreview(el, CAR_DEFS[i]);
  });
}

// ─── UI Events ────────────────────────────────────────────────
document.getElementById('start-btn').addEventListener('click', () => {
  state = 'carselect';
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('car-select-screen').classList.remove('hidden');
  renderCarPreviews();
});

document.querySelectorAll('.car-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.car-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedCarIndex = parseInt(card.dataset.index);
  });
});

document.getElementById('confirm-car-btn').addEventListener('click', () => {
  initGame();
  state = 'playing';
  document.getElementById('car-select-screen').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
});

document.getElementById('restart-btn').addEventListener('click', () => {
  state = 'carselect';
  document.getElementById('game-over-screen').classList.add('hidden');
  document.getElementById('car-select-screen').classList.remove('hidden');
  renderCarPreviews();
});

// ─── Boot ─────────────────────────────────────────────────────
initGame();
loop();
