import test from 'node:test';
import assert from 'node:assert/strict';
import {C,abs,sub,mul,roots,inspectSet,approach,evaluate,deltaFor,sequenceTerm,firstInside,discTest,discImage,spherePoint,sphereView} from './math.mjs';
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


test('an open test disc fits up to the nearest side, including tangency',()=>{
  for(const kind of ['open','closed','mixed']){
    const z=C(-.35,.2);
    assert.deepEqual(inspectSet(kind,z,.65),{member:true,max:.65,fits:true,location:'Interior'});
    assert.equal(inspectSet(kind,z,.651).fits,false);
    assert.equal(inspectSet(kind,C(1),.001).fits,false);
    assert.equal(inspectSet(kind,C(1),.001).member,kind!=='open');
    assert.equal(inspectSet(kind,C(1,1),.1).member,kind==='closed');
  }
});
test('the touching point belongs to neither open disc',()=>{
  assert.deepEqual(inspectSet('pair',C(1),.1),{member:false,max:0,fits:false,location:'Boundary'});
  assert.equal(inspectSet('pair',C(2),1).fits,true);
  assert.equal(inspectSet('disc',C(.6,.8),.1).location,'Boundary');
  assert.equal(inspectSet('disc',C(.3,.4),.5).fits,true);
});
test('the polynomial maps every tested point within delta to within epsilon',()=>{
  for(const e of [.01,.1,.8,1]){
    const r=deltaFor(e);
    near(evaluate('poly',C(2+r)),C(5+e));
    for(let k=0;k<360;k+=5)
      assert.ok(abs(sub(evaluate('poly',approach('poly',.999*r,k*Math.PI/180)),C(5)))<e);
  }
});
test('distinct paths to zero',()=>{
  for(const kind of ['ratio','curve'])assert.equal(evaluate(kind,C()),null);
  for(const t of [1,.2,.001]){
    near(evaluate('ratio',C(t)),C(1));near(evaluate('ratio',C(0,t)),C(-1));
    near(evaluate('curve',C(t)),C(0));near(evaluate('curve',C(0,t)),C(0));
    near(evaluate('curve',approach('curve',t,0,true)),C(.5));
    near(evaluate('curve',C(t,t)),C(t/(1+t*t)));
  }
});
test('sequence term on the boundary is excluded and the next term enters',()=>{
  for(let n=1;n<=24;n++){
    near(sequenceTerm(n+1),mul(sequenceTerm(n),C(.5,.5)));
    assert.equal(firstInside(2**(-n/2)),n+1);
  }
  assert.equal(firstInside(.25),5);
  assert.equal(firstInside(.01),14);
});

test('punctured images fit at exact tangency and have a genuine interior witness beyond it',()=>{
  for(const kind of ['poly','square']){
    const L=kind==='poly'?C(5):C();
    for(const e of [.01,.25,.52,1,1.44,...(kind==='poly'?[3.4,6.24]:[])]){
      const {exact}=discTest(kind,1,e);
      const contact=discTest(kind,exact,e);
      assert.equal(contact.fits,true);
      assert.ok(Math.abs(contact.sup-e)<1e-12);
      for(let j=0;j<90;j++){
        const a=2*Math.PI*j/90;
        const h=C(.999*exact*Math.cos(a),.999*exact*Math.sin(a));
        assert.ok(abs(sub(discImage(kind,h),L))<e);
        if(kind==='poly')near(discImage(kind,h),evaluate('poly',C(2+h.x,h.y)));
      }
      const d=exact+.0001;
      const {fits,witness}=discTest(kind,d,e);
      assert.equal(fits,false);
      assert.ok(abs(witness)>0 && abs(witness)<d);
      assert.ok(abs(sub(discImage(kind,witness),L))>e);
    }
  }
});
test('the quotient attains the extremal error even on tiny punctured discs',()=>{
  for(const d of [.001,.2,1.2]){
    const {fits,witness}=discTest('ratio',d,2);
    assert.equal(fits,false);
    assert.ok(abs(witness)<d);
    near(discImage('ratio',witness),C(-1));
    assert.equal(discTest('ratio',d,2.01).fits,true);
  }
});
test('stereographic construction, equator, poles and chord distance',()=>{
  assert.deepEqual(spherePoint(C()),[0,0,-1]);
  assert.deepEqual(spherePoint(null),[0,0,1]);
  for(const r of [0,.01,.5,1,2.5,25,1000])for(const a of [0,.5,2,-1.75]){
    const z=C(r*Math.cos(a),r*Math.sin(a)),[x,y,h]=spherePoint(z);
    assert.ok(Math.abs(Math.hypot(x,y,h)-1)<1e-12);
    near(C(x,y),C((1-h)*z.x,(1-h)*z.y));
    assert.ok(Math.abs(Math.hypot(x,y,h-1)-2/Math.hypot(1,r))<1e-12);
    if(r===1)near(C(x,y),z);
  }
});
test('the drag inverse stays correct as the view rotates and tilts',()=>{
  for(const yaw of [0,.5,1.2,Math.PI])for(const tilt of [.18,.42,1.3]){
    const v=sphereView(yaw,tilt);
    const [x,y,depth]=v.project([1.2,-.8,0]);
    near(v.onPlane(x,y),C(1.2,-.8));
    assert.ok(Math.abs(Math.hypot(x,y,depth)-Math.hypot(1.2,.8))<1e-12);
  }
});
