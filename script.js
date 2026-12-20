var btn = document.getElementById('menuBtn');
var nav = document.getElementById('nav');
if (btn && nav) {
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('open'); });
  });
}

// Cart count in the menu (works on every page)
function updateCartBadge() {
  var n = 0;
  try {
    var c = JSON.parse(localStorage.getItem('utsav_cart')) || [];
    c.forEach(function (i) { n += i && i.qty > 0 ? i.qty : 0; });
  } catch (e) { n = 0; }
  document.querySelectorAll('.cart-count').forEach(function (b) { b.textContent = n > 0 ? String(n) : ''; });
}
updateCartBadge();
document.addEventListener('cart:changed', updateCartBadge);
window.addEventListener('storage', updateCartBadge);
