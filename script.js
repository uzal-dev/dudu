const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const photo = new Image();
const PARTICLE_SIZE = 3; // Fixed particle size: 3px
const PARTICLE_GAP = 3;
let particles = [];
let imageBox = { x: 0, y: 0, w: 0, h: 0 };
let startTime = 0;
let animationId = null;
let dpr = 1;

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (photo.complete && photo.naturalWidth) {
    calculateImageBox();
    createParticles();
    startAnimation();
  }
}

function calculateImageBox() {
  const scale = Math.min(
    window.innerWidth / photo.naturalWidth,
    window.innerHeight / photo.naturalHeight
  );
  imageBox.w = photo.naturalWidth * scale;
  imageBox.h = photo.naturalHeight * scale;
  imageBox.x = (window.innerWidth - imageBox.w) / 2;
  imageBox.y = (window.innerHeight - imageBox.h) / 2;
}

function createParticles() {
  const sample = document.createElement('canvas');
  const sw = Math.max(1, Math.round(imageBox.w));
  const sh = Math.max(1, Math.round(imageBox.h));
  sample.width = sw;
  sample.height = sh;

  const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
  sampleCtx.drawImage(photo, 0, 0, sw, sh);
  const pixels = sampleCtx.getImageData(0, 0, sw, sh).data;
  particles = [];

  for (let y = 0; y < sh; y += PARTICLE_GAP) {
    for (let x = 0; x < sw; x += PARTICLE_GAP) {
      const index = (y * sw + x) * 4;
      const alpha = pixels[index + 3];
      if (alpha < 12) continue;

      const angle = Math.random() * Math.PI * 2;
      const distance = Math.max(sw, sh) * (0.35 + Math.random() * 0.9);
      particles.push({
        tx: imageBox.x + x,
        ty: imageBox.y + y,
        x: imageBox.x + x + Math.cos(angle) * distance,
        y: imageBox.y + y + Math.sin(angle) * distance,
        color: `rgba(${pixels[index]},${pixels[index + 1]},${pixels[index + 2]},${alpha / 255})`,
        delay: Math.random() * 1.15,
        size: PARTICLE_SIZE
      });
    }
  }

  // Randomize the assembly order.
  for (let i = particles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [particles[i], particles[j]] = [particles[j], particles[i]];
  }
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function draw(timestamp) {
  if (!startTime) startTime = timestamp;
  const elapsed = (timestamp - startTime) / 1000;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  let complete = 0;

  for (const p of particles) {
    const t = Math.max(0, Math.min(1, (elapsed - p.delay) / 2.4));
    const eased = easeOutCubic(t);
    const x = p.x + (p.tx - p.x) * eased;
    const y = p.y + (p.ty - p.y) * eased;

    ctx.globalAlpha = Math.min(1, t * 2.2);
    ctx.fillStyle = p.color;
    ctx.fillRect(x, y, p.size, p.size);

    if (t >= 1) complete++;
  }

  ctx.globalAlpha = 1;

  if (complete < particles.length) {
    animationId = requestAnimationFrame(draw);
  } else {
    animationId = null;
    // Leave the finished portrait visible, made from the same 3px particles.
  }
}

function startAnimation() {
  cancelAnimationFrame(animationId);
  startTime = 0;
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  animationId = requestAnimationFrame(draw);
}

photo.onload = () => {
  resizeCanvas();
};

photo.src = 'assets/IMG_20261020_122435_713.jpg';
window.addEventListener('resize', resizeCanvas);
