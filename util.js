// Small helpers shared by the cart, checkout, quote and admin pages.

// Returns a clean 10-digit Indian mobile number, or null if it is not valid.
export function cleanPhone(raw) {
  let d = String(raw || '').replace(/[\s\-()]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
export const isPincode = (v) => /^[1-9]\d{5}$/.test(String(v || '').trim());
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
export const safeFileName = (name) => String(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'file';
export const rupees = (n) => 'Rs ' + Number(n).toLocaleString('en-IN');
export const shortRef = (id) => String(id).replace(/-/g, '').slice(0, 8).toUpperCase();
// WhatsApp link for a stored phone number such as +919909217930
export function waLinkFor(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  const num = digits.length === 10 ? '91' + digits : digits;
  return 'https://wa.me/' + num + (text ? '?text=' + encodeURIComponent(text) : '');
}
export const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh',
  'Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh',
  'Lakshadweep','Puducherry'];
