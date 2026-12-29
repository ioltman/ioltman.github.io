import { $, color, clamp, node, mathOut, DEG } from './plane.mjs?v=20261229-2';
import { C, polar, abs, spherePoint, sphereView } from './math.mjs?v=20261229-2';

const tex=String.raw;
const pi=Math.PI, north=[0,0,1], orange='#c34d16';
const round=(n,k=3)=>Number(n.toFixed(k));
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const write=(id,v)=>{$(id).textContent=v;};
function complex(z){
  if(!z)return tex`\infty`;
  const x=round(z.x,4),y=round(z.y,4);
  if(!y)return String(x);
  return (x||'')+(y<0?'-':x?'+':'')+(Math.abs(y)===1?'':Math.abs(y))+'i';
}
const lessons={
  1:['Start with the complex plane','Drag the purple point. Its real and imaginary parts give the first two coordinates. The blue circle marks modulus one.'],
  2:['Put the plane through the equator','Add the unit sphere centered at the origin. Its equator is the unit circle in the complex plane. Try the unit circle preset and rotate the view.'],
  3:['Draw a line from the north pole','Follow the line from the north pole through the purple point. Its second intersection with the sphere is the teal point. Try zero, a point on the unit circle, and infinity.'],
  infinity:['Why is there only one infinity?','Send the point away along a ray, then try a spiral. Both tracks approach the same north pole. Rotate the sphere to see the path on the other side.'],
  pole:['What happens when the denominator vanishes?','As the input approaches zero, the reciprocal grows in modulus. Its point on the sphere approaches the north pole, regardless of how the input approaches zero.']
};

// For both limit examples the plotted planar point has modulus 1/(1-t).
// The reciprocal reverses the argument. At t=1 use the north pole directly.
function movingPoint(s,t){
  const angle=s.direction*DEG+(s.spiral?4*pi*t:0);
  const pole=s.mode==='pole';
  return {input:pole?polar(1-t,angle):null,
    z:t===1?null:polar(1/(1-t),pole?-angle:angle)};
}

