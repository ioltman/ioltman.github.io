export const C = (x = 0, y = 0) => ({x, y});
export const add = (a, b) => C(a.x + b.x, a.y + b.y);
export const sub = (a, b) => C(a.x - b.x, a.y - b.y);
export const mul = (a, b) => C(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
export const abs = z => Math.hypot(z.x, z.y);
export const conj = z => C(z.x, -z.y);
export const polar = (r, t) => C(r * Math.cos(t), r * Math.sin(t));
export function div(a, b) {
  const d = b.x * b.x + b.y * b.y;
  if (d < 1e-24) return null;
  return C((a.x * b.x + a.y * b.y) / d, (a.y * b.x - a.x * b.y) / d);
}
export function roots(r, t, n) {
  if (r === 0) return [C()];
  return Array.from({length:n}, (_, k) => polar(r ** (1/n), (t + 2*Math.PI*k)/n));
}
export function transform(name, a = C(.5,0)) {
  const one=C(1), zero=C();
  if (name === 'reciprocal') return {a:zero,b:one,c:one,d:zero};
  if (name === 'translation') return {a:one,b:one,c:zero,d:one};
  if (name === 'disk') return {a:one,b:C(-a.x,-a.y),c:C(-a.x,a.y),d:one};
  return {a:one,b:C(-1),c:one,d:one};
}
export const mobius = (z, m) => div(add(mul(m.a,z),m.b),add(mul(m.c,z),m.d));
export const pole = m => div(C(-m.d.x,-m.d.y),m.c);
export function imageShape(center, radius, m) {
  const p=pole(m);
  return p && Math.abs(abs(sub(p,center))-radius)<1e-8 ? 'Line' : 'Circle';
}
export function format(z) {
  if (z === null) return '∞';
  const f=v=>Math.abs(v)<.0005?'0':Number(v.toFixed(3)).toString().replace('-', '−');
  return `${f(z.x)} ${z.y < -.0005 ? '−' : '+'} ${f(Math.abs(z.y))}i`;
}
