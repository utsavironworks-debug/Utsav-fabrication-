// Three-language system: English (default), Hindi, Gujarati.
// The English text of the website is the key. lang/hi.json and lang/gu.json map English -> translation.
// If a translation is missing, the English text is shown (nothing breaks).
const SUPPORTED = ['en', 'hi', 'gu'];
let dictionary = {};

export function getLang() {
  let saved = 'en';
  try { saved = localStorage.getItem('lang') || 'en'; } catch (e) { /* storage blocked */ }
  return SUPPORTED.includes(saved) ? saved : 'en';
}

// Translate one piece of fixed website text.
export function t(text) {
  return Object.prototype.hasOwnProperty.call(dictionary, text) ? dictionary[text] : text;
}

// Pick the Hindi / Gujarati version of a database field (name, description, title) with English fallback.
export function pick(row, field) {
  const lang = getLang();
  return (lang !== 'en' && row[field + '_' + lang]) || row[field + '_en'] || '';
}

export const dateLocale = () => ({ en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' }[getLang()]);

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

function translateDom(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement;
      if (!p || ['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT'].includes(p.tagName)) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((n) => {
    const key = norm(n.nodeValue);
    if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
      const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = lead + dictionary[key] + trail;
    }
  });
  root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach((e) => {
    ATTRS.forEach((a) => {
      if (e.hasAttribute(a)) {
        const k = norm(e.getAttribute(a));
        if (Object.prototype.hasOwnProperty.call(dictionary, k)) e.setAttribute(a, dictionary[k]);
      }
    });
  });
}

function translateTitle() {
  document.title = document.title.split(' - ').map((part) => t(part.trim())).join(' - ');
}

function setupSelector(lang) {
  const sel = document.getElementById('lang-select');
  if (!sel) return;
  sel.value = lang;
  sel.addEventListener('change', () => {
    try { localStorage.setItem('lang', sel.value); } catch (e) { /* ignore */ }
    location.reload();
  });
}

async function init() {
  const lang = getLang();
  document.documentElement.lang = lang;
  if (lang !== 'en') {
    try {
      const res = await fetch('/lang-' + lang + '.json');
      if (res.ok) dictionary = await res.json();
    } catch (e) { console.error('Could not load language file', e); }
  }
  translateDom(document.body);
  translateTitle();
  setupSelector(lang);
}

// Every page awaits this before it builds its own content.
export const ready = new Promise((resolve) => {
  const run = () => init().then(resolve, resolve);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
});
