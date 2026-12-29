import {C,abs,add,sub,polar,discImage,discTest} from './math.mjs?v=20261229-2';
import {$,mathOut,plane,node,color,clamp} from './plane.mjs?v=20261229-2';

const tex=String.raw;
const labels={
  poly:{
    a:2,L:5,max:6.24,bound:6.65,step:2,d:.8,e:3.4,
    formula:tex`\lim_{z\to2}(z^2+1)=5`,
    boundTex:tex`\begin{aligned}h&=z-2\\ |f(z)-5|&=|h|\,|4+h|\\&<\delta(4+\delta)\\ \delta_{\max}&=\sqrt{4+\epsilon}-2\end{aligned}`,
    challenge:'Shrink the target first. How large can you make the input disc while keeping the purple region inside?',
    answer:'The largest errors occur as the input approaches the right edge along the real axis. That edge is excluded. At exact fit the boundaries touch, and every allowed input still maps strictly inside the target.'
  },
  square:{
    a:0,L:0,max:1.44,bound:1.65,step:.5,d:.85,e:.85,
    formula:tex`\lim_{z\to0}z^2=0`,
    boundTex:tex`|z^2|=|z|^2<\delta^2,\quad\delta_{\max}=\sqrt{\epsilon}`,
    challenge:'Double the input radius. By what factor does the image radius grow?',
    answer:'Squaring doubles the angle and squares the modulus. The image covers the entire punctured disc. The boundary is excluded, so equality of the two radii works.'
  },
  ratio:{
    a:0,L:1,max:2.5,bound:2.65,step:1,d:.85,e:1.25,
    formula:tex`\lim_{z\to0}\frac{\bar z}{z}\ \overset{?}{=}\ 1`,
    boundTex:tex`\frac{\bar z}{z}=e^{-2i\theta}\quad(z=re^{i\theta},\ r>0)`,
    challenge:'The proposed limit is one. Shrink the input disc. Does its image shrink?',
    answer:'Every punctured input disc maps onto the whole unit circle. Real inputs give one and purely imaginary inputs give negative one. The distance of two is attained, so a target of radius exactly two fails. No single limit works.'
  }
};
const num=x=>Number(x.toFixed(8));
function distance(x){
  if(x===0)return '0';
  if(x>=.0001)return String(num(x));
  const [v,power]=x.toExponential(3).split('e');
  return Number(v)+'\\times10^{'+power+'}';
}
const overflow='#c34d16';
function ring(p,z,r,c,fill,opacity){
  const [cx,cy]=p.xy(z);
  p.layer.append(node('circle',{cx,cy,r:r*p.scale,stroke:c,fill,'fill-opacity':opacity,'stroke-width':2,'stroke-dasharray':'6 4'}));
}
function dot(p,z,c){
  const [cx,cy]=p.xy(z);
  p.layer.append(node('circle',{cx,cy,r:3.5,stroke:c,fill:'white','stroke-width':1.7}));
}

function drawImage(p,kind,d,e,L,fits){
  const [cx,cy]=p.xy(C(L));
  const inside=node('clipPath',{id:'inside-target'});
  inside.append(node('circle',{cx,cy,r:e*p.scale}));
  const outside=node('clipPath',{id:'outside-target'});
  const radius=e*p.scale;
  const arc='a'+radius+' '+radius+' 0 1 0 ';
  outside.append(node('path',{'clip-rule':'evenodd',
    d:'M0 0H420V420H0Z M'+(cx-radius)+' '+cy+arc+(2*radius)+' 0'+arc+(-2*radius)+' 0Z'}));
  p.layer.append(inside,outside);
  const circle=kind==='ratio';
  let shape;
  if(circle||kind==='square'){
    const [x,y]=p.xy(C());
    shape=node('circle',{cx:x,cy:y,r:p.scale*(circle?1:d*d)});
  }else{
    // A simple closed curve on this range of radii. The inclusion test is analytic.
    const path=Array.from({length:512},(_,i)=>{
      const w=discImage(kind,polar(d,i*Math.PI/256));
      return p.xy(w).join(',');
    });
    shape=node('path',{d:'M'+path.join('L')+'Z'});
  }
  for(const clipped of fits?[true]:[false,true]){
    const ink=clipped?color.z:overflow;
    const part=shape.cloneNode();
    for(const [k,v] of Object.entries({stroke:ink,'stroke-width':circle?3:2,
      'stroke-dasharray':circle?'none':'5 3',fill:circle?'none':ink,'fill-opacity':.17}))
      part.setAttribute(k,v);
    if(!fits)part.setAttribute('clip-path',clipped?'url(#inside-target)':'url(#outside-target)');
    p.layer.append(part);
  }
  ring(p,C(L),e,color.w,color.w,.075);
  if(!circle)dot(p,C(L),color.w);
  if(circle&&e===2){
    const [x,y]=p.xy(C(-1));
    p.layer.append(node('circle',{cx:x,cy:y,r:4,fill:overflow}));
  }
}

