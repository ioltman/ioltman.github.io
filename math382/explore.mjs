import { discLab } from './discs.mjs?v=20261229-2';
import { $, color, clamp, node, plane, bind, val, mathOut, DEG } from './plane.mjs?v=20261229-2';
import { C, abs, sub, inspectSet, approach, evaluate, deltaFor, sequenceTerm, firstInside } from './math.mjs?v=20261229-2';

import {renderMath} from './typeset.mjs?v=20261229-2';

const clean=(v,places=3)=>Number(v.toFixed(places));
const text=(id,s)=>{$(id).textContent=s;};
const tex=String.raw;
function plot(id,...args){
  $(id).replaceChildren();
  return plane(id,...args);
}
function disc(p,z,r,stroke,opacity=.1){
  const [cx,cy]=p.xy(z);
  p.layer.append(node('circle',{cx,cy,r:r*p.scale,stroke,'stroke-width':1.8,
    'stroke-dasharray':'5 4',fill:stroke,'fill-opacity':opacity}));
}
function ring(p,z,c){
  const [cx,cy]=p.xy(z);
  p.layer.append(node('circle',{cx,cy,r:5,stroke:c,fill:'white','stroke-width':1.8}));
}
function interactive(svg,onMove){
  let target=null;
  svg.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    target=e.target.closest('[data-drag]')?.dataset.drag||'center';
    svg.setPointerCapture(e.pointerId);
    if(!e.target.closest('[data-drag]'))onMove(target,e);
    e.preventDefault();
  };
  svg.onpointermove=e=>{if(target&&svg.hasPointerCapture(e.pointerId))onMove(target,e);};
  svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=()=>{target=null;};
}
const descriptions={
  open:[tex`U=\{x+iy:|x|<1,\ |y|<1\}`,'Yes. Every point lies a positive distance from all four edges.'],
  closed:[tex`U=\{x+iy:|x|\le1,\ |y|\le1\}`,'No. The square contains its boundary, where every test disc reaches outside.'],
  mixed:[tex`U=\{x+iy:|x|\le1,\ |y|<1\}`,'No. The vertical sides belong to the set except for the corners. The horizontal sides are excluded, so this square is neither open nor closed.'],
  disc:[tex`U=D(0,1)`,'Yes. The gap between each point and the unit circle gives a positive radius.'],
  pair:[tex`U=D(0,1)\cup D(2,1)`,'Yes. Every point belongs to an open disc. The discs touch only at their boundaries, so the union is disconnected.']
};
export function openSets(){
  let z=C(.35,.2), r=.45, kind='open', p;
  function draw(){
    const {max,member,fits,location}=inspectSet(kind,z,r);
    const circles=kind==='disc'||kind==='pair', ink=fits?color.w:color.a;
    p.clear();
    if(circles){
      disc(p,C(),1,color.z,.08);
      if(kind==='pair')disc(p,C(2),1,color.z,.08);
    }else{
      const [x,y]=p.xy(C(-1,1));
      p.layer.append(node('rect',{x,y,width:p.scale*2,height:p.scale*2,fill:color.z,'fill-opacity':.08}));
      for(const a of [-1,1]){
        p.line(C(-1,a),C(1,a),color.z,kind!=='closed');
        p.line(C(a,-1),C(a,1),color.z,kind==='open');
        if(kind==='mixed')for(const b of [-1,1])ring(p,C(a,b),color.z);
      }
    }
    disc(p,z,r,ink,.16);
    const sign=z.x>(kind==='pair'?1:0)?-1:1;
    const handle=C(z.x+sign*r,z.y);
    p.line(z,handle,ink);
    p.point(handle,r>.18?'r':'',ink,'radius');
    p.point(z,'z_0',color.z,'center');
    val('x',z.x);val('y',z.y);
    $('radius').value=r;
    mathOut('radius-value',clean(r,5));
    $('fit').disabled=!max;
    text('location',location);
    for(const [id,yes] of [['inside',member],['fits',fits]]){
      text(id,yes?'Yes':'No');
      $(id).className=yes?'positive':'negative';
    }
    const distance=kind==='pair'?(z.x<1?'1-|z_0|':'1-|z_0-2|'):kind==='disc'?'1-|z_0|':tex`\min(1-|x_0|,1-|y_0|)`;
    const tangent=max>0&&Math.abs(max-r)<1e-12;
    text('reason',!max?(member?'A boundary point in the set':'The center is outside the set'):
      tangent?'The open disc just fits':fits?'The disc fits inside the set':'The radius is too large');
    mathOut('distance',max?tex`r_{\max}=`+distance+(Math.abs(max-clean(max,5))<1e-12?'=':tex`\approx`)+clean(max,5):tex`\text{No positive radius works.}`);
    text('why',!max?(member?'Every disc around this point contains points outside the square. Switch to the open square and compare membership.':
      'Every test disc contains its center. Move the center into the shaded region.'):
      tangent?'The circle touches the boundary. Its circumference is excluded from the open test disc, so every point of the disc still lies inside.':
      circles?'Measure the gap to the nearest point on the circle of the containing disc.':'The nearest side sets the largest radius. Compare the horizontal and vertical gaps.');
  }
  function choose(next){
    kind=next;$('set').value=kind;
    const pair=kind==='pair';
    p=plot('plot',pair?2.45:1.75,pair?1:0);
    $('x').min=pair?-1.3:-1.5;$('x').max=pair?3.3:1.5;
    $('y').min=-1.5;$('y').max=1.5;
    mathOut('formula',descriptions[kind][0]);
    text('classification',descriptions[kind][1]);
    move(z);
  }
  function move(q){
    z=C(clean(clamp(q.x,+$('x').min,+$('x').max),2),clean(clamp(q.y,-1.5,1.5),2));
    draw();
  }
  bind('x',x=>move(C(x,z.y)));bind('y',y=>move(C(z.x,y)));
  bind('radius',v=>{r=Math.max(.00001,clean(v,5));draw();});
  interactive($('plot'),(id,e)=>{
    const q=p.coordinates(e);
    if(id==='radius'){r=clean(clamp(abs(sub(q,z)),.001,1.5));draw();}
    else move(q);
  });
  $('set').onchange=e=>choose(e.target.value);
  $('fit').onclick=()=>{r=inspectSet(kind,z,r).max;draw();};
  $('edge').onclick=()=>move(C(1,0));
  $('reset').onclick=()=>{z=C(.35,.2);r=.45;document.querySelector('details').open=false;choose('open');};
  choose('open');
}

