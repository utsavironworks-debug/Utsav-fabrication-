// The shopping cart lives in the visitor's phone (localStorage). It stores only product ids and quantities.
// Prices are always read again from the database, so nobody can change a price by editing the cart.
const KEY = 'utsav_cart';

export function getCart() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(c) ? c.filter((i) => i && typeof i.id === 'string' && Number.isInteger(i.qty) && i.qty > 0) : [];
  } catch (e) { return []; }
}
function save(cart) {
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* storage blocked */ }
  document.dispatchEvent(new Event('cart:changed'));
}
export function addToCart(id, qty = 1) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (item) item.qty = Math.min(item.qty + qty, 9999); else cart.push({ id, qty: Math.min(qty, 9999) });
  save(cart);
}
export function setQty(id, qty) {
  save(getCart().map((i) => (i.id === id ? { ...i, qty } : i)).filter((i) => i.qty > 0));
}
export function removeFromCart(id) { save(getCart().filter((i) => i.id !== id)); }
export function clearCart() { save([]); }
