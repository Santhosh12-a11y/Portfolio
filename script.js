/* Compatibility shims for older browsers */
if (!('IntersectionObserver' in window)) {
  window.IntersectionObserver = class { constructor(cb) { this.cb = cb; }
    observe(el) { this.cb([{ isIntersecting: true, target: el }]); } unobserve() {} disconnect() {} };
}
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const osReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionOff = () => osReducedMotion || root.dataset.motion === 'reduced';

$('#year').textContent = new Date().getFullYear();

/* ---------- Theme ---------- */
const themeBtn = $('#themeToggle');
function setTheme(t) {
  root.dataset.theme = t;
  store.set('theme', t);
  themeBtn.setAttribute('aria-pressed', t === 'dark');
  themeBtn.innerHTML = `<i class="bi bi-${t === 'dark' ? 'sun' : 'moon-stars'}" aria-hidden="true"></i>`;
}
setTheme(store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- Accessibility settings ---------- */
const fontRange = $('#fontRange'), fontOut = $('#fontOut');
const opts = { contrast: $('#optContrast'), motion: $('#optMotion'), spacing: $('#optSpacing'), readable: $('#optReadable') };
function applyPrefs(p) {
  root.style.setProperty('--fs', p.font + '%');
  fontRange.value = p.font; fontOut.textContent = p.font + '%';
  p.contrast ? root.dataset.contrast = 'high' : delete root.dataset.contrast;
  p.motion ? root.dataset.motion = 'reduced' : delete root.dataset.motion;
  p.spacing ? root.dataset.spacing = 'wide' : delete root.dataset.spacing;
  p.readable ? root.dataset.font = 'readable' : delete root.dataset.font;
  opts.contrast.checked = p.contrast; opts.motion.checked = p.motion;
  opts.spacing.checked = p.spacing; opts.readable.checked = p.readable;
  store.set('prefs', p);
  applyReflow(p.font);
}
/* WCAG 1.4.4 / 1.4.10: single-column reflow for large text or narrow (zoomed) viewports */
const narrow = matchMedia('(max-width: 700px), (max-height: 480px)');
function applyReflow(font) {
  const on = font >= 200 || narrow.matches;
  if (on) root.dataset.reflow = 'on'; else delete root.dataset.reflow;
  if (font >= 200) root.dataset.largeText = 'on'; else delete root.dataset.largeText;
  const n = document.getElementById('nav');
  if (n) n.classList.toggle('navbar-expand-xl', !on);
}
const onNarrow = () => applyReflow(prefs.font);
narrow.addEventListener ? narrow.addEventListener('change', onNarrow) : narrow.addListener(onNarrow);
const defaults = { font: 100, contrast: false, motion: false, spacing: false, readable: false };
let prefs = { ...defaults, ...store.get('prefs', {}) };
applyPrefs(prefs);
const update = () => applyPrefs(prefs = {
  font: +fontRange.value, contrast: opts.contrast.checked, motion: opts.motion.checked,
  spacing: opts.spacing.checked, readable: opts.readable.checked
});
fontRange.addEventListener('input', update);
Object.values(opts).forEach(o => o.addEventListener('change', update));
$('#a11yReset').addEventListener('click', () => applyPrefs(prefs = { ...defaults }));
/* WCAG 2.2 SC 2.5.7 Dragging Movements: single-click -/+ controls for text size */
function stepFont(delta) {
  const next = Math.min(400, Math.max(100, prefs.font + delta));
  prefs = { ...prefs, font: next };
  applyPrefs(prefs);
}
const fontDec = $('#fontDec'), fontInc = $('#fontInc');
if (fontDec) fontDec.addEventListener('click', () => stepFont(-50));
if (fontInc) fontInc.addEventListener('click', () => stepFont(50));

/* ---------- Typing effect (static if motion reduced) ---------- */
const roles = ['WCAG 2.1 / 2.2 Specialist', 'Section 508 Tester', 'Screen Reader Expert', 'VPAT / ACR Author'];
// Typing effect removed: changing text is disruptive for screen reader users.

/* ---------- Scroll: progress bar, navbar, back-to-top, scrollspy ---------- */
const bar = $('#progress'), nav = $('#nav'), toTop = $('#toTop');
function onScroll() {
  const h = root.scrollHeight - innerHeight;
  bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
  nav.classList.toggle('scrolled', scrollY > 30);
  toTop.hidden = scrollY < 600;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
toTop.addEventListener('click', () => { scrollTo({ top: 0, behavior: motionOff() ? 'auto' : 'smooth' }); });

const links = $$('.nav-link');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  links.forEach(l => {
    const on = l.getAttribute('href') === '#' + e.target.id;
    l.classList.toggle('active', on);
    on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
  });
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

links.forEach(l => l.addEventListener('click', () => {
  const m = $('#menu');
  if (m.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(m).hide();
}));

/* ---------- Reveal + counters ---------- */
function countUp(el) {
  const t = +el.dataset.target, suf = el.dataset.suffix || '';
  if (motionOff()) return (el.textContent = t + suf);
  let n = 0; const id = setInterval(() => {
    el.textContent = ++n + suf; if (n >= t) clearInterval(id);
  }, 180);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('show'); io.unobserve(e.target);
}), { threshold: 0.12 });
$$('.reveal').forEach(el => io.observe(el));
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
}), { threshold: 0.6 });
$$('.counter').forEach(c => cio.observe(c));