const examples={
  poly:{
    formula:tex`\lim_{z\to2}(z^2+1)`,
    question:'How close is close enough?',
    challenge:'Choose a tolerance, then approach from several directions. Can you leave the output disc while staying inside the input disc?',
    derivation:tex`\begin{aligned}|z^2-4|&=|z-2|\,|z+2|\\&\le |z-2|(4+|z-2|)\\\delta(4+\delta)&=\epsilon\end{aligned}`,
    answer:'Choose the input radius so the bound equals the tolerance. Every point strictly inside that disc maps inside the tolerance disc. This works in every direction, so the limit is five.'
  },
  ratio:{
    formula:tex`\lim_{z\to0}\frac{\bar z}{z}`,
    question:'Does the direction matter?',
    challenge:'Approach along the real axis. Switch to the imaginary axis at the same distance. Where did the output go?',
    derivation:tex`z=te^{i\theta}\quad\Longrightarrow\quad \bar z/z=e^{-2i\theta}`,
    answer:'On the real axis the quotient is one. On the imaginary axis it is negative one. Two paths give different values arbitrarily close to zero, so the limit does not exist.'
  },
  curve:{
    formula:tex`\lim_{(x,y)\to(0,0)}\frac{x^2y}{x^4+y^2}`,
    question:'Are straight lines enough?',
    challenge:'Try the axes and several diagonal lines. Then choose the parabola and approach the origin again.',
    derivation:tex`y=mx:\ \frac{mx}{x^2+m^2}\qquad y=x^2:\ \frac{x^4}{2x^4}=\frac12`,
    answer:'Every fixed line through the origin gives a limit of zero, including the vertical line. Along the parabola the value stays at one half. The limit does not exist.'
  },
  sequence:{
    formula:tex`z_n=\left(\frac{1+i}{2}\right)^n`,
    question:'When does the entire tail fit?',
    challenge:'Choose a smaller tolerance. Find the first term inside the disc and check whether any later term leaves it.',
    derivation:tex`|z_n|=\left(\frac{\sqrt2}{2}\right)^n=2^{-n/2}\longrightarrow 0`,
    answer:'Each step rotates the point by an eighth of a turn and multiplies its distance from the origin by a fixed factor smaller than one. Once a term enters the open disc, all later terms stay inside.'
  }
};
const angles={real:0,imag:90,diagonal:45};
const samples=Array.from({length:150},(_,i)=>10**(-3*i/149));
const scalar=v=>String(clean(v,6));
function value(z){
  if(Math.abs(z.y)<1e-12)return scalar(z.x);
  if(Math.abs(z.x)<1e-12)return scalar(z.y)+'i';
  return scalar(z.x)+(z.y<0?'-':'+')+scalar(Math.abs(z.y))+'i';
}

