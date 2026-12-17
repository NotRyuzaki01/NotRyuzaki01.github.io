// Contact card motion layer: NFC arrival, decrypting name, 3D holographic
// tilt (mouse or phone motion), QR flip, tap ripples. Progressive
// enhancement only: the card's links and downloads work without it.

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
root.classList.add('js-card');

const flip = /** @type {HTMLElement | null} */ (document.querySelector('[data-flip]'));
const front = /** @type {HTMLElement | null} */ (document.querySelector('.identity-card'));
const back = /** @type {HTMLElement | null} */ (document.querySelector('[data-card-back]'));

/* ---------- NFC arrival (once per browser session) ---------- */
/** @returns {Promise<void>} */
function arrival() {
  let seen;
  try {
    seen = sessionStorage.getItem('ak-card-arrived') === '1';
    sessionStorage.setItem('ak-card-arrived', '1');
  } catch {
    seen = true;
  }
  if (seen || reduced) return Promise.resolve();

  const overlay = document.createElement('div');
  overlay.className = 'nfc-arrival';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<div class="nfc-core"><i></i><i></i><i></i><b>AK</b></div><p class="nfc-label">Tap received · <b>connecting</b></p>';
  document.body.appendChild(overlay);
  root.classList.add('arriving');
  const label = /** @type {HTMLElement} */ (overlay.querySelector('.nfc-label b'));

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      overlay.classList.add('done');
      root.classList.remove('arriving');
      window.setTimeout(() => overlay.remove(), 600);
      resolve();
    };
    overlay.addEventListener('click', finish);
    window.setTimeout(() => { label.textContent = 'connected'; }, 650);
    window.setTimeout(finish, 1150);
  });
}

/* ---------- Decrypting name ---------- */
const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEFX';

/** @param {HTMLElement} el */
function scramble(el) {
  const text = el.textContent || '';
  el.setAttribute('aria-label', text);
  const at = Array.from(text, (_, i) => (i / text.length) * 0.7 + Math.random() * 0.3);
  const start = performance.now();
  /** @param {number} now */
  const frame = (now) => {
    const p = (now - start) / 900;
    el.textContent = Array.from(text, (ch, i) => (p >= at[i] || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
    if (p < 1) requestAnimationFrame(frame);
    else el.textContent = text;
  };
  requestAnimationFrame(frame);
}

/* ---------- QR flip ---------- */
function setupFlip() {
  if (!flip || !front || !back) return;
  back.hidden = false;
  back.inert = true;
  const toggles = /** @type {HTMLButtonElement[]} */ (Array.from(document.querySelectorAll('[data-flip-toggle]')));
  /** @param {boolean} flipped */
  const set = (flipped) => {
    flip.classList.toggle('is-flipped', flipped);
    front.inert = flipped;
    back.inert = !flipped;
    for (const t of toggles) t.setAttribute('aria-expanded', String(flipped));
    const focusTarget = flipped ? back.querySelector('[data-flip-toggle]') : front.querySelector('[data-flip-toggle]');
    window.setTimeout(() => /** @type {HTMLElement | null} */ (focusTarget)?.focus({ preventScroll: true }), reduced ? 0 : 450);
  };
  for (const t of toggles) {
    t.hidden = false;
    t.addEventListener('click', () => set(!flip.classList.contains('is-flipped')));
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && flip.classList.contains('is-flipped')) set(false);
  });
}

/* ---------- Tilt: mouse on desktop, motion sensor on phones, gentle sway otherwise ---------- */
function setupTilt() {
  if (!flip || reduced) return;
  let rx = 0;
  let ry = 0;
  let tx = 0;
  let ty = 0;
  let lastInput = 0;
  /** @type {number | null} */
  let baseBeta = null;

  if (finePointer) {
    flip.addEventListener('pointermove', (e) => {
      const r = flip.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tx = -py * 9;
      ty = px * 11;
      lastInput = performance.now();
      if (front) {
        front.style.setProperty('--mx', `${e.clientX - r.left}px`);
        front.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
    });
    flip.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  }

  // Android and most browsers deliver orientation without a prompt. iOS asks
  // for permission, which would be an odd first thing to show a new contact,
  // so iOS gets the idle sway instead.
  const Orientation = /** @type {any} */ (window).DeviceOrientationEvent;
  if (!finePointer && Orientation && typeof Orientation.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', (e) => {
      if (e.beta === null || e.gamma === null) return;
      if (baseBeta === null) baseBeta = e.beta;
      tx = Math.max(-10, Math.min(10, -(e.beta - baseBeta) * 0.35));
      ty = Math.max(-12, Math.min(12, e.gamma * 0.4));
      lastInput = performance.now();
    });
  }

  /** @param {number} now */
  const loop = (now) => {
    if (!document.hidden) {
      let gx = tx;
      let gy = ty;
      if (now - lastInput > 2500) {
        gx = Math.sin(now / 2100) * 2.4;
        gy = Math.cos(now / 2700) * 3.6;
      }
      rx += (gx - rx) * 0.08;
      ry += (gy - ry) * 0.08;
      flip.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      flip.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      flip.style.setProperty('--hx', `${(50 + ry * 4).toFixed(1)}%`);
      flip.style.setProperty('--hy', `${(50 + rx * 4).toFixed(1)}%`);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- Tap ripples, haptics, save confirmation ---------- */
function setupTaps() {
  for (const el of /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll('.card-action, .card-utilities a, .card-utilities button')))) {
    el.style.position = 'relative';
    el.style.overflow = 'hidden';
    el.addEventListener('pointerdown', (e) => {
      if (reduced) return;
      const r = el.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.left = `${e.clientX - r.left}px`;
      dot.style.top = `${e.clientY - r.top}px`;
      el.appendChild(dot);
      const size = Math.max(r.width, r.height) / 8;
      dot.animate([{ transform: 'scale(0)', opacity: 0.3 }, { transform: `scale(${size})`, opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => dot.remove();
    });
    el.addEventListener('click', () => navigator.vibrate?.(12));
  }

  const save = /** @type {HTMLElement | null} */ (document.querySelector('.card-action-primary'));
  const feedback = document.querySelector('[data-feedback]');
  if (!save) return;
  save.addEventListener('click', () => {
    navigator.vibrate?.([14, 40, 22]);
    if (feedback) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      feedback.textContent = ios
        ? 'Contact downloading. Open it and tap “Create New Contact”.'
        : 'Contact downloading. Open it to add Artem to your contacts.';
    }
    if (reduced) return;
    const r = save.getBoundingClientRect();
    for (let i = 0; i < 22; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'spark';
      spark.setAttribute('aria-hidden', 'true');
      spark.style.left = `${r.left + r.width / 2}px`;
      spark.style.top = `${r.top + r.height / 2}px`;
      spark.style.color = i % 3 ? 'var(--accent)' : 'var(--violet)';
      document.body.appendChild(spark);
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 110;
      spark.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist * 0.6}px) scale(.2)`, opacity: 0 },
      ], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => spark.remove();
    }
  });
}

setupFlip();
setupTilt();
setupTaps();

arrival().then(() => {
  const name = /** @type {HTMLElement | null} */ (document.querySelector('.identity-heading h1'));
  if (name && !reduced) scramble(name);
});

export {};
