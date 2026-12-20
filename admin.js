// Shared helpers for all admin pages.
import { supabase, configured, publicUrl } from '/db.js';
export { supabase, configured, publicUrl };

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function say(target, text, kind) {
  target.className = 'msg ' + (kind || '');
  target.textContent = text || '';
}

// Checks the visitor is a logged-in staff member. Real protection comes from the database rules;
// this check just sends strangers to the login page.
export async function requireRole(active, allowed = ['admin']) {
  if (!configured) {
    document.body.textContent = 'Website is not connected to the database yet. Fill in config.js first.';
    return null;
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.replace('/admin-login.html'); return null; }
  const { data: profile } = await supabase.from('profiles').select('role,full_name').eq('id', session.user.id).maybeSingle();
  if (!profile || !['admin', 'hr'].includes(profile.role)) {
    await supabase.auth.signOut();
    location.replace('/admin-login.html');
    return null;
  }
  if (!allowed.includes(profile.role)) {                       // staff member without access to this page
    location.replace(profile.role === 'hr' ? '/admin-applications.html' : '/admin.html');
    return null;
  }
  drawNav(active, profile.role);
  return { user: session.user, role: profile.role };
}

export async function logout() {
  await supabase.auth.signOut();
  location.replace('/admin-login.html');
}

function drawNav(active, role) {
  const bar = document.getElementById('adminbar');
  if (!bar) return;
  const both = ['admin', 'hr'];
  const links = [
    ['dashboard', '/admin.html', 'Dashboard', ['admin']],
    ['products', '/admin-products.html', 'Products', ['admin']],
    ['orders', '/admin-orders.html', 'Orders', ['admin']],
    ['quotes', '/admin-quotes.html', 'Quotations', ['admin']],
    ['jobs', '/admin-jobs.html', 'Vacancies', both],
    ['applications', '/admin-applications.html', 'Applications', both],
    ['photos', '/admin-images.html', 'Website photos', ['admin']],
  ].filter((l) => l[3].includes(role));
  const wrap = el('div', 'topbar');
  const inner = el('div', 'topbar-inner');
  const brand = el('a', 'brand');
  brand.href = role === 'hr' ? '/admin-applications.html' : '/admin.html';
  brand.append('UTSAV ', el('span', '', 'ADMIN'));
  const toggle = el('button', 'menu-toggle', '\u2630');
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'Menu');
  const nav = el('nav', 'topnav');
  links.forEach(([key, href, label]) => {
    const a = el('a', key === active ? 'active' : '', label);
    a.href = href;
    nav.appendChild(a);
  });
  const view = el('a', '', 'View website');
  view.href = '/index.html';
  const out = el('button', '', 'Log out');
  out.type = 'button';
  out.addEventListener('click', logout);
  nav.append(view, out);
  toggle.addEventListener('click', () => nav.classList.toggle('open'));
  inner.append(brand, toggle);
  wrap.append(inner, nav);
  bar.replaceChildren(wrap);
}

// Shrinks and converts a photo in the browser before upload (keeps the website fast).
export async function optimizeImage(file, maxWidth = 1600, quality = 0.82) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a photo (JPG, PNG or WebP).');
  if (file.size > 20 * 1024 * 1024) throw new Error('This photo is too big (maximum 20 MB).');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e1) {
    try { bmp = await createImageBitmap(file); }
    catch (e2) { throw new Error('This photo format is not supported. Please use JPG or PNG.'); }
  }
  const scale = Math.min(1, maxWidth / bmp.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const toBlob = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob('image/webp');
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') { blob = await toBlob('image/jpeg'); ext = 'jpg'; }
  if (!blob) throw new Error('Could not process this photo.');
  return { blob, ext, type: blob.type };
}