export function limits(){
  const discs=discLab();
  let s,source,image,frame;
  const tabs=document.querySelectorAll('[data-kind]');
  const paths=document.querySelectorAll('[data-path]');
  const sequence=()=>s.kind==='sequence';
  function stop(){
    cancelAnimationFrame(frame);frame=null;
    text('advance',sequence()?'Next term':'Approach');
  }
  function select(kind){
    s={kind,t:.78,angle:kind==='poly'?35:kind==='curve'?45:0,curve:false,epsilon:kind==='poly' ? .8 : .25,n:3};
    stop();
    const ex=examples[kind];
    for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.kind===kind);
    $('disc-lab').hidden=kind!=='discs';
    $('paths-lab').hidden=kind==='discs';
    if(kind==='discs'){discs();return;}
    mathOut('formula',ex.formula);
    text('question',ex.question);text('challenge',ex.challenge);
    mathOut('derivation',ex.derivation);text('answer',ex.answer);
    $('reveal').open=false;
    $('plots').classList.toggle('sequence',sequence());
    $('paths').hidden=$('image-panel').hidden=sequence();
    $('index-control').hidden=!sequence();
    $('epsilon-control').hidden=!(sequence()||kind==='poly');
    document.querySelector('[data-path=curve]').hidden=kind!=='curve';
    document.querySelector('[data-path=imag]').textContent=kind==='poly'?'Vertical':'Imaginary axis';
    mathOut('source-title',sequence()?'z_n':kind==='curve'?'z=x+iy':'z');
    text('plot-tip',sequence()?'The dashed circle bounds the open disc. Select a dot to inspect that term.':
      kind==='poly'?'Drag the purple point. The dashed circles show the input and output tolerances.':
      'Drag the purple point to try another direction. The hollow point marks the excluded origin.');
    source=plot('source',1.2,kind==='poly'?2:0,.5);
    if(!sequence())image=kind==='poly'?plot('image',5.6,5,2):kind==='ratio'?plot('image',1.25,0,.5):plot('image',.75,0,.25);
    $('source').setAttribute('aria-label',sequence()?'Terms of a spiral sequence and an open disc centered at zero':'Input point and approach path');
    draw();
  }
  function drawSequence(){
    const {n,epsilon}=s, start=firstInside(epsilon);
    const z=sequenceTerm(n);
    val('n',n);
    disc(source,C(),epsilon,color.w,.12);
    // Mark discrete samples only. A connecting curve would suggest intermediate terms.
    for(let k=24;k>=1;k--){
      const q=sequenceTerm(k),[cx,cy]=source.xy(q);
      source.layer.append(node('circle',{cx,cy,r:3.8,fill:k>=start?color.w:color.a,
        stroke:'white','stroke-width':.8,'data-term':k,style:'cursor:pointer'}));
    }
    source.point(z,'z_{'+n+'}',color.z);
    mathOut('z-out','z_{'+n+'}'+tex`\approx `+value(z));
    mathOut('measure',tex`|z_n|=2^{-`+n+'/2}'+tex`\approx `+scalar(2**(-n/2)));
    text('result', (n>=start?'Inside. ':2**(-n/2)===epsilon?'On the boundary. ':'Outside. ')+'The first term strictly inside is ');
    const term=document.createElement('span');
    $('result').append(term,'. Every later term stays inside.');
    renderMath(term,'z_{'+start+'}');
    $('advance').disabled=n===24;
  }
  function draw(){
    source.clear();
    val('epsilon',s.epsilon);
    if(sequence()){drawSequence();return;}
    $('advance').disabled=false;
    const {kind,t,angle,curve,epsilon}=s;
    const input=u=>approach(kind,u,angle*DEG,curve);
    const z=input(t),w=evaluate(kind,z);
    const a=C(kind==='poly'?2:0);
    image.clear();
    val('angle',angle,'°');
    $('angle').disabled=curve;
    $('angle-value').parentElement.hidden=curve;
    $('t').value=t;mathOut('t-value',t);
    for(const btn of paths)btn.setAttribute('aria-pressed',curve?btn.dataset.path==='curve':angles[btn.dataset.path]===angle);
    if(kind==='poly'){
      const delta=deltaFor(epsilon), error=abs(sub(w,C(5)));
      disc(source,a,delta,color.z);disc(image,C(5),epsilon,color.w);
      mathOut('measure',tex`\begin{aligned}\delta&\approx `+scalar(delta)+tex`\\ |f(z)-5|&\approx `+scalar(error)+tex`\end{aligned}`);
      text('result',t<delta?'Inside both discs.':error<epsilon?'Outside the input disc. This output still fits.':'Outside both discs. Move closer to the target.');
    } else {
      if(kind==='ratio')image.circle(C(),1,'#d9d3e6',true);
      mathOut('measure',curve?tex`z=t+it^2`:tex`z=t e^{i\theta},\quad\theta=`+angle+tex`^{\circ}`);
      text('result',kind==='ratio'?'Change the direction and watch the output rotate.':
        curve?'The output stays fixed on this path.':'Compare this line with the parabola.');
    }
    const points=samples.map(input);
    source.path(points,'#bba7db');
    image.path(points.map(q=>evaluate(kind,q)),'#81c9be');
    ring(source,a,color.z);
    if(kind==='poly')ring(image,C(5),color.w);
    source.point(z,'z',color.z,'center');image.point(w,'f(z)',color.w);
    mathOut('z-out',tex`z\approx `+value(z));mathOut('w-out',tex`f(z)\approx `+value(w));
  }
  tabs.forEach(b=>b.onclick=()=>select(b.dataset.kind));
  paths.forEach(b=>b.onclick=()=>{
    stop();s.curve=b.dataset.path==='curve';s.angle=angles[b.dataset.path]||0;draw();
  });
  for(const id of ['t','n','epsilon','angle'])bind(id,v=>{stop();s[id]=v;draw();});
  interactive($('source'),(_,e)=>{
    stop();
    if(sequence()){
      const term=e.target.dataset.term;
      if(term){s.n=Number(term);draw();}
      return;
    }
    const d=sub(source.coordinates(e),C(s.kind==='poly'?2:0));
    s.t=clamp(clean(abs(d)),.001,1);
    if(abs(d)>.0001)s.angle=Math.round(Math.atan2(d.y,d.x)/DEG);
    s.curve=false;draw();
  });
  $('reset').onclick=()=>select(s.kind);
  $('advance').onclick=()=>{
    if(sequence()){s.n=Math.min(24,s.n+1);draw();return;}
    if(frame){stop();return;}
    const start=performance.now(), t0=s.t<=.001?1:s.t;
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:3000;
    function tick(time){
      const part=duration?clamp((time-start)/duration,0,1):1;
      s.t=clean(t0*(.001/t0)**part);
      draw();
      if(part<1)frame=requestAnimationFrame(tick);
      else stop();
    }
    text('advance','Pause');frame=requestAnimationFrame(tick);
  };
  select('discs');
}
