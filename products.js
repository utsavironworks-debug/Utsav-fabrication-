import { supabase, configured, publicUrl } from '/db.js';
import { addToCart } from '/cart.js';
import { t, ready, pick, getLang, dateLocale } from '/i18n.js';
await ready;

const WHATSAPP = '919909217930';
const PHONE_TEL = '+919909217930';
const PHONE_SHOW = '+91 99092 17930';
const STOCK = { in_stock: 'In stock', out_of_stock: 'Out of stock', made_to_order: 'Made to order' };

const $ = (sel) => document.querySelector(sel);
const waLink = (msg) => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = t(text);   // textContent keeps database text safe
  return e;
}


const imgUrl = (path) => publicUrl('product-images', path);
const priceText = (p) =>
  p.price_type === 'fixed' && p.price != null
    ? 'Rs ' + Number(p.price).toLocaleString('en-IN')
    : 'Price on request';
const sortedImages = (p) => (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order);

function photoBox(p, big) {
  const box = el('div', 'photo');
  const first = sortedImages(p)[0];
  if (first) {
    const img = document.createElement('img');
    img.src = imgUrl(first.image_path);
    img.alt = pick(p, 'name');
    img.loading = 'lazy';
    box.appendChild(img);
  } else {
    box.textContent = t('Photo coming soon');
  }
  return box;
}

function card(p) {
  const a = el('a', 'card');
  a.href = '/product.html?id=' + encodeURIComponent(p.id);
  const body = el('div', 'card-body');
  body.append(el('h3', '', pick(p, 'name')));
  if (pick(p, 'description')) body.append(el('p', '', pick(p, 'description').slice(0, 110)));
  body.append(el('p', 'price', priceText(p)));
  a.append(photoBox(p), body);
  return a;
}

function showLoading(target) {
  const p = el('p', 'muted');
  p.append(el('span', 'spinner'), document.createTextNode(t('Loading products...')));
  target.replaceChildren(p);
}

function showProblem(target, text) {
  target.replaceChildren(el('p', 'muted', text));
}

/* ---------------- Product list page ---------------- */
async function initList() {
  const grid = $('#grid');
  const empty = $('#empty');
  const search = $('#search');
  const chips = $('#chips');
  if (!configured) { showProblem(grid, 'Website is not connected to the database yet (config.js).'); return; }

  let category = new URLSearchParams(location.search).get('category') || '';

  const { data: cats } = await supabase.from('categories').select('slug,name_en,name_hi,name_gu').order('sort_order');
  function drawChips() {
    chips.replaceChildren();
    const all = [{ slug: '', name_en: 'All' }, ...(cats || [])];
    all.forEach((c) => {
      const b = el('button', 'chip' + (c.slug === category ? ' active' : ''), pick(c, 'name'));
      b.type = 'button';
      b.addEventListener('click', () => {
        category = c.slug;
        history.replaceState(null, '', category ? '?category=' + encodeURIComponent(category) : location.pathname);
        drawChips();
        render();
      });
      chips.appendChild(b);
    });
  }

  async function render() {
    showLoading(grid);
    empty.hidden = true;
    let q = supabase
      .from('products')
      .select('id,product_code,name_en,name_hi,name_gu,description_en,description_hi,description_gu,price_type,price,stock_status,product_images(image_path,sort_order)')
      .order('created_at', { ascending: false });
    if (category) q = q.eq('category', category);
    const term = search.value.trim();
    if (term) q = q.ilike('name_en', '%' + term + '%');
    const { data, error } = await q;
    if (error) { showProblem(grid, 'Could not load products. Please try again.'); console.error(error); return; }
    grid.replaceChildren(...data.map(card));
    empty.hidden = data.length > 0;
  }

  let timer;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 300); });
  drawChips();
  render();
}

