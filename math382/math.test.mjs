import test from 'node:test';
import assert from 'node:assert/strict';
import {C,abs,sub,mul,roots,transform,mobius,pole,imageShape} from './math.mjs';
const near=(a,b)=>assert.ok(abs(sub(a,b))<1e-9,`${JSON.stringify(a)} != ${JSON.stringify(b)}`);
test('multiplication rotates and scales, including zero',()=>{
  near(mul(C(1,1),C(0,2)),C(-2,2));near(mul(C(1,1),C()),C());
});
test('every displayed root solves its polynomial',()=>{
  for(const n of [2,3,7,12])for(const r of [.01,2,4])for(const t of [-Math.PI,0,1.7,Math.PI]){
    const zs=roots(r,t,n);assert.equal(zs.length,n);
    for(const z of zs){let value=C(1);for(let j=0;j<n;j++)value=mul(value,z);near(value,C(r*Math.cos(t),r*Math.sin(t)));}
  }
  assert.deepEqual(roots(0,1,5),[C()]);
});
test('Möbius poles and the circle-to-line transition',()=>{
  const m=transform('cayley');near(pole(m),C(-1));assert.equal(mobius(C(-1),m),null);
  assert.equal(imageShape(C(),1,m),'Line');assert.equal(imageShape(C(.5,.3),.8,m),'Circle');
  for(const t of [.2,.6,1,2]){const w=mobius(C(Math.cos(t),Math.sin(t)),m);assert.ok(Math.abs(w.x)<1e-9);}
  near(mobius(C(1,1),transform('reciprocal')),C(.5,-.5));
  assert.equal(pole(transform('translation')),null);
});
test('disk automorphisms preserve the unit circle',()=>{
  for(const a of [C(),C(.5),C(.3,-.6)]){
    const m=transform('disk',a);near(mobius(a,m),C());
    for(const t of [0,.2,1,3,5])assert.ok(Math.abs(abs(mobius(C(Math.cos(t),Math.sin(t)),m))-1)<1e-9);
  }
});