const scaleAt=tilt=>Math.min(131,211/(2.62*Math.sin(tilt*DEG)));
function scene(svg,s,view,z,point){
  const simple=s.mode==='construction', step=simple?s.step:3;
  const scale=scaleAt(s.tilt), ox=380,oy=253;
  const position=v=>{
    const [x,y,d]=view.project(v);
    return [ox+scale*x,oy-scale*y,d];
  };
  const scene=node('g');
  const append=(tag,attrs)=>{const el=node(tag,attrs);scene.append(el);return el;};
  const path=(vs,stroke,width=1,more={})=>append('path',{
    d:vs.map((v,i)=>{const [x,y]=position(v);return (i?'L':'M')+x.toFixed(2)+','+y.toFixed(2);}).join(''),
    stroke,'stroke-width':width,fill:'none','stroke-linejoin':'round','stroke-linecap':'round',...more});
  function label(v,txt,ink,dx,dy,size=16){
    const [x,y]=position(v);
    const left=x+dx>690 || (dx<0&&x>85);
    const attrs={x:clamp(x+dx,14,745),y:clamp(y+dy,25,494),fill:ink,
      'font-size':size,'text-anchor':left?'end':'start'};
    scene.append(node('text',attrs,txt));
  }
  function mark(v,ink,r){
    const [cx,cy]=position(v);
    append('circle',{cx,cy,r,fill:ink,stroke:'white','stroke-width':2.5});
  }
  // Split projected curves into visible and hidden arcs by camera depth.
  function surface(vs,ink,width,pass){
    let chain=[];
    for(let i=1;i<vs.length;i++){
      const a=vs[i-1],b=vs[i];
      const visible=view.project(a)[2]+view.project(b)[2]>=0;
      if(visible===pass){
        if(!chain.length)chain.push(a);
        chain.push(b);
      }else if(chain.length){
        path(chain,ink,width,pass?{}:{opacity:.45,'stroke-dasharray':'4 5'});
        chain=[];
      }
    }
    if(chain.length)path(chain,ink,width,pass?{}:{opacity:.45,'stroke-dasharray':'4 5'});
  }
  const flat=(r,a)=>[r*Math.cos(a),r*Math.sin(a),0];
  const circle=(radius,h=0)=>seq(144,t=>[radius*Math.cos(2*pi*t),radius*Math.sin(2*pi*t),h]);
  const extent=2.62;
  const planeColor='#65578d';
  path(circle(extent),'#c6bfdd',1.3,{fill:'#f6f4fb'});
  for(let i=-5;i<=5;i++){
    const b=i/2,a=Math.sqrt(extent*extent-b*b);
    const ink=i?'#dfdbea':'#958ab1',w=i?1:1.7;
    path([[-a,b,0],[a,b,0]],ink,w);
    path([[b,-a,0],[b,a,0]],ink,w);
  }
  label([2.56,0,0],tex`\operatorname{Re}`,planeColor,6,-9);
  label([0,2.56,0],tex`\operatorname{Im}`,planeColor,6,-9);
  const orbit=circle(1);
  if(step===1)path(orbit,'#4065a1',2);
  if(step>=2){
    const defs=append('defs',{});
    const gradient=node('radialGradient',{id:'shell',cx:'.32',cy:'.23',r:'.84'});
    for(const [offset,c,o] of [[0,'#ffffff',.88],[.55,'#c6e7f6',.68],[1,'#7da9d1',.72]])
      gradient.append(node('stop',{offset,'stop-color':c,'stop-opacity':o}));
    defs.append(gradient);
    append('circle',{cx:ox,cy:oy,r:scale,fill:'url(#shell)',stroke:'#658dab','stroke-width':1.5});
    const net=[];
    for(const phi of [-60,-30,30,60])net.push(circle(Math.cos(phi*DEG),Math.sin(phi*DEG)));
    for(let k=0;k<6;k++)net.push(seq(120,t=>{
      const b=t*pi*2;
      return [...flat(Math.cos(b),k*pi/6).slice(0,2),Math.sin(b)];
    }));
    for(const front of [false,true]){
      for(const arc of net)surface(arc,front?'#91b4cb':'#a6bfcf',front ? .92 : .65,front);
      surface(orbit,'#4065a1',2,front);
    }
    if(!simple){
      const curve=seq(320,t=>spherePoint(movingPoint(s,t).z));
      for(const front of [false,true])surface(curve,color.w,3.1,front);
    }
  }

  let base=null,off=false;
  if(z){
    const r=abs(z),a=Math.atan2(z.y,z.x);
    const max=extent;
    off=r>max;
    base=flat(Math.min(r,max),a);
    if(step===3){
      // Extend past the plane when the input is inside the unit circle.
      if(off){
        const u=max/r;
        const edge=[base[0],base[1],1-u];
        path([north,edge],orange,2.2);
        path([edge,base],color.z,1.4,{'stroke-dasharray':'3 6'});
      }else{
        path([north,r<1?point:base],orange,2.35);
      }
    }
    if(!off){
      path([[0,0,0],base],color.z,1.7,{'stroke-dasharray':'4 4'});
      mark(base,color.z,7);
    }else{
      const [x,y]=position(base);
      const rot=Math.atan2(y-oy,x-ox)/DEG;
      append('path',{d:'M-11 -6L5 0L-11 6Z',fill:color.z,transform:'translate('+x+' '+y+') rotate('+rot+')'});
    }
  }
  if(step>=2){
    const south=[0,0,-1];
    mark(north,'#224664',5);mark(south,'#224664',4);
    label(north,z?'N':tex`N=\infty`,'#224664',-10,-10,17);
    if(!z||abs(z)>.12||step<3)label(south,'S','#224664',-10,21);
  }
  const symbol=s.mode==='pole'?'w':'z';
  if(base){
    const [px,py]=position(base),[qx,qy]=position(point);
    const same=step===3&&Math.abs(abs(z)-1)<1e-8;
    if(same){
      mark(point,color.w,4);
      label(base,'P('+symbol+')='+symbol,color.w,13,-12);
    }else{
      label(base,symbol,color.z,px<ox?-12:12,py>oy?22:-12,18);
      if(step===3){
        mark(point,color.w,6.5);
        const nearNorth=Math.hypot(qx-ox,qy-position(north)[1])<45;
        label(point,'P('+symbol+')',color.w,nearNorth||qx>ox?11:-11,qy>oy?24:-13);
      }
    }
  }else mark(north,color.w,7);
  if(simple&&base){
    const [cx,cy]=position(base);
    append('circle',{cx,cy,r:19,fill:'transparent','data-handle':'point'});
  }
  svg.replaceChildren(scene);
  return off;
}

