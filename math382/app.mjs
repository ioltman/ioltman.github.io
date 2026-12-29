import { $, color, clamp, plane, drag, bind, val, mathOut, complexTex, DEG } from './plane.mjs?v=20261229-2';
import { C, mul, abs, polar, roots } from './math.mjs?v=20261229-2';
import { renderMath } from './typeset.mjs?v=20261229-2';

function multiplication(){
  const defaults={x:2,y:1,r:1.5,t:60};let s={...defaults};const p=plane('plot',6);
  function draw(){
    const z=C(s.x,s.y),a=polar(s.r,s.t*DEG),w=mul(a,z);p.clear();p.circle(C(),1,'#c7c2cc',true);
    p.line(C(),z,color.z);p.line(C(),a,color.a);p.line(C(),w,color.w,true);
    p.point(w,'az',color.w);p.point(z,'z',color.z,'z');p.point(a,'a',color.a,'a');
    val('zx',s.x);val('zy',s.y);val('radius',s.r);val('angle',s.t,'°');
    mathOut('z-out',complexTex(z));mathOut('a-out',complexTex(a));mathOut('w-out',complexTex(w));
    mathOut('argument-identity',abs(z)*abs(a)<1e-12
      ? String.raw`\arg(0)\text{ is undefined}`
      : String.raw`\begin{aligned}\arg(az)&\equiv\arg(a)+\arg(z)\\&\pmod{2\pi}\end{aligned}`);
  }
  bind('zx',v=>{s.x=clamp(v,-2,2);draw();});bind('zy',v=>{s.y=clamp(v,-2,2);draw();});
  bind('radius',v=>{s.r=v;draw();});bind('angle',v=>{s.t=v;draw();});
  drag(p,(id,z)=>{if(id==='z'){s.x=+clamp(z.x,-2,2).toFixed(2);s.y=+clamp(z.y,-2,2).toFixed(2);}else{s.r=+Math.min(2,abs(z)).toFixed(2);s.t=+ (Math.atan2(z.y,z.x)/DEG).toFixed(1);}draw();});
  $('reset').addEventListener('click',()=>{s={...defaults};draw();});draw();
}
function rootDemo(){
  const defaults={n:3,r:2,t:90};let s={...defaults};const p=plane('plot',2.5);
  function draw(){
    const list=roots(s.r,s.t*DEG,s.n),rho=s.r**(1/s.n);p.clear();p.circle(C(),rho,'#c7c2cc',true);
    if(list.length>1)p.path([...list,list[0]],'#d8cde5');
    list.forEach((z,k)=>{p.line(C(),z,'#e2dbe9');p.point(z,s.r===0?'0':`z_{${k}}`,color.z);});
    val('n',s.n);val('radius',s.r);val('angle',s.t,'°');mathOut('w-out',complexTex(polar(s.r,s.t*DEG)));mathOut('mod-out',+rho.toFixed(3));
    mathOut('root-formula',s.r===0?'z = 0':String.raw`\begin{gathered}z_k=\lvert w\rvert^{1/n}\exp\!\left(\frac{i(\arg w+2\pi k)}{n}\right)\\ k=0,\ldots,${s.n-1}\end{gathered}`);
    mathOut('multiplicity',s.r===0?String.raw`\text{One root, multiplicity }${s.n}.`:'');
    $('root-list').replaceChildren(...list.map((z,k)=>{const li=document.createElement('li'),label=document.createElement('span'),value=document.createElement('span');renderMath(label,`z_{${k}}`);renderMath(value,complexTex(z));li.append(label,value);return li;}));
  }
  bind('n',v=>{s.n=v;draw();});bind('radius',v=>{s.r=v;draw();});bind('angle',v=>{s.t=v;draw();});
  $('reset').addEventListener('click',()=>{s={...defaults};draw();});draw();
}

const demo=document.body.dataset.demo;
if (demo==='multiplication') multiplication();
if (demo==='roots') rootDemo();
if (demo==='open-sets' || demo==='limits') {
  import('./explore.mjs?v=20261229-2').then(({openSets,limits})=>{
    if (demo==='open-sets') openSets();
    else limits();
  });
}

if (demo==='sphere') import('./sphere.mjs?v=20261229-2').then(({sphere})=>sphere());