/* ---------------- Product detail page ---------------- */
async function initDetail() {
  const box = $('#detail');
  if (!configured) { showProblem(box, 'Website is not connected to the database yet (config.js).'); return; }
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { showProblem(box, 'Product not found.'); return; }

  const { data: p, error } = await supabase
    .from('products')
    .select('*, product_images(image_path,sort_order)')
    .eq('id', id)
    .maybeSingle();
  if (error || !p) { showProblem(box, 'Product not found.'); return; }

  document.title = pick(p, 'name') + ' - UTSAV FABRICATION';
  const wrap = el('div', 'detail');

  // photos
  const gallery = el('div', 'gallery');
  const main = photoBox(p, true);
  gallery.appendChild(main);
  const imgs = sortedImages(p);
  if (imgs.length > 1) {
    const thumbs = el('div', 'thumbs');
    imgs.forEach((im) => {
      const t = document.createElement('img');
      t.src = imgUrl(im.image_path);
      t.alt = p.name_en;
      t.addEventListener('click', () => {
        main.replaceChildren(Object.assign(document.createElement('img'), { src: t.src, alt: pick(p, 'name') }));
      });
      thumbs.appendChild(t);
    });
    gallery.appendChild(thumbs);
  }

  // text
  const info = el('div', 'detail-info');
  info.append(el('p', 'eyebrow', p.product_code));
  info.append(el('h1', '', pick(p, 'name')));
  info.append(el('p', 'price big', priceText(p)));
  if (pick(p, 'description')) info.append(el('p', 'lead', pick(p, 'description')));

  const specs = [
    ['Material', p.material],
    ['Dimensions', p.dimensions],
    ['Finishing', p.finishing],
    ['Availability', STOCK[p.stock_status]],
    ['Minimum order', p.min_order_qty > 1 ? p.min_order_qty + ' ' + t('pcs') : null],
    ['Customization', p.is_customizable ? 'Available' : null],
  ].filter((r) => r[1]);                     // show only information that really exists
  if (specs.length) {
    const table = el('table', 'specs');
    specs.forEach(([k, v]) => {
      const tr = document.createElement('tr');
      tr.append(el('th', '', k), el('td', '', v));
      table.appendChild(tr);
    });
    info.append(table);
  }

  // buy box: fixed-price products can be added to the cart, others need a quotation
  const canBuy = p.price_type === 'fixed' && p.price != null && p.stock_status !== 'out_of_stock';
  const buy = el('div', 'buy-box');
  if (canBuy) {
    const minQ = p.min_order_qty || 1;
    const qwrap = el('div', 'qty');
    const minus = el('button', '', '\u2212'); minus.type = 'button'; minus.setAttribute('aria-label', t('Decrease'));
    const num = el('span', '', String(minQ));
    const plus = el('button', '', '+'); plus.type = 'button'; plus.setAttribute('aria-label', t('Increase'));
    let qty = minQ;
    minus.addEventListener('click', () => { qty = Math.max(minQ, qty - 1); num.textContent = String(qty); });
    plus.addEventListener('click', () => { qty = Math.min(9999, qty + 1); num.textContent = String(qty); });
    qwrap.append(minus, num, plus);
    const add = el('button', 'btn btn-primary', 'Add to Cart'); add.type = 'button';
    const done = el('p', 'hint');
    add.addEventListener('click', () => {
      addToCart(p.id, qty);
      done.textContent = t('Added to your cart.') + ' ';
      const go = el('a', '', 'View cart'); go.href = '/cart.html'; go.style.fontWeight = '700';
      done.appendChild(go);
    });
    buy.append(qwrap, add, done);
    if (minQ > 1) buy.append(el('p', 'hint', t('Minimum order:') + ' ' + minQ));
  } else if (p.stock_status === 'out_of_stock') {
    buy.append(el('p', '', 'This product is currently out of stock. Contact us for availability.'));
  } else {
    buy.append(el('p', '', 'Price depends on size and requirements. Request a quotation and we will reply with a price.'));
  }
  const qa = el('a', 'btn ' + (canBuy ? 'btn-dark' : 'btn-primary'), 'Request Quotation');
  qa.href = '/quote.html?product=' + encodeURIComponent(p.id);
  qa.style.marginTop = '.8rem';
  buy.append(qa);
  info.append(buy);

  const row = el('div', 'btn-row');
  const q = el('a', 'btn btn-light', 'Ask on WhatsApp');
  q.style.cssText = 'background:#fff;border-color:#cfcfcf;color:#0B0B0B';
  q.href = waLink('Hello UTSAV FABRICATION, I want a quotation for: ' + p.name_en + ' (' + p.product_code + ')');
  const c = el('a', 'btn btn-dark', t('Call') + ' ' + PHONE_SHOW);
  c.href = 'tel:' + PHONE_TEL;
  row.append(q, c);
  info.append(row);

  wrap.append(gallery, info);
  box.replaceChildren(wrap);
}

if ($('#grid')) initList();
if ($('#detail')) initDetail();
