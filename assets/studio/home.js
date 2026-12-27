// A sheet of streamlines rolls up into a vortex, then settles into type.
const art = document.querySelector('.fluid-art');
const host = document.querySelector('#fluid-scene');
const toggle = document.querySelector('#fluid-pause');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const paths = 112, samples = 144;
const strands = Array.from({length: paths}, (_, i) => ({
  v: (i / paths - .5) * 2,
  depth: Math.sin(i * 7.11) * .05,
  weight: .42 + .64 * Math.sin(i * 15) ** 2,
  color: i % 11 > 8 ? 3 : i % 3
}));
let width, height, timer = 0, frame, last, visible = false, paused = false;
let points = [], pointer = null;
const duration = 10;
function resize() {
  width = host.clientWidth;
  height = host.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const mask = document.createElement('canvas');
  mask.width = width * 2;
  mask.height = height * 2;
  const m = mask.getContext('2d', { willReadFrequently: true });
  const size = Math.min(width * .208, height * .37);
  m.font = `700 ${size*2}px "Linux Biolinum"`;
  m.textAlign = 'center';
  m.textBaseline = 'middle';
  m.fillText('SIYUAN', width, height - size * .82);
  m.fillText('CHEN', width, height + size * .94);
  const pixels = m.getImageData(0, 0, width * 2, height * 2).data;
  points = [];
  const step = width < 220 ? 1 : 3;
  for (let x = 0; x < width * 2; x += step) {
    for (let y = 0; y < height * 2; y += step) {
      if (pixels[(y * width * 2 + x) * 4 + 3] > 128) points.push([x / 2, y / 2]);
    }
  }
  draw();
}
function draw() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const colors = dark ? ['#5ce5d9', '#89cbff', '#b2f4ee', '#efbe74'] : ['#007a86', '#116799', '#018e87', '#c27b35'];
  const morph = ease((timer - 6) / 4);
  // Keep the letters legible near the outer edge of the vortex.
  const fade = Math.round(62 + 38 * ease((morph - .5) * 2));
  host.style.maskImage = `radial-gradient(ellipse 50% 50%,black ${fade}%,transparent 100%)`;
  const t = timer * .65;
  const size = Math.min(height, width * .62);
  const spin = 5.35 + .8 * Math.sin(t - .45);
  ctx.clearRect(0, 0, width, height);
  for (let i = 0; i < paths; i++) {
    const { v, depth, weight, color } = strands[i];
    const offset = v * .22 + depth;
    ctx.strokeStyle = ctx.fillStyle = colors[color];
    ctx.lineWidth = weight * Math.min(1, width / 360);
    ctx.globalAlpha = (.28 + .47 * weight) * (1 - .65 * v * v);
    ctx.beginPath();
    const dots = morph > 0 ? new Path2D() : null;
    const blend = ease(morph * 8);
    const f = ease(morph * 1.2 - i / paths * .2);
    const dot = Math.max(.65, width / 330) * (1 + morph * .24);
    for (let j = 0; j < samples; j++) {
      const u = (j / (samples - 1) - .5) * 2;
      const a = .93 * u;
      const b = offset + .088 * Math.sin(7 * u - t + v) + .044 * Math.sin(5 * u + 2 * v + t * 1.33);
      const r = a * a + b * b;
      const angle = -spin * Math.exp(-r * 12) - .27;
      let x = width * .51 + size * (a * Math.cos(angle) - b * Math.sin(angle));
      let y = height * .5 + size * (a * Math.sin(angle) + b * Math.cos(angle)) * .88;
      if (pointer) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const force = .55 * Math.exp(-(dx * dx + dy * dy) / (size * size * .035));
        x -= dy * force;
        y += dx * force;
      }
      if (morph > 0 && points.length) {
        const target = points[Math.floor((j * paths + (i * 53 + 19 * j) % paths) * points.length / (paths * samples))];
        x += (target[0] - x) * f;
        y += (target[1] - y) * f;
      }
      if (blend < 1) ctx.lineTo(x, y);
      if (dots) dots.rect(x, y, dot, dot);
    }
    const opacity = ctx.globalAlpha;
    if (blend < 1) { ctx.globalAlpha = opacity * (1 - blend); ctx.stroke(); }
    if (dots) { ctx.globalAlpha = opacity * blend; ctx.fill(dots); }
  }
}
function tick(now) {
  timer = Math.min(duration, timer + Math.min(.08, (now - last) / 1000));
  last = now;
  draw();
  if (timer === duration) sync();
  else frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  const state = timer === duration ? 'replay' : paused ? 'resume' : 'pause';
  toggle.dataset.action = state;
  toggle.title = state[0].toUpperCase() + state.slice(1) + ' animation';
  toggle.setAttribute('aria-label', toggle.title);
  if (state === 'pause' && visible && !document.hidden) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
if (ctx) {
  await document.fonts.load('700 80px "Linux Biolinum"').catch(() => {});
  host.append(canvas);
  art.hidden = false;
  paused = motion.matches;
  resize();
  sync();
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('themechange', draw);
  motion.addEventListener('change', () => { paused = motion.matches; timer = 0; draw(); sync(); });
  toggle.addEventListener('click', () => {
    if (timer === duration) { timer = 0; paused = false; }
    else paused = !paused;
    sync();
  });
  host.addEventListener('pointermove', e => {
    const rect = host.getBoundingClientRect();
    pointer = {x: e.clientX - rect.left, y: e.clientY - rect.top};
  });
  host.addEventListener('pointerleave', () => { pointer = null; });
}
