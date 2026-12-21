/* Compatibility shims for older browsers */
if (!('IntersectionObserver' in window)) {
  window.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) { this.cb([{ isIntersecting: true, target: el }]); } unobserve() { } disconnect() { }
  };
}
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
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
/* Contact form delivery via FormSubmit.co (free, no API key needed).
   Works on your live site (https://santhosh12-a11y.github.io/Portfolio/).
   On the very first submission, check santhosh.kumardev1201@gmail.com (and Spam)
   for the one-time "Activate Form" email from FormSubmit and click it. */
const CONTACT_ENDPOINT = 'https://formsubmit.co/ajax/santhosh.kumardev1201@gmail.com';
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

function showToast(kind, title, message, ms) {
  if (!toastEl) return;
  hideToast();
  toastEl.classList.toggle('a11y-toast-error', kind === 'error');
  const icon = toastEl.querySelector('.a11y-toast-icon i');
  if (icon) icon.className = kind === 'error' ? 'bi bi-exclamation-triangle-fill' : 'bi bi-check-circle-fill';
  // Brief tick ensures screen readers re-announce even on consecutive messages
  setTimeout(() => {
    toastTitle.textContent = title;
    toastMsg.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    scheduleToastDismiss(ms);
  }, 40);
}
function showSuccessToast(senderName) {
  showToast('success', 'Message sent successfully!', `Thank you, ${senderName}. Your message has been delivered — Santhosh K will get back to you soon.`, 5000);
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
  // Honeypot: real visitors never fill this hidden field
  const trap = form.querySelector('input[name="botcheck"]');
  if (trap && trap.checked) return;

  const senderName = $('#name').value.trim();
  const senderEmail = $('#email').value.trim();
  const senderMsg = $('#message').value.trim();
  const submitBtn = form.querySelector('button[type="submit"]');
  const idleLabel = submitBtn.textContent;

  fstat.className = 'mt-3';
  fstat.textContent = '';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';
  form.setAttribute('aria-busy', 'true');

  if (location.protocol === 'file:') {
    submitBtn.disabled = false;
    submitBtn.textContent = idleLabel;
    form.removeAttribute('aria-busy');
    fstat.className = 'mt-3 contact-fallback';
    fstat.innerHTML = 'Sending emails works only from your live website (<a href="https://santhosh12-a11y.github.io/Portfolio/#contact" target="_blank" rel="noopener">open live site<span class="visually-hidden"> (opens in a new tab)</span></a>), not from a local file. You can also email <a href="mailto:santhosh.kumardev1201@gmail.com">santhosh.kumardev1201@gmail.com</a> or message me on <a href="https://wa.me/919344281859" target="_blank" rel="noopener">WhatsApp<span class="visually-hidden"> (opens in a new tab)</span></a>.';
    showToast('error', 'Open the live site to send', 'Email delivery requires your hosted https link, not a local file.', 7000);
    return;
  }

  const submittedIST = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  }).format(new Date()) + ' IST';

  fetch(CONTACT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      Name: senderName,
      Email: senderEmail,
      Message: senderMsg,
      'Submitted (IST)': submittedIST,
      _subject: `Portfolio enquiry from ${senderName}`,
      _replyto: senderEmail,
      _captcha: 'false',
      _template: 'table'
    })
  })
    .then(r => r.json().catch(() => ({})).then(d => ({ ok: r.ok && (d.success === true || d.success === 'true'), d })))
    .catch(() => ({ ok: false, d: { message: 'network' } }))
    .then(({ ok, d }) => {
      submitBtn.disabled = false;
      submitBtn.textContent = idleLabel;
      form.removeAttribute('aria-busy');
      if (ok) {
        showSuccessToast(senderName);
        form.reset();
      } else if (d && d.message && /activat|confirm/i.test(d.message)) {
        fstat.className = 'mt-3 contact-fallback';
        fstat.textContent = 'Almost done! A one-time activation email has been sent to santhosh.kumardev1201@gmail.com (check Spam too). Click Activate Form, then send again.';
        showToast('error', 'One-time activation needed', 'Please check santhosh.kumardev1201@gmail.com and click the activation link from FormSubmit.', 10000);
      } else {
        // Never lose an enquiry: keep the text in the form and offer direct contact options
        fstat.className = 'mt-3 contact-fallback';
        fstat.innerHTML = 'Direct form submission is currently being updated—your message is still saved above. ' +
          'In the meantime, please reach out via email at ' +
          '<a href="mailto:santhosh.kumardev1201@gmail.com?subject=' + encodeURIComponent('Portfolio enquiry from ' + senderName) + '&body=' + encodeURIComponent(senderMsg) + '">santhosh.kumardev1201@gmail.com</a>' +
          ' or message me on <a href="https://wa.me/919344281859" target="_blank" rel="noopener">WhatsApp<span class="visually-hidden"> (opens in a new tab)</span></a>.';
        showToast('error', 'Contact form update in progress', 'Please use the Email or WhatsApp option to reach me directly—I\u2019ll respond promptly.', 10000);
      }
    });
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

