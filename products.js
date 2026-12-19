import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from '/config.js';

const WHATSAPP = '919909217930';
const PHONE_TEL = '+919909217930';
const PHONE_SHOW = '+91 99092 17930';
const STOCK = { in_stock: 'In stock', out_of_stock: 'Out of stock', made_to_order: 'Made to order' };

const $ = (sel) => document.querySelector(sel);
const waLink = (msg) => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;   // textContent keeps database text safe
  return e;
}

const configured = !SUPABASE_URL.includes('YOUR-') && !SUPABASE_KEY.includes('YOUR-');
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const imgUrl = (path) => supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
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
    img.alt = p.name_en;
    img.loading = 'lazy';
    box.appendChild(img);
  } else {
    box.textContent = 'Photo coming soon';
  }
  return box;
}

function card(p) {
  const a = el('a', 'card');
  a.href = '/product.html?id=' + encodeURIComponent(p.id);
  const body = el('div', 'card-body');
  body.append(el('h3', '', p.name_en));
  if (p.description_en) body.append(el('p', '', p.description_en.slice(0, 110)));
  body.append(el('p', 'price', priceText(p)));
  a.append(photoBox(p), body);
  return a;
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

  const { data: cats } = await supabase.from('categories').select('slug,name_en').order('sort_order');
  function drawChips() {
    chips.replaceChildren();
    const all = [{ slug: '', name_en: 'All' }, ...(cats || [])];
    all.forEach((c) => {
      const b = el('button', 'chip' + (c.slug === category ? ' active' : ''), c.name_en);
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
    showProblem(grid, 'Loading products...');
    empty.hidden = true;
    let q = supabase
      .from('products')
      .select('id,product_code,name_en,description_en,price_type,price,stock_status,product_images(image_path,sort_order)')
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

  document.title = p.name_en + ' - UTSAV FABRICATION';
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
        main.replaceChildren(Object.assign(document.createElement('img'), { src: t.src, alt: p.name_en }));
      });
      thumbs.appendChild(t);
    });
    gallery.appendChild(thumbs);
  }

  // text
  const info = el('div', 'detail-info');
  info.append(el('p', 'eyebrow', p.product_code));
  info.append(el('h1', '', p.name_en));
  info.append(el('p', 'price big', priceText(p)));
  if (p.description_en) info.append(el('p', 'lead', p.description_en));

  const specs = [
    ['Material', p.material],
    ['Dimensions', p.dimensions],
    ['Finishing', p.finishing],
    ['Availability', STOCK[p.stock_status]],
    ['Minimum order', p.min_order_qty > 1 ? p.min_order_qty + ' pcs' : null],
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

  const row = el('div', 'btn-row');
  const q = el('a', 'btn btn-primary', 'Request Quote on WhatsApp');
  q.href = waLink('Hello UTSAV FABRICATION, I want a quotation for: ' + p.name_en + ' (' + p.product_code + ')');
  const c = el('a', 'btn btn-dark', 'Call ' + PHONE_SHOW);
  c.href = 'tel:' + PHONE_TEL;
  row.append(q, c);
  info.append(row);

  wrap.append(gallery, info);
  box.replaceChildren(wrap);
}

if ($('#grid')) initList();
if ($('#detail')) initDetail();
