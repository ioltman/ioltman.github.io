import {C,add,sub,mul,abs,polar,roots,transform,mobius,pole,imageShape,format} from './math.mjs';

const $=id=>document.getElementById(id), TAU=2*Math.PI, DEG=Math.PI/180;
const color={z:'#4e2a84',a:'#ad4c00',w:'#00796b',grid:'#ece9ef',axis:'#aaa5af',text:'#6b6570'};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const svgNS='http://www.w3.org/2000/svg';
function node(tag,attrs={},text='') {
  const e=document.createElementNS(svgNS,tag);
  for(const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
  if(text)e.textContent=text;
  return e;
}
function plane(id,bound) {
  const svg=$(id), scale=180/bound;
  const xy=z=>[210+z.x*scale,210-z.y*scale];
  const layer=node('g');
  const defs=node('defs'), clip=node('clipPath',{id:`clip-${id}`});
  clip.append(node('rect',{x:24,y:24,width:372,height:372}));defs.append(clip);svg.append(defs);
  const grid=node('g');
  const tick=bound>4?2:1;
  for(let t=-Math.floor(bound);t<=Math.floor(bound);t+=tick){
    if(t===0)continue;
    const [x,y]=xy(C(t,t));
    grid.append(node('line',{x1:x,y1:30,x2:x,y2:390,stroke:color.grid}));
    grid.append(node('line',{x1:30,y1:y,x2:390,y2:y,stroke:color.grid}));
    grid.append(node('text',{x,y:226,fill:color.text,'font-size':11,'text-anchor':'middle'},String(t)));
    grid.append(node('text',{x:201,y:y+4,fill:color.text,'font-size':11,'text-anchor':'end'},String(t)));
  }
  grid.append(node('line',{x1:24,y1:210,x2:397,y2:210,stroke:color.axis,'stroke-width':1.2}));
  grid.append(node('line',{x1:210,y1:24,x2:210,y2:397,stroke:color.axis,'stroke-width':1.2}));
  grid.append(node('text',{x:394,y:203,fill:color.text,'font-size':12,'text-anchor':'end'},'Re'));
  grid.append(node('text',{x:218,y:22,fill:color.text,'font-size':12},'Im'));
  layer.setAttribute('clip-path',`url(#clip-${id})`);svg.append(grid,layer);
  return {
    svg,xy,scale,bound,clear:()=>layer.replaceChildren(),
    coordinates:e=>{const b=svg.getBoundingClientRect();return C(((e.clientX-b.left)*420/b.width-210)/scale,(210-(e.clientY-b.top)*420/b.height)/scale);},
    circle(center,r,stroke,dashed=false){const [cx,cy]=xy(center);layer.append(node('circle',{cx,cy,r:r*scale,fill:'none',stroke,'stroke-width':2,'stroke-dasharray':dashed?'5 5':''}));},
    line(a,b,stroke,dashed=false){const [x1,y1]=xy(a),[x2,y2]=xy(b);layer.append(node('line',{x1,y1,x2,y2,stroke,'stroke-width':2,'stroke-dasharray':dashed?'5 4':''}));},
    path(points,stroke){
      let d='',last=null;
      for(const p of points){
        if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||abs(p)>100*bound){last=null;continue;}
        const [x,y]=xy(p);
        d+=`${last&&abs(sub(p,last))<20*bound?'L':'M'}${x.toFixed(2)},${y.toFixed(2)} `;last=p;
      }
      layer.append(node('path',{d,fill:'none',stroke,'stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'}));
    },
    point(z,label,stroke,dragId=null){
      if(!z||Math.abs(z.x)>bound+.1||Math.abs(z.y)>bound+.1)return;
      const [cx,cy]=xy(z),g=node('g',dragId?{'data-drag':dragId,style:'cursor:grab'}:{});
      if(dragId)g.append(node('circle',{cx,cy,r:16,fill:'transparent'}));
      g.append(node('circle',{cx,cy,r:5,fill:stroke,stroke:'#fff','stroke-width':2}));
      if(label)g.append(node('text',{x:cx+10,y:cy-10,fill:stroke,'font-size':15,'font-family':'Cambria,serif','paint-order':'stroke',stroke:'#fff','stroke-width':3,'stroke-linejoin':'round'},label));
      layer.append(g);
    },
    cross(z){if(!z||abs(z)>bound*1.4)return;const [x,y]=xy(z);layer.append(node('path',{d:`M${x-5},${y-5}l10,10m0,-10l-10,10`,stroke:'#7b7580','stroke-width':1.5,fill:'none'}));layer.append(node('text',{x:x+9,y:y+17,fill:color.text,'font-size':12},'pole'));}
  };
}
function drag(p,onMove){
  let active=null;
  p.svg.addEventListener('pointerdown',e=>{
    const target=e.target.closest('[data-drag]');if(!target)return;
    active=target.dataset.drag;p.svg.setPointerCapture(e.pointerId);e.preventDefault();
  });
  p.svg.addEventListener('pointermove',e=>{if(active)onMove(active,p.coordinates(e));});
  const end=()=>{active=null;};
  p.svg.addEventListener('pointerup',end);p.svg.addEventListener('pointercancel',end);p.svg.addEventListener('lostpointercapture',end);
}
function bind(id,handler){
  const input=$(id);
  input.addEventListener('input',()=>{if(input.value===''||!Number.isFinite(input.valueAsNumber))return;handler(input.valueAsNumber);});
  if(input.type==='number')input.addEventListener('blur',()=>{input.value=input.dataset.current;});
}
function val(id,v,suffix=''){
  const input=$(id);input.dataset.current=String(v);
  if(input.type!=='number'||document.activeElement!==input)input.value=v;
  if($(`${id}-value`))$(`${id}-value`).textContent=`${Number(v.toFixed(2))}${suffix}`;
}
const show=(id,v)=>{$(id).textContent=v;};

