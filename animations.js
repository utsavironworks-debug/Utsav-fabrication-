// Smooth, light animations. Only opacity/transform are animated, and everything is skipped
// when the visitor has "reduce motion" turned on in their phone settings.
import { supabase, configured } from '/db.js';
import { t, ready } from '/i18n.js';
await ready;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- scroll reveal ---------- */
const REVEAL = ['.section h2', '.section .bar', '.section .lead', '.grid > .card', '.contact-grid > .info-card', '.split > div',
  '.checklist', '.careers-band .container', '.page-hero .container', '.form-card', '.summary', '.cart-item', '.detail',
  '.legal h2', '.legal p', '.legal ul', '.thanks'].join(',');

let observer = null;
if (!reduce && 'IntersectionObserver' in window) {
  observer = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { show(en.target); observer.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
}

function show(el) {
  el.classList.add('visible');
  const done = () => { el.classList.remove('reveal', 'visible'); el.style.transitionDelay = ''; };
  el.addEventListener('transitionend', (e) => { if (e.target === el) done(); }, { once: true });
  setTimeout(done, 1300);                                 // safety: never leave an element hidden or half-animated
}

function mark(root) {
  if (!observer || root.nodeType !== 1) return;
  const found = [];
  if (root.matches(REVEAL)) found.push(root);
  root.querySelectorAll(REVEAL).forEach((n) => found.push(n));
  found.forEach((el) => {
    if (el.classList.contains('reveal')) return;
    if (el.parentElement && el.parentElement.closest('.reveal')) return;      // parent already animates
    const index = Array.prototype.indexOf.call(el.parentElement.children, el);
    el.style.transitionDelay = Math.min(index, 5) * 70 + 'ms';
    el.classList.add('reveal');
    observer.observe(el);
  });
}

if (observer) {
  mark(document.body);
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(mark)))
    .observe(document.body, { childList: true, subtree: true });
  setTimeout(() => document.querySelectorAll('.reveal').forEach(show), 5000);   // safety net
}

/* ---------- subtle hero parallax (large screens only) ---------- */
const hero = document.querySelector('.hero');
const heroBg = hero && hero.querySelector('.hero-bg');
if (heroBg && !reduce && innerWidth >= 900) {
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = Math.min(scrollY * 0.12, hero.offsetHeight * 0.05);
      heroBg.style.transform = 'translate3d(0,' + y + 'px,0)';
      ticking = false;
    });
  }, { passive: true });
}

/* ---------- counters: only real numbers from your database ---------- */
function animateCounter(node, target) {
  if (reduce) { node.textContent = String(target); return; }
  const start = performance.now(), ms = 1200;
  const tick = (now) => {
    const p = Math.min((now - start) / ms, 1);
    node.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function countRows(table) {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  return error || !count ? 0 : count;
}

async function initStats() {
  const band = document.getElementById('statsBand');
  if (!band || !configured) return;
  const values = { products: await countRows('products'), jobs: await countRows('jobs') };
  let any = false;
  band.querySelectorAll('[data-stat]').forEach((item) => {
    const n = values[item.dataset.stat];
    if (n > 0) { item.hidden = false; item.dataset.target = String(n); any = true; }
  });
  if (!any) return;
  band.hidden = false;
  const run = () => band.querySelectorAll('[data-stat]:not([hidden])').forEach((i) => animateCounter(i.querySelector('b'), Number(i.dataset.target)));
  if (observer) {
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(band);
  } else run();
}
initStats();

/* ---------- smooth page-to-page fade ---------- */
if (!reduce) {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    let url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;                                  // tel:, mailto:, WhatsApp, other sites
    if (url.pathname === location.pathname && url.search === location.search) return;   // same-page links (#contact)
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, 180);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('leaving'); });
}
