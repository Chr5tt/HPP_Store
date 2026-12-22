// Bunyi klik singkat (Web Audio, tanpa file suara) untuk tombol, tautan, dan pilihan.
const SELECTOR = 'button, a[href], [role="button"], [role="option"], [role="tab"], .btn, input[type="checkbox"], input[type="radio"], summary, label.switch';
let enabled = false;
let ctx = null;

function tick() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.05);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  } catch { /* perangkat tidak mendukung audio */ }
}

function onClick(e) {
  const el = e.target.closest?.(SELECTOR);
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  tick();
}

export function setClickSound(on) {
  if (Boolean(on) === enabled) return;
  enabled = Boolean(on);
  if (enabled) document.addEventListener('click', onClick, true);
  else document.removeEventListener('click', onClick, true);
}
