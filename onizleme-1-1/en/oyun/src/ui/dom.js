export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (tag === 'button') e.type = 'button';
  return e;
}
export function txt(e, s) {
  if (e._t !== s) { e._t = s; e.textContent = s; }
}
export function cls(e, name, on) {
  const k = '_c_' + name;
  on = !!on;
  if (e[k] !== on) { e[k] = on; e.classList.toggle(name, on); }
}
export function attr(e, name, v) {
  const k = '_a_' + name;
  if (e[k] !== v) { e[k] = v; v == null ? e.removeAttribute(name) : e.setAttribute(name, v); }
}
// Bars slide a full-width fill inside a clipped track, so only transform changes.
export function bar(e, f, steps = 400) {
  const q = Math.round(Math.max(0, Math.min(1, f || 0)) * steps);
  if (e._q !== q) { e._q = q; e.style.transform = `translate3d(${(q / steps - 1) * 100}%,0,0)`; }
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const upper = (s) => String(s).toLocaleUpperCase('en');
