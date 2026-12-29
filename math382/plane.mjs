import {renderMath} from './typeset.mjs?v=20261229-2';
import {C,sub,abs,format} from './math.mjs?v=20261229-2';

const $=id=>document.getElementById(id), DEG=Math.PI/180;
const color={z:'#4e2a84',a:'#ad4c00',w:'#00796b',grid:'#ece9ef',axis:'#aaa5af',text:'#6b6570'};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const svgNS='http://www.w3.org/2000/svg';
function node(tag,attrs={},text='') {
  if(tag==='text') {
    const size=Number(attrs['font-size']||12), width=90, height=36;
    const anchor=attrs['text-anchor'];
    const x=Number(attrs.x)-(anchor==='end'?width:anchor==='middle'?width/2:0);
    const e=document.createElementNS(svgNS,'foreignObject');
    e.setAttribute('x',x);e.setAttribute('y',Number(attrs.y)-size);
    e.setAttribute('width',width);e.setAttribute('height',height);
    e.setAttribute('class','plot-math');
    const label=document.createElementNS('http://www.w3.org/1999/xhtml','div');
    label.style.cssText=`font-size:${size}px;color:${attrs.fill};text-align:${anchor==='end'?'right':anchor==='middle'?'center':'left'}`;
    renderMath(label,text);e.append(label);return e;
  }
  const e=document.createElementNS(svgNS,tag);
  for(const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
  if(text)e.textContent=text;
  return e;
}
function plane(id,bound,center=0,step=bound>4?2:1) {
  const svg=$(id), scale=180/bound;
  const xy=z=>[210+(z.x-center)*scale,210-z.y*scale];
  const layer=node('g');
  const defs=node('defs'), clip=node('clipPath',{id:`clip-${id}`});
  clip.append(node('rect',{x:24,y:24,width:372,height:372}));defs.append(clip);svg.append(defs);
  const grid=node('g');
  const axisX=clamp(xy(C())[0],26,390);
  const ticks=Math.floor(bound/step);
  for(let k=-ticks;k<=ticks;k++){
    const t=+(k*step).toFixed(8), [x,y]=xy(C(t+center,t));
    if(t+center!==0){
      grid.append(node('line',{x1:x,y1:30,x2:x,y2:390,stroke:color.grid}));
      grid.append(node('text',{x,y:226,fill:color.text,'font-size':11,'text-anchor':'middle'},String(+(t+center).toFixed(8))));
    }
    if(t!==0){
      grid.append(node('line',{x1:30,y1:y,x2:390,y2:y,stroke:color.grid}));
      grid.append(node('text',{x:axisX<52?axisX+4:axisX-6,y:y+4,fill:color.text,'font-size':11,'text-anchor':axisX<52?'start':'end'},String(t)));
    }
  }
  grid.append(node('line',{x1:24,y1:210,x2:397,y2:210,stroke:color.axis,'stroke-width':1.2}));
  if (Math.abs(center)<=bound) grid.append(node('line',{x1:axisX,y1:24,x2:axisX,y2:397,stroke:color.axis,'stroke-width':1.2}));
  grid.append(node('text',{x:394,y:203,fill:color.text,'font-size':12,'text-anchor':'end'},'\\operatorname{Re}'));
  grid.append(node('text',{x:axisX+8,y:22,fill:color.text,'font-size':12},'\\operatorname{Im}'));
  layer.setAttribute('clip-path',`url(#clip-${id})`);svg.append(grid,layer);
  for(const label of grid.querySelectorAll("foreignObject"))svg.append(label);
  return {
    svg,xy,scale,bound,layer,clear:()=>layer.replaceChildren(),
    coordinates:e=>{const b=svg.getBoundingClientRect();return C(center+((e.clientX-b.left)*420/b.width-210)/scale,(210-(e.clientY-b.top)*420/b.height)/scale);},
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
      if(!z||Math.abs(z.x-center)>bound+.1||Math.abs(z.y)>bound+.1)return;
      const [cx,cy]=xy(z),g=node('g',dragId?{'data-drag':dragId,style:'cursor:grab'}:{});
      if(dragId)g.append(node('circle',{cx,cy,r:16,fill:'transparent'}));
      g.append(node('circle',{cx,cy,r:5,fill:stroke,stroke:'#fff','stroke-width':2}));
      if(label)g.append(node('text',{x:cx>305?cx-10:cx+10,'text-anchor':cx>305?'end':'start',y:cy<56?cy+20:cy-10,fill:stroke,'font-size':15,'paint-order':'stroke',stroke:'#fff','stroke-width':3,'stroke-linejoin':'round'},label));
      layer.append(g);
    },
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
  if($(`${id}-value`))renderMath($(`${id}-value`),`${Number(v.toFixed(2))}${suffix==='°'?'^{\\circ}':''}`);
}
const mathOut=(id,v)=>renderMath($(id),v);
const complexTex=z=>format(z).replaceAll('−','-').replace('∞','\\infty');

export { $, color, clamp, node, plane, drag, bind, val, mathOut, complexTex, DEG };
