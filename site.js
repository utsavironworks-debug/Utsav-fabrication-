// Fills the grey photo boxes on public pages with the photos you uploaded in the admin area.
import { supabase, configured, publicUrl } from '/db.js';
import { ready } from '/i18n.js';
await ready;
import('/animations.js').catch(() => { /* animations are optional */ });

async function applySiteImages() {
  const slots = Array.from(document.querySelectorAll('[data-slot]'));
  if (!configured || slots.length === 0) return;
  const { data, error } = await supabase.from('site_images').select('*');
  if (error || !data) return;
  const rows = Object.fromEntries(data.map((r) => [r.slot_key, r]));

  slots.forEach((box) => {
    const r = rows[box.dataset.slot];
    if (!r || !(r.desktop_path || r.mobile_path)) return;      // keep the grey placeholder
    const desktop = r.desktop_path ? publicUrl('site-images', r.desktop_path) : null;
    const mobile = r.mobile_path ? publicUrl('site-images', r.mobile_path) : desktop;

    const pic = document.createElement('picture');
    if (mobile) {
      const s = document.createElement('source');
      s.media = '(max-width: 768px)';
      s.srcset = mobile;
      pic.appendChild(s);
    }
    const img = document.createElement('img');
    img.src = desktop || mobile;
    img.alt = r.alt_text || box.dataset.alt || '';
    img.loading = box.dataset.slot === 'home_hero' ? 'eager' : 'lazy';
    pic.appendChild(img);
    box.replaceChildren(pic);
    box.classList.add('has-image');
  });
}
applySiteImages();