export function sphere(){
  const svg=$('globe');
  const tabs=document.querySelectorAll('[data-mode]');
  const steps=document.querySelectorAll('[data-step]');
  let s,frame,drag;
  function stop(){
    cancelAnimationFrame(frame);frame=null;
    write('go',s.t===1?'Replay':'Play');
  }
  function select(mode){
    s={mode,step:3,r:1.85,direction:-36,turn:22,tilt:24,t:0,spiral:false};
    stop();
    for(const b of tabs)b.setAttribute('aria-pressed',b.dataset.mode===mode);
    const simple=mode==='construction';
    $('construction').hidden=!simple;$('limit-motion').hidden=simple;
    $('route').value='ray';$('coordinates').open=false;
    write('travel-label',mode==='pole'?'Approach zero':'Approach infinity');
    write('direction-label',simple?'Argument':'Starting direction');
    mathOut('formula',simple?tex`\widehat{\mathbb C}=\mathbb C\cup\{\infty\}`:
      mode==='pole'?tex`\lim_{z\to0}\frac1z=\infty`:tex`|z|\to\infty\ \Longrightarrow\ P(z)\to N`);
    lesson();draw();
  }
  function lesson(){
    const simple=s.mode==='construction';
    const [title,info]=lessons[simple?s.step:s.mode];
    write('sphere-question',title);write('sphere-info',info);
    write('show-formula',simple?'Show the coordinates':'Why does the limit hold?');
    mathOut('sphere-math',simple?tex`\begin{aligned}z&=x+iy,\quad r=|z|\\P(z)&=\frac{(2x,2y,r^2-1)}{1+r^2}\end{aligned}`:
      s.mode==='pole'?tex`\left|\frac{1}{z}\right|=\frac{1}{|z|}\to\infty` :tex`\|P(z)-N\|=\frac{2}{\sqrt{1+|z|^2}}\to0`);
    write('sphere-proof',simple?
      'The line through the north pole and the plane point meets the unit sphere twice. Substituting the line into the sphere equation gives the second intersection above. Project back by dividing the first two coordinates by one minus the third. Only the north pole has no finite preimage.':
      s.mode==='pole'?'Given any positive bound, choose an input radius equal to its reciprocal. Every nonzero input closer to zero has a reciprocal beyond the bound. On the sphere we extend the reciprocal by sending zero to the north pole.':
      'The straight-line distance to the north pole depends only on the modulus. It tends to zero even when the argument keeps changing.');
  }
  function draw(){
    const simple=s.mode==='construction';
    const {z,input}=simple?{z:Number.isFinite(s.r)?polar(s.r,s.direction*DEG):null}:movingPoint(s,s.t);
    const P=spherePoint(z);
    const view=sphereView(s.turn*DEG,s.tilt*DEG);
    const off=scene(svg,s,view,z,P);
    for(const b of steps)b.setAttribute('aria-pressed',Number(b.dataset.step)===s.step);
    for(const key of ['direction','turn','tilt']){
      $(key).value=s[key];mathOut(key+'-value',s[key]+tex`^\circ`);
    }
    $('modulus').value=z&&simple?s.r:2.5;
    mathOut('modulus-value',z&&simple?s.r:tex`\infty`);
    $('progress').value=s.t;
    mathOut('progress-value',Math.round(s.t*100)+tex`\%`);
    $('direction').disabled=simple&&(!z||s.r===0);
    const pole=s.mode==='pole',v=pole?'w':'z';
    mathOut('plane-value',pole&&!z?tex`z=0,\quad w=\infty`:pole?tex`\begin{aligned}z&\approx `+complex(input)+tex`\\ w&\approx `+complex(z)+tex`\end{aligned}`:'z'+(z?tex`\approx `:'=')+complex(z));
    mathOut('point-value',s.step===3?'P('+v+tex`)\approx(`+P.map(x=>round(x,2)).join(',')+')':'');
    mathOut('north-value',s.step===3?tex`\|P(`+v+tex`)-N\|\approx `+(z?round(2/Math.hypot(1,abs(z)),4):0):'');
    write('globe-tip',!z?'The north pole represents infinity. Drag the scene to change your view.':
      off?'The purple arrow gives the direction of the off-screen point. Drag the scene to rotate.':
      simple?'Drag the purple point in the plane. Drag elsewhere to rotate the view.':
      'Drag the scene to rotate. The teal track shows the path on the sphere.');
  }
  tabs.forEach(b=>b.onclick=()=>select(b.dataset.mode));
  steps.forEach(b=>b.onclick=()=>{
    s.step=Number(b.dataset.step);
    if(s.step<3&&!Number.isFinite(s.r))s.r=1.85;
    lesson();draw();
  });
  document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
    s.r=b.dataset.r==='inf'?Infinity:Number(b.dataset.r);
    s.step=3;lesson();draw();
  });
  for(const [id,key] of Object.entries({modulus:'r',direction:'direction',turn:'turn',tilt:'tilt',progress:'t'})){
    $(id).oninput=e=>{s[key]=e.target.valueAsNumber;if(key==='t')stop();draw();};
  }
  $('route').onchange=e=>{s.spiral=e.target.value==='spiral';s.t=0;stop();draw();};
  $('finish').onclick=()=>{s.t=1;stop();draw();};
  $('reset').onclick=()=>select(s.mode);
  $('go').onclick=()=>{
    if(frame){stop();return;}
    if(s.t===1)s.t=0;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){s.t=1;stop();draw();return;}
    const start=performance.now()-s.t*7000;
    function tick(now){
      s.t=clamp((now-start)/7000,0,1);
      draw();
      if(s.t<1)frame=requestAnimationFrame(tick);
      else stop();
    }
    write('go','Pause');frame=requestAnimationFrame(tick);
  };
  const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  svg.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={point:e.target.hasAttribute('data-handle'),at:local(e),turn:s.turn,tilt:s.tilt};
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove=e=>{
    if(!drag||!svg.hasPointerCapture(e.pointerId))return;
    const pos=local(e);
    if(drag.point){
      const z=sphereView(s.turn*DEG,s.tilt*DEG).onPlane((pos.x-380)/scaleAt(s.tilt),(253-pos.y)/scaleAt(s.tilt));
      s.r=round(Math.min(2.5,abs(z)),2);
      if(s.r)s.direction=Math.round(Math.atan2(z.y,z.x)/DEG);
    }else{
      s.turn=Math.round(((drag.turn-(pos.x-drag.at.x)*.45+540)%360)-180);
      s.tilt=clamp(Math.round(drag.tilt+(pos.y-drag.at.y)*.24),10,75);
    }
    draw();
  };
  svg.onlostpointercapture=svg.onpointerup=svg.onpointercancel=()=>{drag=null;};
  select('construction');
}