/* =====================================================================
   NARRATOR: accessible text-to-speech reader
   WCAG: 1.1.1 / 1.3.1 (describes names, roles, states), 1.4.2 (pause / stop / volume),
   2.1.1 (keyboard), 2.1.4 (modifier shortcut only), 2.2.2 (pause), 3.1.2 (lang), 4.1.3 (status)
   ===================================================================== */
(() => {
  const synth = window.speechSynthesis;
  const sw = $('#optNarrator');
  if (!sw) return;
  const ui = {
    status: $('#narratorStatus'), voice: $('#narVoice'), rate: $('#narRate'), vol: $('#narVol'),
    focus: $('#narFocus'), hover: $('#narHover'), caps: $('#narCaptions'), hl: $('#narHighlight'), detail: $('#narDetail'),
    top: $('#narReadTop'), here: $('#narReadHere'), pause: $('#narPause'), stop: $('#narStop'),
    bar: $('#narratorBar'), cap: $('#narratorCaption'),
    bPrev: $('#nbPrev'), bPause: $('#nbPause'), bNext: $('#nbNext'), bStop: $('#nbStop'), bClose: $('#nbClose')
  };
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    sw.disabled = true;
    ui.status.textContent = 'Narrator is not supported in this browser. Please use a current version of Chrome, Edge, Safari or Firefox.';
    return;
  }

  const DEFAULTS = { voice: '', rate: '1', vol: '1', focus: true, hover: false, caps: true, hl: true, detail: true };
  let cfg = { ...DEFAULTS, ...store.get('narrator', {}) };
  let on = false, gen = 0, queue = [], qi = -1, mode = 'idle', paused = false, cur = null, hoverTimer = 0, lastHover = null;

  const CAND = 'h1,h2,h3,h4,h5,h6,p,li,dt,dd,a[href],button,input,textarea,select,img[alt],figcaption';
  const SKIP = '.visually-hidden,[aria-hidden="true"],[hidden],[inert],#a11yPanel,.a11y-toast-wrap,#narratorBar,.skip-link,#srGuide,#progress,.hero-particles,.offcanvas-backdrop';
  const HEAD = 'h1,h2,h3,h4,h5,h6';
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();

  /* ---------- Accessible name + description of any element ---------- */
  function textOf(n) {
    if (!n) return '';
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1) return '';
    if (n.getAttribute('aria-hidden') === 'true' || n.hidden) return '';
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden') return '';
    if (n.tagName === 'IMG') return n.getAttribute('alt') || '';
    if (n.tagName === 'BR') return ' ';
    let s = '';
    n.childNodes.forEach(c => { s += textOf(c); });
    return cs.display === 'inline' ? s : ' ' + s + ' ';
  }
  function nameOf(el) {
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { const t = clean(lb.split(/\s+/).map(id => textOf(document.getElementById(id))).join(' ')); if (t) return t; }
    const al = el.getAttribute('aria-label'); if (al) return clean(al);
    if (el.labels && el.labels.length) { const t = clean(textOf(el.labels[0])); if (t) return t; }
    if (el.tagName === 'IMG') return clean(el.getAttribute('alt'));
    const t = clean(textOf(el));
    return t || clean(el.getAttribute('title') || el.getAttribute('placeholder') || '');
  }
  const LANDMARK = { main: 'Main content', nav: 'Navigation landmark', footer: 'Footer landmark', header: 'Header landmark', aside: 'Complementary region', section: 'Region' };
  function describe(el, detail) {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || '').toLowerCase();
    const role = el.getAttribute('role');
    if (LANDMARK[tag]) {
      const lb = el.getAttribute('aria-labelledby');
      const l = lb ? clean(textOf(document.getElementById(lb))) : clean(el.getAttribute('aria-label') || '');
      return [LANDMARK[tag], l].filter(Boolean).join('. ');
    }
    let name = nameOf(el).replace(/\(required\)/ig, '');
    name = clean(name);
    if (name.length > 600) name = name.slice(0, 600) + '...';
    if (/^h[1-6]$/.test(tag)) return detail ? `Heading level ${tag[1]}. ${name}` : name;
    if (tag === 'img') return detail ? `Image. ${name || 'Decorative image'}` : name;
    if (tag === 'a') return detail ? `Link. ${name}` : name;
    if (tag === 'button') {
      const parts = [];
      if (!detail) return name;
      const h = el.closest(HEAD);
      if (h) parts.push(`Heading level ${h.tagName[1]}`);
      parts.push(name);
      if (el.hasAttribute('aria-expanded')) parts.push(`expandable button, ${el.getAttribute('aria-expanded') === 'true' ? 'expanded' : 'collapsed'}`);
      else if (el.hasAttribute('aria-pressed')) parts.push(`toggle button, ${el.getAttribute('aria-pressed') === 'true' ? 'pressed' : 'not pressed'}`);
      else parts.push('button');
      if (el.disabled) parts.push('unavailable');
      return parts.join('. ');
    }
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      const parts = [name];
      if (tag === 'input' && (type === 'checkbox' || type === 'radio')) {
        const isSwitch = role === 'switch';
        const st = el.checked ? 'on' : 'off';
        parts.push(detail ? (isSwitch ? `switch, ${st}` : `${type}, ${el.checked ? 'checked' : 'not checked'}`) : st);
      } else if (type === 'range') {
        parts.push(detail ? `slider, ${el.value}` : el.value);
      } else if (tag === 'select') {
        const opt = el.options[el.selectedIndex];
        parts.push(detail ? `combo box, ${opt ? opt.text : ''}` : (opt ? opt.text : ''));
      } else {
        if (detail) parts.push(tag === 'textarea' ? 'multi-line edit' : (type === 'search' ? 'search field' : 'edit text'));
        parts.push(el.value ? `contains ${el.value}` : 'empty');
      }
      if (el.required) parts.push('required');
      if (el.getAttribute('aria-invalid') === 'true') {
        const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/);
        const errId = ids.find(id => /Err$/.test(id));
        const msg = errId ? clean(textOf(document.getElementById(errId))) : '';
        parts.push('invalid' + (msg ? ': ' + msg : ''));
      }
      return parts.filter(Boolean).join('. ');
    }
    return name;
  }

  /* ---------- Speech engine (chunked, cancel-safe) ---------- */
  function currentVoice() {
    if (!cfg.voice) return null;
    return synth.getVoices().find(v => v.voiceURI === cfg.voice) || null;
  }
  function applyVoice(u) {
    const v = currentVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = document.documentElement.lang || 'en';
    u.rate = parseFloat(cfg.rate) || 1;
    u.volume = parseFloat(cfg.vol) || 1;
  }
  function chunk(text) {
    const parts = clean(text).match(/[^.!?:;]+[.!?:;]*\s*/g) || [];
    const out = []; let buf = '';
    parts.forEach(p => {
      if ((buf + p).length > 180 && buf) { out.push(buf.trim()); buf = p; } else buf += p;
    });
    if (buf.trim()) out.push(buf.trim());
    return out;
  }
  function caption(text) { if (ui.cap) ui.cap.textContent = text; }
  function speak(text, onEnd) {
    synth.cancel();
    const my = ++gen;
    const chunks = chunk(text);
    caption(clean(text));
    if (!chunks.length) { if (onEnd) onEnd(); return; }
    setTimeout(() => {
      if (my !== gen) return;
      chunks.forEach((c, i) => {
        const u = new SpeechSynthesisUtterance(c);
        applyVoice(u);
        if (i === chunks.length - 1) u.onend = () => { if (my === gen && onEnd) onEnd(); };
        synth.speak(u);
      });
    }, 30);
  }

  /* ---------- Highlight, queue, playback ---------- */
  function unmark() { if (cur) { cur.classList.remove('narrator-current'); cur = null; } }
  function mark(el) {
    unmark();
    if (!cfg.hl) return;
    el.classList.add('narrator-current'); cur = el;
  }
  const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  function buildQueue() {
    return [...document.querySelectorAll(CAND)].filter(el =>
      !el.closest(SKIP) && !el.querySelector(CAND) && visible(el) && describe(el, true).replace(/[.\s]/g, '').length);
  }
  function syncPause() {
    const label = paused ? 'Resume' : 'Pause';
    ui.pause.textContent = label;
    ui.bPause.setAttribute('aria-label', paused ? 'Resume narration' : 'Pause narration');
    ui.bPause.innerHTML = `<i class="bi bi-${paused ? 'play-fill' : 'pause-fill'}" aria-hidden="true"></i>`;
  }
  function stop() {
    gen++; synth.cancel();
    mode = 'idle'; paused = false; unmark(); syncPause();
  }
  function finish() {
    mode = 'idle'; unmark(); syncPause();
    speak('End of page.');
  }
  function playAt(i) {
    if (i < 0) i = 0;
    if (i >= queue.length) return finish();
    qi = i; mode = 'page'; paused = false; syncPause();
    const el = queue[i];
    mark(el);
    el.scrollIntoView({ block: 'center', behavior: motionOff() ? 'auto' : 'smooth' });
    speak(describe(el, ui.detail.checked), () => { if (mode === 'page' && !paused) playAt(i + 1); });
  }
  function startFrom(kind) {
    if (!on) setOn(true, false);
    queue = buildQueue();
    if (!queue.length) return;
    let i = 0;
    if (kind === 'here') {
      const a = document.activeElement;
      i = a ? queue.findIndex(el => el === a || el.contains(a) || a.contains(el)) : -1;
      if (i < 0) i = queue.findIndex(el => el.getBoundingClientRect().bottom > 100);
      if (i < 0) i = 0;
    }
    playAt(i);
  }
  function togglePause() {
    if (mode !== 'page') { ui.status.textContent = 'Nothing is being read. Use Read page from top.'; return; }
    if (!paused) { paused = true; gen++; synth.cancel(); syncPause(); ui.status.textContent = 'Narration paused.'; }
    else { paused = false; syncPause(); ui.status.textContent = 'Narration resumed.'; playAt(qi); }
  }
  function step(d) {
    if (!on) return;
    if (!queue.length) queue = buildQueue();
    playAt(qi < 0 ? 0 : qi + d);
  }

  /* ---------- On / off ---------- */
  function setOn(v, announce = true) {
    on = v; sw.checked = v;
    if (v) root.dataset.narrator = 'on'; else delete root.dataset.narrator;
    ui.bar.hidden = !v;
    ui.cap.hidden = !cfg.caps;
    ui.status.textContent = v ? 'Narrator is on.' : 'Narrator is off.';
    if (v) {
      if (announce) speak('Narrator on. I will describe each item as you move through the page. Use the controls at the bottom of the screen to pause or stop. Press Escape to stop speaking.');
    } else {
      stop(); caption('');
      if (announce) setTimeout(() => { const u = new SpeechSynthesisUtterance('Narrator off'); applyVoice(u); synth.speak(u); }, 60);
    }
  }

  /* ---------- Voices + saved options ---------- */
  function fillVoices() {
    const vs = synth.getVoices();
    if (!vs.length) return;
    const sorted = [...vs].sort((a, b) => (/^en/i.test(b.lang) - /^en/i.test(a.lang)) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
    ui.voice.innerHTML = '<option value="">Default voice</option>' +
      sorted.map(v => `<option value="${v.voiceURI.replace(/"/g, '&quot;')}">${v.name} (${v.lang})</option>`).join('');
    ui.voice.value = cfg.voice || '';
  }
  function saveCfg() { store.set('narrator', cfg); }
  function loadUi() {
    ui.rate.value = cfg.rate; ui.vol.value = cfg.vol;
    ui.focus.checked = cfg.focus; ui.hover.checked = cfg.hover; ui.caps.checked = cfg.caps;
    ui.hl.checked = cfg.hl; ui.detail.checked = cfg.detail;
    ui.cap.hidden = !cfg.caps;
    fillVoices();
  }
  loadUi();
  if (synth.addEventListener) synth.addEventListener('voiceschanged', fillVoices); else synth.onvoiceschanged = fillVoices;

  const bind = (el, key, isCheck) => el.addEventListener('change', () => {
    cfg[key] = isCheck ? el.checked : el.value; saveCfg();
    if (key === 'caps') ui.cap.hidden = !cfg.caps;
    if (key === 'hl' && !cfg.hl) unmark();
  });
  bind(ui.voice, 'voice'); bind(ui.rate, 'rate'); bind(ui.vol, 'vol');
  bind(ui.focus, 'focus', true); bind(ui.hover, 'hover', true); bind(ui.caps, 'caps', true);
  bind(ui.hl, 'hl', true); bind(ui.detail, 'detail', true);

  sw.addEventListener('change', () => setOn(sw.checked));
  ui.top.addEventListener('click', () => startFrom('top'));
  ui.here.addEventListener('click', () => startFrom('here'));
  ui.pause.addEventListener('click', togglePause);
  ui.stop.addEventListener('click', () => { stop(); ui.status.textContent = 'Narration stopped.'; });
  ui.bPrev.addEventListener('click', () => step(-1));
  ui.bNext.addEventListener('click', () => step(1));
  ui.bPause.addEventListener('click', togglePause);
  ui.bStop.addEventListener('click', () => { stop(); caption('Narration stopped.'); });
  ui.bClose.addEventListener('click', () => { setOn(false); sw.focus(); });
  const resetBtn = $('#a11yReset');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    cfg = { ...DEFAULTS }; saveCfg(); loadUi();
    if (on) setOn(false, false);
  });

  /* ---------- Announce what the user focuses, points at or activates ---------- */
  const announceable = el => el && el !== document.body && el !== document.documentElement;
  document.addEventListener('focusin', e => {
    if (!on || !cfg.focus || !announceable(e.target)) return;
    if (e.target.closest('#narratorBar')) return;
    if (mode === 'page') { stop(); }
    speak(describe(e.target, ui.detail.checked));
  });
  document.addEventListener('mouseover', e => {
    if (!on || !cfg.hover || mode === 'page') return;
    const el = e.target.closest && e.target.closest(CAND);
    if (!el || el === lastHover || el.closest(SKIP) && !el.closest('#a11yPanel') || el.querySelector(CAND)) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      lastHover = el;
      const t = describe(el, ui.detail.checked);
      if (clean(t)) { mark(el); speak(t); }
    }, 450);
  }, { passive: true });
  document.addEventListener('mouseout', () => { clearTimeout(hoverTimer); lastHover = null; }, { passive: true });
  document.addEventListener('click', e => {
    if (!on || !cfg.focus) return;
    const el = e.target.closest && e.target.closest('button,input[type="checkbox"],input[type="radio"]');
    if (!el || el.closest('#narratorBar') || el.closest('.narrator-actions') || el.id === 'optNarrator') return;
    setTimeout(() => speak(describe(el, ui.detail.checked)), 140);
  });
  document.addEventListener('keydown', e => {
    if (e.altKey && e.shiftKey && e.code === 'KeyN') { e.preventDefault(); setOn(!on); return; }
    if (e.key === 'Escape' && on && (mode !== 'idle' || synth.speaking)) { stop(); caption('Narration stopped.'); }
  });
  window.addEventListener('pagehide', () => synth.cancel());
})();