export function discLab(){
  let kind,d,e,p,q,example;
  // Store the probe in units of the disc radius, keeping it inside during resizing.
  let probe;
  function sample(){
    const {a,L}=example;
    const h=C(d*probe.x,d*probe.y),z=add(C(a),h),w=discImage(kind,h);
    const error=abs(sub(w,C(L)));
    for(const graph of [p,q])graph.layer.querySelectorAll('g[data-drag]').forEach(g=>g.remove());
    const ink=error>=e?overflow:color.w;
    p.point(z,'z',color.z,'probe');
    q.point(w,'f(z)',ink,'output');
    mathOut('sample-input',(a?'|z-'+a:'|z')+tex`|\approx `+distance(abs(h)));
    mathOut('sample-output',(L?'|f(z)-'+L:'|f(z)')+tex`|\approx `+distance(error));
    $('sample-output').style.color=ink;
  }
  function render(){
    const {a,L}=example;
    const {fits,exact,sup}=discTest(kind,d,e);
    const ratio=kind==='ratio';
    const zoom=$('zoom-discs').checked;
    function scale(id,previous,radius,normal,center,step){
      const bound=zoom?Math.min(normal,radius*1.3):normal;
      if(previous?.bound===bound)return previous;
      if(bound<normal){
        const unit=10**Math.floor(Math.log10(bound/2));
        step=[1,2,5,10].find(k=>k*unit>=bound/3)*unit;
      }
      $(id).replaceChildren();
      return plane(id,bound,center,step);
    }
    p=scale('domain-disc',p,d,1.4,a,.5);
    q=scale('range-disc',q,Math.max(e,sup),example.bound,L,example.step);
    p.clear();q.clear();
    ring(p,C(a),d,color.z,color.z,.12);
    dot(p,C(a),color.z);
    drawImage(q,kind,d,e,L,fits);
    $('eps').value=e;$('delta').value=d;
    mathOut('eps-value',e);
    mathOut('delta-value',(Math.abs(d-num(d))>1e-12?tex`\approx `:'')+num(d));
    $('fit-disc').hidden=ratio;
    $('witness').hidden=fits;
    const tangent=!ratio&&Math.abs(d-exact)<1e-12;
    $('verdict').textContent=tangent?'Fits exactly':fits?'The image fits':'The image does not fit';
    $('verdict').className=fits?'positive':'negative';
    const relation=Math.abs(sup-e)<1e-12?'=':sup<e?'<':'>';
    const lhs=ratio?'2':(kind==='poly'?tex`\delta(4+\delta)=`:tex`\delta^2=`)+num(sup);
    mathOut('comparison',lhs+relation+(relation==='='?'':e+'=')+tex`\epsilon`);
    $('disc-note').textContent=ratio?(fits?'This radius works, but smaller tolerances can fail.':'Every input radius includes an imaginary point that maps to negative one.'):
      tangent?'The boundaries touch, and neither boundary belongs to its open disc.':
      fits?'Every allowed input maps strictly inside the target.':'The orange region misses the target. Decrease the input radius or increase the tolerance.';
    mathOut('inclusion',tex`f\!\left(D^*(`+a+tex`,\delta)\right)`+(fits?tex`\subseteq`:tex`\nsubseteq`)+' D('+L+tex`,\epsilon)`);
    sample();
  }
  function select(){
    kind=$('disc-example').value;
    example=labels[kind];
    const {a,L,max}=example;
    d=example.d;e=example.e;probe=polar(.72,.8);
    $('eps').max=max;
    p=q=null;
    $('zoom-discs').checked=false;
    mathOut('formula',example.formula);
    mathOut('domain-label','D^*('+a+tex`,\delta)`);
    mathOut('range-label','D('+L+tex`,\epsilon)`);
    $('disc-challenge').textContent=example.challenge;
    $('disc-answer').textContent=example.answer;
    $('disc-proof').open=false;
    mathOut('bound',example.boundTex);
    $('disc-lab').querySelector('.hint').textContent=kind==='ratio'?
      'Drag the input around zero. The image is the solid circle, with no filled interior.':
      'Drag the input to follow its image. The hollow center and dashed boundary of the input disc are excluded.';
    render();
  }
  $('disc-example').onchange=select;
  $('zoom-discs').onchange=render;
  $('eps').oninput=evt=>{e=evt.target.valueAsNumber;render();};
  $('delta').oninput=evt=>{d=Number(evt.target.valueAsNumber.toFixed(4));render();};
  $('fit-disc').onclick=()=>{d=discTest(kind,d,e).exact;render();};
  $('witness').onclick=()=>{
    const {witness}=discTest(kind,d,e);
    if(witness){probe=C(witness.x/d,witness.y/d);sample();}
  };
  $('reset-discs').onclick=select;
  const svg=$('domain-disc');
  function move(event){
    const h=sub(p.coordinates(event),C(example.a));
    if(abs(h)<1e-10)return;
    probe=polar(clamp(abs(h)/d,.001,.9999),Math.atan2(h.y,h.x));
    sample();
  }
  svg.onpointerdown=event=>{svg.setPointerCapture(event.pointerId);move(event);};
  svg.onpointermove=event=>{if(svg.hasPointerCapture(event.pointerId))move(event);};
  return select;
}
