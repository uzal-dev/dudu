const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const imageInput = document.getElementById('imageInput');
const revealBtn = document.getElementById('revealBtn');
const resetBtn = document.getElementById('resetBtn');
const pixelSizeInput = document.getElementById('pixelSize');
const pixelValue = document.getElementById('pixelValue');
const placeholder = document.getElementById('placeholder');
const progressFill = document.getElementById('progressFill');
const statusText = document.getElementById('statusText');
const percentText = document.getElementById('percent');

let photo = new Image();
let hasImage = false;
let particles = [];
let animationId = null;
let startTime = 0;
let pixelSize = Number(pixelSizeInput.value);
let imageBox = { x: 0, y: 0, w: 0, h: 0 };
let isRevealed = false;

function status(message) { statusText.textContent = message; }

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (hasImage) {
    calculateImageBox(rect.width, rect.height);
    if (isRevealed) drawFinishedImage();
    else paintBackground();
  } else paintBackground();
}

function calculateImageBox(width, height) {
  const scale = Math.min(width / photo.naturalWidth, height / photo.naturalHeight);
  imageBox.w = photo.naturalWidth * scale;
  imageBox.h = photo.naturalHeight * scale;
  imageBox.x = (width - imageBox.w) / 2;
  imageBox.y = (height - imageBox.h) / 2;
}

function paintBackground() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const g = ctx.createRadialGradient(w/2, h/2, 10, w/2, h/2, Math.max(w,h)*.72);
  g.addColorStop(0, '#151a28');
  g.addColorStop(1, '#03050a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawFinishedImage() {
  paintBackground();
  ctx.save();
  ctx.shadowColor = 'rgba(117, 173, 255, .22)';
  ctx.shadowBlur = 24;
  ctx.drawImage(photo, imageBox.x, imageBox.y, imageBox.w, imageBox.h);
  ctx.restore();
}

function buildParticles() {
  const sample = document.createElement('canvas');
  const sw = Math.max(1, Math.round(imageBox.w));
  const sh = Math.max(1, Math.round(imageBox.h));
  sample.width = sw; sample.height = sh;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(photo, 0, 0, sw, sh);
  const pixels = sctx.getImageData(0, 0, sw, sh).data;
  const gap = Math.max(3, pixelSize);
  particles = [];

  for (let y = 0; y < sh; y += gap) {
    for (let x = 0; x < sw; x += gap) {
      const index = (y * sw + x) * 4;
      const alpha = pixels[index + 3];
      if (alpha < 20) continue;
      const color = `rgba(${pixels[index]},${pixels[index+1]},${pixels[index+2]},${alpha/255})`;
      const size = gap * (0.65 + Math.random() * 0.45);
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.max(sw, sh) * (0.25 + Math.random() * 0.8);
      particles.push({
        tx: imageBox.x + x, ty: imageBox.y + y,
        x: imageBox.x + x + Math.cos(angle) * distance,
        y: imageBox.y + y + Math.sin(angle) * distance,
        color, size,
        delay: Math.random() * 1.1,
        twinkle: Math.random() * Math.PI * 2,
        drift: 2 + Math.random() * 8
      });
    }
  }
  // Shuffle the order so the image assembles organically across its whole surface.
  for (let i = particles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [particles[i], particles[j]] = [particles[j], particles[i]];
  }
}

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function animate(timestamp) {
  if (!startTime) startTime = timestamp;
  const elapsed = (timestamp - startTime) / 1000;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  paintBackground();

  let settled = 0;
  for (const p of particles) {
    const t = Math.max(0, Math.min(1, (elapsed - p.delay) / 2.15));
    const eased = easeOutCubic(t);
    const x = p.x + (p.tx - p.x) * eased;
    const y = p.y + (p.ty - p.y) * eased;
    const fade = Math.min(1, t * 2.5);
    const shimmer = t >= 1 ? (0.78 + 0.22 * Math.sin(timestamp / 430 + p.twinkle)) : 1;
    const size = p.size * (0.7 + 0.3 * eased);

    ctx.globalAlpha = fade * shimmer;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = t < 1 ? 5 : 1.5;
    ctx.fillRect(x, y, size, size);
    if (t >= 1) settled++;
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  const pct = Math.round(settled / Math.max(1, particles.length) * 100);
  progressFill.style.width = pct + '%';
  percentText.textContent = pct + '%';

  if (pct < 100) {
    animationId = requestAnimationFrame(animate);
  } else {
    animationId = null;
    isRevealed = true;
    status('PHOTO FORMED · PARTICLES IN PLACE');
    revealBtn.textContent = '↻ Replay effect';
  }
}

function reveal() {
  if (!hasImage) { status('CHOOSE A PHOTO FIRST'); imageInput.click(); return; }
  cancelAnimationFrame(animationId);
  isRevealed = false;
  pixelSize = Number(pixelSizeInput.value);
  calculateImageBox(canvas.clientWidth, canvas.clientHeight);
  buildParticles();
  startTime = 0;
  progressFill.style.width = '0%';
  percentText.textContent = '0%';
  status('PARTICLES ASSEMBLING');
  revealBtn.textContent = '… Assembling';
  animationId = requestAnimationFrame(animate);
}

function loadPhoto(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    photo = new Image();
    photo.onload = () => {
      hasImage = true;
      isRevealed = false;
      placeholder.classList.add('hidden');
      resizeCanvas();
      status('PHOTO LOADED · READY');
      revealBtn.textContent = '✦ Assemble photo';
      progressFill.style.width = '0%';
      percentText.textContent = '0%';
    };
    photo.src = reader.result;
  };
  reader.readAsDataURL(file);
}

imageInput.addEventListener('change', e => loadPhoto(e.target.files[0]));
revealBtn.addEventListener('click', reveal);
resetBtn.addEventListener('click', () => {
  cancelAnimationFrame(animationId);
  animationId = null;
  isRevealed = false;
  particles = [];
  paintBackground();
  progressFill.style.width = '0%';
  percentText.textContent = '0%';
  status(hasImage ? 'RESET · READY TO ASSEMBLE' : 'READY TO REVEAL');
  revealBtn.textContent = '✦ Assemble photo';
});
pixelSizeInput.addEventListener('input', () => {
  pixelValue.textContent = pixelSizeInput.value + ' px';
});
window.addEventListener('resize', resizeCanvas);

photo.onload = () => {
  hasImage = true;
  placeholder.classList.add('hidden');
  resizeCanvas();
  status('SAMPLE PHOTO LOADED · READY');
};
photo.onerror = () => status('CHOOSE A PHOTO TO BEGIN');
photo.src = 'assets/photo.jpeg';