function multiplication(){
  const defaults={x:2,y:1,r:1.5,t:60};let s={...defaults};const p=plane('plot',6);
  function draw(){
    const z=C(s.x,s.y),a=polar(s.r,s.t*DEG),w=mul(a,z);p.clear();p.circle(C(),1,'#c7c2cc',true);
    p.line(C(),z,color.z);p.line(C(),a,color.a);p.line(C(),w,color.w,true);
    p.point(w,'az',color.w);p.point(z,'z',color.z,'z');p.point(a,'a',color.a,'a');
    val('zx',s.x);val('zy',s.y);val('radius',s.r);val('angle',s.t,'°');
    show('z-out',format(z));show('a-out',format(a));show('w-out',format(w));
    const identity=document.querySelector('.identities div:last-child');
    identity.textContent=abs(z)*abs(a)<1e-12?'arg(0) is undefined':'arg(az) ≡ arg(a) + arg(z) (mod 2π)';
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
    list.forEach((z,k)=>{p.line(C(),z,'#e2dbe9');p.point(z,s.r===0?'0':`z${String(k).split('').map(d=>'₀₁₂₃₄₅₆₇₈₉'[+d]).join('')}`,color.z);});
    val('n',s.n);val('radius',s.r);val('angle',s.t,'°');show('w-out',format(polar(s.r,s.t*DEG)));show('mod-out',+rho.toFixed(3));
    $('root-formula').innerHTML=s.r===0?'z = 0':`z<sub>k</sub> = |w|<sup>1/n</sup> exp(i(arg w + 2πk)/n),  k = 0, …, ${s.n-1}`;
    show('multiplicity',s.r===0?`One root, multiplicity ${s.n}.`:'');
    $('root-list').replaceChildren(...list.map((z,k)=>{const li=document.createElement('li'),label=document.createElement('span'),value=document.createElement('span');label.textContent=`z${String(k).split('').map(d=>'₀₁₂₃₄₅₆₇₈₉'[+d]).join('')}`;value.textContent=format(z);li.append(label,value);return li;}));
  }
  bind('n',v=>{s.n=v;draw();});bind('radius',v=>{s.r=v;draw();});bind('angle',v=>{s.t=v;draw();});
  $('reset').addEventListener('click',()=>{s={...defaults};draw();});draw();
}
function mobiusDemo(){
  const defaults={name:'cayley',x:.5,y:.3,r:.8,t:60,ar:.5,at:0};let s={...defaults};
  const source=plane('source',4),image=plane('image',4);
  function draw(){
    const a=polar(s.ar,s.at*DEG),m=transform(s.name,a),p=pole(m),center=C(s.x,s.y),z=add(center,polar(s.r,s.t*DEG)),w=mobius(z,m);
    source.clear();image.clear();source.circle(center,s.r,color.z);source.cross(p);source.line(center,z,'#cfc6db',true);
    source.point(center,'',color.z,'center');source.point(z,'z',color.a,'point');
    const points=Array.from({length:1601},(_,j)=>mobius(add(center,polar(s.r,TAU*j/1600)),m));
    image.path(points,color.z);image.point(w,'w',color.a);
    val('cx',s.x);val('cy',s.y);val('radius',s.r);val('angle',s.t,'°');val('a-radius',s.ar);val('a-angle',s.at,'°');$('transform').value=s.name;
    $('disk-parameters').hidden=s.name!=='disk';
    show('formula',({cayley:'w = (z − 1)/(z + 1)',reciprocal:'w = 1/z',translation:'w = z + 1',disk:'w = (z − a)/(1 − āz)'})[s.name]);
    show('z-out',format(z));show('w-out',format(w)+(w&&(Math.abs(w.x)>4||Math.abs(w.y)>4)?' (off view)':''));
    show('pole-out',format(p));show('shape-out',imageShape(center,s.r,m));
    $('through-pole').disabled=!p||abs(p)>4;
  }
  bind('cx',v=>{s.x=clamp(v,-2,2);draw();});bind('cy',v=>{s.y=clamp(v,-2,2);draw();});
  bind('radius',v=>{s.r=v;draw();});bind('angle',v=>{s.t=v;draw();});bind('a-radius',v=>{s.ar=v;draw();});bind('a-angle',v=>{s.at=v;draw();});
  $('transform').addEventListener('change',e=>{s.name=e.target.value;draw();});
  drag(source,(id,z)=>{if(id==='center'){s.x=+clamp(z.x,-2,2).toFixed(2);s.y=+clamp(z.y,-2,2).toFixed(2);}else{s.t=+(Math.atan2(z.y-s.y,z.x-s.x)/DEG).toFixed(1);}draw();});
  $('through-pole').addEventListener('click',()=>{const p=pole(transform(s.name,polar(s.ar,s.at*DEG)));if(!p)return;if(abs(p)<1e-8){s.x=1;s.y=0;s.r=1;}else{s.x=p.x/2;s.y=p.y/2;s.r=abs(p)/2;}draw();});
  $('reset').addEventListener('click',()=>{s={...defaults};draw();});draw();
}
({multiplication,roots:rootDemo,mobius:mobiusDemo})[document.body.dataset.demo]?.();
