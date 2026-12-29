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
export function format(z) {
  if (z === null) return '∞';
  const f=v=>Math.abs(v)<.0005?'0':Number(v.toFixed(3)).toString().replace('-', '−');
  return `${f(z.x)} ${z.y < -.0005 ? '−' : '+'} ${f(Math.abs(z.y))}i`;
}

// Signed distance is positive inside. Tangency is allowed for an open test disc.
export function inspectSet(kind,z,r) {
  const ax=Math.abs(z.x), ay=Math.abs(z.y);
  let margin, member;
  if (kind==='disc'||kind==='pair') {
    const d=kind==='pair'?Math.min(abs(z),abs(sub(z,C(2)))):abs(z);
    margin=Math.abs(1-d)<1e-14?0:1-d;
    member=margin>0;
  } else {
    margin=1-Math.max(ax,ay);
    member=(kind==='open'?ax<1:ax<=1) && (kind==='closed'?ay<=1:ay<1);
  }
  const max=Math.max(0,margin);
  return {member, max, fits:r>0 && max>0 && r<=max+1e-12,
    location:margin>0?'Interior':margin===0?'Boundary':'Exterior'};
}

export function approach(kind,t,angle,curve=false) {
  const offset=curve?C(t,t*t):polar(t,angle);
  return add(kind==='poly'?C(2):C(),offset);
}

export function evaluate(kind,z) {
  if(kind==='poly') return add(mul(z,z),C(1));
  if(z.x===0 && z.y===0) return null;
  if(kind==='ratio') return div(conj(z),z);
  const u=z.x*z.x;
  return C(u*z.y/(u*u+z.y*z.y));
}

// |f(2+h)-5| <= |h|(4+|h|). Equality occurs for positive real h.
export const deltaFor=epsilon=>epsilon/(Math.sqrt(4+epsilon)+2);

export const sequenceTerm=n=>polar(2**(-n/2),n*Math.PI/4);
export function firstInside(epsilon) {
  if(!(epsilon>0)) throw new RangeError('Expected a positive radius');
  let n=1;
  while(2**(-n/2)>=epsilon) n++;
  return n;
}


// The polynomial is injective on D(2, delta) for delta <= 2.
// For the quotient the image is a circle and its farthest point is attained.
export function discTest(kind,d,e){
  const circle=kind==='ratio';
  const sup=circle?2:kind==='square'?d*d:d*(4+d);
  const exact=circle?null:kind==='square'?Math.sqrt(e):deltaFor(e);
  const fits=circle?e>2:d<=exact+1e-13;
  const witness=fits?null:circle?C(0,d/2):C((d+exact)/2);
  return {sup,exact,fits,witness};
}

export function discImage(kind,h){
  if(kind==='ratio')return evaluate('ratio',h);
  if(kind==='square')return mul(h,h);
  return add(C(5),mul(h,add(C(4),h)));
}

// The unit sphere meets the complex plane at the unit circle.
export function spherePoint(z){
  if(z===null)return [0,0,1];
  const d=1+z.x*z.x+z.y*z.y;
  return [2*z.x/d,2*z.y/d,1-2/d];
}

export function sphereView(yaw,tilt){
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.sin(tilt),v=Math.cos(tilt);
  return {
    project([x,y,h]){
      const b=s*x+c*y;
      return [c*x-s*y,u*b+v*h,-v*b+u*h];
    },
    onPlane(x,y){
      return C(c*x+s*y/u,-s*x+c*y/u);
    }
  };
}
