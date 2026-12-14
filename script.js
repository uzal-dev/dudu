const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const imageInput = document.getElementById('imageInput');
const revealBtn = document.getElementById('revealBtn');
const resetBtn = document.getElementById('resetBtn');
const pixelSizeInput = document.getElementById('pixelSize');
const pixelValue = document.getElementById('pixelValue');
const placeholder = document.getElementById('placeholder');
const progressFill = document.getElementById('progressFill');
const statusText = document.getElementById('statusText');
const percentText = document.getElementById('percent');

let image = new Image();
let hasImage = false;
let animationId = null;
let blocks = [];
let revealed = 0;
let lastTime = 0;
let blockSize = Number(pixelSizeInput.value);

function setStatus(message) { statusText.textContent = message; }

function fitCanvas() {
  if (!hasImage) return;
  const maxW = 1400;
  const scale = Math.min(1, maxW / image.naturalWidth);
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  drawBase();
}

function drawBase() {
  ctx.fillStyle = '#05070b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function makeBlocks() {
  blocks = [];
  const cols = Math.ceil(canvas.width / blockSize);
  const rows = Math.ceil(canvas.height / blockSize);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) blocks.push({ x, y });
  }
  // Fisher-Yates shuffle: pixels appear in a different order on every replay.
  for (let i = blocks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
  }
  revealed = 0;
  progressFill.style.width = '0%';
  percentText.textContent = '0%';
}

function revealFrame(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const elapsed = timestamp - lastTime;
  if (elapsed >= 16) {
    lastTime = timestamp;
    const batch = Math.max(1, Math.ceil(blocks.length / 150));
    for (let i = 0; i < batch && revealed < blocks.length; i++) {
      const block = blocks[revealed++];
      const sx = block.x * blockSize;
      const sy = block.y * blockSize;
      const sw = Math.min(blockSize, canvas.width - sx);
      const sh = Math.min(blockSize, canvas.height - sy);
      ctx.drawImage(image, sx / canvas.width * image.naturalWidth,
        sy / canvas.height * image.naturalHeight,
        sw / canvas.width * image.naturalWidth,
        sh / canvas.height * image.naturalHeight,
        sx, sy, sw, sh);
    }
    const pct = Math.round(revealed / blocks.length * 100);
    progressFill.style.width = pct + '%';
    percentText.textContent = pct + '%';
  }
  if (revealed < blocks.length) {
    animationId = requestAnimationFrame(revealFrame);
  } else {
    animationId = null;
    setStatus('IMAGE FULLY REVEALED');
    revealBtn.textContent = '↻ Reveal again';
  }
}

function startReveal() {
  if (!hasImage) {
    setStatus('CHOOSE A PHOTO FIRST');
    imageInput.click();
    return;
  }
  cancelAnimationFrame(animationId);
  blockSize = Number(pixelSizeInput.value);
  makeBlocks();
  drawBase();
  setStatus('REVEALING PIXELS');
  revealBtn.textContent = '… Revealing';
  lastTime = 0;
  animationId = requestAnimationFrame(revealFrame);
}

function loadImage(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    image = new Image();
    image.onload = () => {
      hasImage = true;
      placeholder.classList.add('hidden');
      fitCanvas();
      setStatus('PHOTO LOADED · READY');
      revealBtn.textContent = '▶ Reveal pixels';
      progressFill.style.width = '0%';
      percentText.textContent = '0%';
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

imageInput.addEventListener('change', event => loadImage(event.target.files[0]));
revealBtn.addEventListener('click', startReveal);
resetBtn.addEventListener('click', () => {
  cancelAnimationFrame(animationId);
  animationId = null;
  if (hasImage) drawBase();
  progressFill.style.width = '0%';
  percentText.textContent = '0%';
  setStatus(hasImage ? 'RESET · READY TO REVEAL' : 'READY TO REVEAL');
  revealBtn.textContent = '▶ Reveal pixels';
});
pixelSizeInput.addEventListener('input', () => {
  pixelValue.textContent = pixelSizeInput.value + ' px';
});
window.addEventListener('resize', () => {
  if (hasImage) fitCanvas();
});

// Load the included sample photo automatically.
image.onload = () => {
  hasImage = true;
  placeholder.classList.add('hidden');
  fitCanvas();
  setStatus('SAMPLE PHOTO LOADED · READY');
};
image.onerror = () => setStatus('CHOOSE A PHOTO TO BEGIN');
image.src = 'assets/photo.jpeg';