/* ---------- Skill search ---------- */
const search = $('#skillSearch'), status = $('#skillStatus'), none = $('#noSkills');
search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  let total = 0;
  $$('.skill-group').forEach(g => {
    let hits = 0;
    $$('.chips li', g).forEach(li => {
      const m = q && li.textContent.toLowerCase().includes(q);
      li.classList.toggle('match', !!m); if (m) hits++;
    });
    g.classList.toggle('dim', !!q && !hits); total += hits;
  });
  none.classList.toggle('d-none', !(q && !total));
  status.textContent = q ? `${total} matching skill${total === 1 ? '' : 's'} found` : '';
});

/* ---------- Project filter ---------- */
const fbtns = $$('#filters .chip-btn'), pstat = $('#projStatus');
fbtns.forEach(b => b.addEventListener('click', () => {
  fbtns.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
  b.classList.add('active'); b.setAttribute('aria-pressed', 'true');
  let shown = 0;
  $$('.project').forEach(p => {
    const hide = b.dataset.filter !== 'all' && p.dataset.cat !== b.dataset.filter;
    p.classList.toggle('hide', hide); if (!hide) shown++;
  });
  pstat.textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}`;
}));

/* ---------- Contact form + WCAG accessible auto-dismissing success toast ---------- */
const form = $('#contactForm'), fstat = $('#formStatus');
const toastEl = $('#successToast'), toastTitle = $('#toastTitle'), toastMsg = $('#toastMsg'), toastClose = $('#toastClose');
let toastTimer = null;

function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  if (!toastEl) return;
  toastEl.classList.remove('show');
  toastEl.hidden = true;
  toastTitle.textContent = '';
  toastMsg.textContent = '';
}

function scheduleToastDismiss(ms = 4000) {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms);
}

function showSuccessToast(senderName) {
  if (!toastEl) return;
  hideToast();
  // Brief tick ensures screen readers re-announce even on consecutive submissions
  setTimeout(() => {
    toastTitle.textContent = 'Message sent successfully!';
    toastMsg.textContent = `Thank you, ${senderName}. Your message has been received — Santhosh K will get back to you soon.`;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    scheduleToastDismiss(4000);
  }, 40);
}

if (toastEl) {
  toastClose.addEventListener('click', hideToast);
  // WCAG 2.2.1: pause auto-dismiss while pointer or keyboard focus is on the toast
  toastEl.addEventListener('pointerenter', () => clearTimeout(toastTimer));
  toastEl.addEventListener('pointerleave', () => { if (!toastEl.hidden) scheduleToastDismiss(3000); });
  toastEl.addEventListener('focusin', () => clearTimeout(toastTimer));
  toastEl.addEventListener('focusout', () => { if (!toastEl.hidden) scheduleToastDismiss(3000); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !toastEl.hidden) hideToast(); });
}

form.addEventListener('submit', e => {
  e.preventDefault();
  let firstBad = null, badCount = 0;
  $$('.form-control', form).forEach(i => {
    const ok = i.checkValidity() && i.value.trim() !== '';
    i.classList.toggle('is-invalid', !ok);
    ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true');
    if (!ok) { badCount++; if (!firstBad) firstBad = i; }
  });
  if (firstBad) {
    fstat.className = 'mt-3 invalid-feedback d-block';
    fstat.textContent = `Please fix the ${badCount} ${badCount === 1 ? 'error' : 'errors'} in the form before sending.`;
    firstBad.focus();
    return;
  }
  const senderName = $('#name').value.trim();
  fstat.textContent = '';
  showSuccessToast(senderName);
  form.reset();
});
$$('.form-control', form).forEach(i => i.addEventListener('input', () => {
  if (i.classList.contains('is-invalid') && i.checkValidity() && i.value.trim()) { i.classList.remove('is-invalid'); i.removeAttribute('aria-invalid'); }
}));

/* Reset text size only */
$('#fontReset').addEventListener('click', () => {
  prefs = { ...prefs, font: 100 };
  applyPrefs(prefs);
  fontOut.textContent = '100%';
  $('#fontReset').focus();
});

/* ---------- Decorative cursor spotlight (skipped when motion is reduced) ---------- */
document.addEventListener('pointermove', e => {
  if (motionOff()) return;
  const card = e.target.closest && e.target.closest('.card');
  if (card) {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }
  const hero = $('#home');
  const hr = hero.getBoundingClientRect();
  if (e.clientY >= hr.top && e.clientY <= hr.bottom) {
    hero.style.setProperty('--hx', (e.clientX - hr.left) + 'px');
    hero.style.setProperty('--hy', (e.clientY - hr.top) + 'px');
  }
}, { passive: true });

/* ---------- Calm, cognitive-friendly hero hover dot-glow (no swirling/repelling) ---------- */
(() => {
  const hero = $('#home');
  const canvas = hero && $('.hero-particles', hero);
  if (!hero || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, dots = [], raf = 0, inView = true, hoverFade = 0;
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };

  function build() {
    const r = hero.getBoundingClientRect();
    w = Math.max(1, Math.floor(r.width));
    h = Math.max(1, Math.floor(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spacing = 32;
    dots = [];
    for (let y = spacing * 0.5; y < h; y += spacing) {
      for (let x = spacing * 0.5; x < w; x += spacing) {
        dots.push({ x, y });
      }
    }
  }

  function disabled() {
    return motionOff() || root.dataset.contrast === 'high' || root.dataset.reflow === 'on' || document.hidden || !inView;
  }

  function tick() {
    raf = 0;
    if (disabled()) { hoverFade = 0; ctx.clearRect(0, 0, w, h); return; }

    const targetFade = mouse.active ? 1 : 0;
    hoverFade += (targetFade - hoverFade) * 0.08;
    if (hoverFade < 0.005 && !mouse.active) {
      hoverFade = 0;
      ctx.clearRect(0, 0, w, h);
      return;
    }

    ctx.clearRect(0, 0, w, h);

    if (mouse.active) {
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
    }

    const dark = root.dataset.theme === 'dark';
    const radius = 240;

    // Soft, single-tone ambient halo around the pointer
    const halo = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, radius);
    halo.addColorStop(0, dark ? `rgba(103,232,249,${0.10 * hoverFade})` : `rgba(67,56,202,${0.08 * hoverFade})`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // Calm, stationary dots that gently illuminate near the pointer (no movement or spinning)
    ctx.fillStyle = dark ? '#a5f3fc' : '#4338ca';
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      const dist = Math.hypot(d.x - mouse.x, d.y - mouse.y);
      if (dist >= radius) continue;
      const t = 1 - dist / radius;
      const smooth = t * t * (3 - 2 * t); // smoothstep falloff
      const alpha = hoverFade * smooth * (dark ? 0.34 : 0.28);
      if (alpha < 0.01) continue;

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.3 + smooth * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Stop loop once pointer settled and faded out
    const moving = mouse.active && (Math.abs(mouse.tx - mouse.x) > 0.3 || Math.abs(mouse.ty - mouse.y) > 0.3);
    const fading = Math.abs(targetFade - hoverFade) > 0.005;
    if (moving || fading) raf = requestAnimationFrame(tick);
  }

  function kick() {
    if (!raf && !disabled()) raf = requestAnimationFrame(tick);
  }

  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    mouse.tx = e.clientX - r.left;
    mouse.ty = e.clientY - r.top;
    if (!mouse.active) { mouse.x = mouse.tx; mouse.y = mouse.ty; mouse.active = true; }
    kick();
  }, { passive: true });

  hero.addEventListener('pointerleave', () => { mouse.active = false; kick(); });

  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { build(); if (mouse.active) kick(); }) : null;
  if (ro) ro.observe(hero); else addEventListener('resize', () => { build(); if (mouse.active) kick(); });

  const vio = new IntersectionObserver(es => {
    inView = es[0].isIntersecting;
    if (!inView && !mouse.active) ctx.clearRect(0, 0, w, h);
  }, { threshold: 0.01 });
  vio.observe(hero);

  document.addEventListener('visibilitychange', () => { if (document.hidden) { mouse.active = false; hoverFade = 0; ctx.clearRect(0, 0, w, h); } });
  new MutationObserver(() => { if (disabled()) { hoverFade = 0; ctx.clearRect(0, 0, w, h); } }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion', 'data-contrast', 'data-reflow'] });

  build();
})();
