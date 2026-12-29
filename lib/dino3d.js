/* 3D 공룡: 부드럽게 이어 붙인 덩어리(SDF)를 한 번만 메시로 굽고 Three.js 로 그린다.
   좌표: y 위, z 앞(보는 사람 쪽), 발바닥 y=0 */
window.Dino3D=(()=>{
const T=THREE,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const lin=h=>new T.Color(h).convertSRGBToLinear();

/* ---------- 덩어리 ---------- */
// E: 타원체, C: 굵기가 변하는 막대. pair 면 좌우 대칭
const E=(x,y,z,a,b,c,rx=0)=>{const s=Math.sin(rx),k=Math.cos(rx);return(px,py,pz)=>{let X=(x?Math.abs(px)-x:px),Y=py-y,Z=pz-z;if(rx){const t=Y*k+Z*s;Z=Z*k-Y*s;Y=t}
 const k0=Math.hypot(X/a,Y/b,Z/c),k1=Math.hypot(X/(a*a),Y/(b*b),Z/(c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1}};
const C=(a,b,r1,r2,pair)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;return(x,y,z)=>{if(pair)x=Math.abs(x);const X=x-a[0],Y=y-a[1],Z=z-a[2],h=clamp((X*d[0]+Y*d[1]+Z*d[2])/l);return Math.hypot(X-d[0]*h,Y-d[1]*h,Z-d[2]*h)-mix(r1,r2,h)}};
const U=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++){const e=f[i](x,y,z),h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d};
const cut=(f,pl,k=.03)=>(x,y,z)=>{const d=f(x,y,z),e=pl(x,y,z),h=Math.max(k-Math.abs(d-e),0)/k;return Math.max(d,e)+h*h*k*.25};
const grad=(f,x,y,z)=>{const e=.003,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;return[a/l,b/l,c/l]};
function mesh(f,lo,hi,s,color,ao,off=[0,0,0]){
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=n,v=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[id(i,j,k)]=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
 const vi=new Int32Array(nx*ny*nz).fill(-1),P=[],N=[],K=[],I=[],q=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;for(let c=0;c<8;c++){q[c]=v[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(q[c]<0)m++}
  if(!m||m===8)continue;let x=0,y=0,z=0,t=0;
  for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)&&(q[a]<0)!==(q[a|b]<0)){const h=q[a]/(q[a]-q[a|b]);x+=(a&1)+(b===1?h:0);y+=(a>>1&1)+(b===2?h:0);z+=(a>>2)+(b===4?h:0);t++}
  x=lo[0]+(i+x/t)*s;y=lo[1]+(j+y/t)*s;z=lo[2]+(k+z/t)*s;let g;
  for(let r=0;r<2;r++){g=grad(f,x,y,z);const d=clamp(f(x,y,z),-s*.5,s*.5);x-=g[0]*d;y-=g[1]*d;z-=g[2]*d}
  g=grad(f,x,y,z);vi[id(i,j,k)]=P.length/3;P.push(x,y,z);N.push(...g);
  const c=color([x,y,z],g);let o=1;if(ao){let u=0;for(const h of[.05,.13,.26])u+=Math.max(0,h-ao(x+off[0]+g[0]*h,y+off[1]+g[1]*h,z+off[2]+g[2]*h))/h*.33;o=1-u*.62}
  K.push(c.r*o,c.g*o,c.b*o)}
 const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=v[id(i,j,k)]<0;
  if(a!==v[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!a);
  if(a!==v[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!a);
  if(a!==v[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!a)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(K,3));G.setIndex(I);return G}
// 바깥에서 쏘아 표면 찾기 (뿔·점 붙일 자리)
function hit(f,o,d){let t=0;for(let i=0;i<80;i++){const e=f(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t);if(e<.002)break;t+=e*.8;if(t>4)return null}const p=[0,1,2].map(i=>o[i]+d[i]*t);return{p,n:grad(f,...p)}}

/* ---------- 재질 ---------- */
const tail={value:0},tailAt={value:.3};
const skin=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.52,clearcoat:.35,clearcoatRoughness:.45,envMapIntensity:.62});
const bend=m=>{m.onBeforeCompile=s=>{s.uniforms.uTail=tail;s.vertexShader='uniform float uTail;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat tb=max(0.,-transformed.z-.3);transformed.x+=uTail*tb*tb;')};return m};
const skinT=bend(skin.clone());
const M=(c,o={})=>new T.MeshPhysicalMaterial({color:lin(c),roughness:.4,clearcoat:.4,envMapIntensity:.6,...o});
const ivory=M('#fff0d2'),spikeM=bend(M('#ffc928')),beakM=M('#ffc928'),white=M('#ffffff',{roughness:.12,clearcoat:1}),black=M('#1c0d16',{roughness:.08,clearcoat:1,envMapIntensity:1.2}),tongue=M('#ff7f90',{roughness:.3}),glint=new T.MeshBasicMaterial({color:'#fff'});
const ball=new T.SphereGeometry(1,28,20),cone=new T.ConeGeometry(1,1,16);cone.translate(0,.5,0);
const add=(p,g,m,x,y,z,a=1,b=a,c=a)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const UP=new T.Vector3(0,1,0);
function thorn(p,m,h,len,w,d,tilt=[0,0,0]){if(!h)return;const o=add(p,cone,m,h.p[0]-h.n[0]*.03,h.p[1]-h.n[1]*.03,h.p[2]-h.n[2]*.03,w,len,d);o.quaternion.setFromUnitVectors(UP,new T.Vector3(h.n[0]+tilt[0],h.n[1]+tilt[1],h.n[2]+tilt[2]).normalize());return o}
function eyes(h,x,y,z,r,out,col){const L=[];for(const i of[-1,1]){const g=new T.Group();g.position.set(i*x,y,z);g.rotation.set(-.08,i*out,0);h.add(g);add(g,ball,white,0,0,0,r);add(g,ball,black,-i*r*.06,0,r*.3,r*.8,r*.84,r*.76);const q=new T.Mesh(ball,glint);q.position.set(r*.24,r*.34,r*.93);q.scale.setScalar(r*.2);g.add(q);const q2=new T.Mesh(ball,glint);q2.position.set(-r*.24,-r*.26,r*.95);q2.scale.setScalar(r*.1);g.add(q2);
  const lid=new T.Mesh(new T.SphereGeometry(r*1.09,28,14,0,Math.PI*2,0,Math.PI/2),M(col,{roughness:.5}));lid.castShadow=true;g.add(lid);const low=lid.clone(),rim=new T.Mesh(new T.TorusGeometry(r*1.09,r*.075,8,40),black);rim.rotation.x=Math.PI/2;lid.add(rim);low.rotation.x=Math.PI+1;g.add(low);L.push({g,lid,low,q,q2})}return L}
const spots=(p,L,r)=>{let m=0;for(const s of L){const d=Math.hypot(Math.abs(p[0])-s[0],p[1]-s[1],p[2]-s[2]);m=Math.max(m,1-sst(s[3]*.68,s[3]*1.2,d))}return m*(r??1)};
const mc=(a,b,k)=>a.clone().lerp(b,clamp(k));

/* ---------- 세 마리 ---------- */
function assemble(d){const root=new T.Group(),R={root,legs:[],arms:[]},all=(x,y,z)=>Math.min(d.body(x,y,z),d.head(x,y-d.hp[1],z-d.hp[2]),y);
 add(root,mesh(d.body,...d.bb,.021,d.bc,(x,y,z)=>Math.min(all(x,y,z),...d.lp.map(q=>d.leg(Math.abs(x)-q[0],y-q[1],z-q[2])))),skinT,0,0,0);
 const head=new T.Group();head.position.set(...d.hp);root.add(head);R.head=head;
 add(head,mesh(d.head,...d.hb,.0165,d.hc,(x,y,z)=>Math.min(d.head(x,y,z),d.body(x,y+d.hp[1],z+d.hp[2]))),skin,0,0,0);
 const jaw=new T.Group();jaw.position.set(...d.jp);head.add(jaw);R.jaw=jaw;add(jaw,mesh(d.jaw,...d.jb,.0155,d.jc),skin,0,0,0);add(jaw,ball,tongue,0,d.tg[0],d.tg[1],d.tg[2],.02,d.tg[3]);
 const lg=mesh(d.leg,[-.2,-d.lp[0][1]-.03,-.24],[.2,.2,.3],.0195,d.lc,(x,y,z)=>Math.min(d.leg(x,y,z),y+d.lp[0][1]));
 for(const q of d.lp)for(const i of[-1,1]){const g=new T.Group();g.position.set(i*q[0],q[1],q[2]);root.add(g);add(g,lg,skin,0,0,0,i,1,1);for(const t of[-1,0,1])add(g,ball,ivory,t*d.toe[0],-q[1]+.03,d.toe[1]-Math.abs(t)*.02,.033,.028,.034);g.userData={y:q[1],s:i,f:q[2]>0};R.legs.push(g)}
 d.more(root,head,R);return R}
function theropod(C1,sp){const col=lin(C1[0]),dk=lin(C1[1]),top=lin(C1[2]),bel=lin(C1[3]),mouth=lin('#7a1c30');
 const body=U(.16,E(0,.5,.01,.255,.3,.25),E(0,.42,-.13,.25,.22,.26),E(0,.7,.07,.2,.2,.18),C([0,.72,.05],[0,.98,.09],.175,.165),C([0,.42,-.25],[0,.29,-.62],.2,.12),C([0,.29,-.62],[0,.29,-.95],.12,.055),C([0,.29,-.95],[0,.38,-1.16],.055,.022));
 const head=cut(U(.1,E(0,.11,.0,.25,.225,.235),sp?E(0,.045,.31,.145,.105,.25):E(0,.055,.25,.19,.125,.215),E(.13,.25,.08,.09,.06,.09),E(.15,.0,.13,.1,.08,.12),E(.075,sp?.11:.13,sp?.44:.42,.045,.035,.04)),(x,y,z)=>-(y+.045)-Math.max(0,.1-z)*1.3);
 const jaw=cut(U(.06,sp?E(0,-.02,.25,.125,.075,.27):E(0,-.02,.2,.165,.085,.235),E(0,-.02,.06,.19,.07,.13)),(x,y,z)=>y-.0,.02);
 return assemble({body,bb:[[-.36,.08,-1.24],[.36,1.2,.4]],hp:[0,.97,.09],head,hb:[[-.32,-.2,-.3],[.32,.4,.62]],jaw,jb:[[-.24,-.14,-.12],[.24,.04,.58]],jp:[0,-.05,.0],tg:[.004,.24,.085,.16],
  bc(p,n){let c=mc(mc(dk,col,sst(.15,.45,p[1])),top,sst(.3,1,n[1])*.35);c=mc(c,dk,spots(p,[[.2,.68,-.12,.06],[.24,.52,-.2,.075],[.16,.5,-.42,.055],[.1,.42,-.62,.05],[.24,.4,-.02,.05]],.75));const q=Math.hypot(p[0]/.185,(p[1]-.52)/.36);const b=(1-sst(.9,1.02,q))*sst(.1,.3,n[2]);const stripe=Math.pow(.5+.5*Math.cos(p[1]*78),8)*.32;return mc(c,mc(bel,lin('#e9a45c'),stripe),b)},
  hc(p,n){if(n[1]<-.75&&p[1]<-.02&&p[2]>.08)return mouth;let c=mc(col,top,sst(.2,1,n[1])*.5+sst(.2,.45,p[2])*.35);c=mc(c,lin('#ff8f7a'),(1-sst(.03,.075,Math.hypot(Math.abs(p[0])-.21,p[1]-.02,p[2]-.17)))*.8);c=mc(c,lin('#5a1a12'),1-sst(.012,.024,Math.hypot(Math.abs(p[0])-.07,p[1]-.135,p[2]-.455)));return mc(c,dk,spots(p,[[.17,.2,-.12,.05],[.1,.3,-.08,.045]],.7))},
  jc(p,n){return n[1]>.75?mouth:mc(col,bel,sst(-.2,-.7,n[1])*0+sst(.03,.09,-p[1])*.7)},
  leg:cut(U(.08,E(0,-.05,0,.125,.19,.165),C([0,-.18,-.03],[0,-.33,.0],.095,.08),E(0,-.35,.07,.105,.06,.15)),(x,y,z)=>-(y+.4),.02),lp:[[.18,.4,-.04]],toe:[.062,.2],
  lc(p,n){return mc(col,dk,sst(-.1,-.34,p[1])*.45)},
  more(r,h,R){R.lids=eyes(h,.13,.17,.185,.098,.62,C1[0]);
   for(let i=0;i<9;i++){const a=(i-4)/4*1.25,x=Math.sin(a)*(sp?.118:.158),z=(sp?.29:.24)+Math.cos(a)*(sp?.225:.185);add(h,cone,ivory,x,-.03,z,.021,-.062,.021)}
   for(let i=0;i<6;i++){const a=(i-2.5)/2.5*1.0;add(R.jaw,cone,ivory,Math.sin(a)*(sp?.098:.135),-.006,(sp?.27:.215)+Math.cos(a)*(sp?.215:.185),.015,.04,.015)}
   if(sp)sail(r);else{for(const y of[.93,.82,.7])thorn(r,spikeM,hit(body,[0,y,-2],[0,0,1]),.13,.075,.03,[0,.5,0]);
   for(const[z,s]of[[-.3,.13],[-.43,.12],[-.56,.1],[-.69,.085],[-.82,.07],[-.94,.055]])thorn(r,spikeM,hit(body,[0,2,z],[0,-1,0]),s,s*.55,.026,[0,0,-.4])}
   for(const[y,s]of[[.27,.11],[.13,.12]])thorn(h,spikeM,hit(head,[0,y,-2],[0,0,1]),s,.07,.03,[0,.6,0]);
   const af=U(.05,C([0,0,0],[.02,-.09,.07],.062,.05),C([.02,-.09,.07],[0,-.07,.18],.05,.045)),ag=mesh(af,[-.09,-.18,-.09],[.1,.09,.26],.015,()=>top,null);
   for(const i of[-1,1]){const g=new T.Group();g.position.set(i*.2,.71,.13);r.add(g);add(g,ag,skin,0,0,0,i,1,1);for(const t of[-1,1]){const c=add(g,cone,ivory,t*.022,-.07,.21,.015,.05,.015);c.rotation.x=1.5}R.arms.push(g)}}})}
const B={
rex:()=>theropod(['#f2622e','#b93a1c','#ff8a4a','#ffd9a0']),
spi:()=>theropod(['#17a398','#0b6370','#4fd0b8','#fbe7b0'],true),
tri(){const col=lin('#2f86d8'),dk=lin('#17508f'),top=lin('#62b4f2'),bel=lin('#c4ebfa'),mouth=lin('#7a1c30'),fr=lin('#f2703c'),fd=lin('#c2452a'),ye=lin('#ffc928');
 const body=U(.16,E(0,.5,-.02,.31,.27,.34),E(0,.52,-.3,.3,.27,.3),C([0,.52,.2],[0,.58,.36],.21,.17),C([0,.48,-.5],[0,.32,-.8],.17,.08),C([0,.32,-.8],[0,.3,-1.02],.08,.022));
 const head=cut(U(.09,E(0,.07,.1,.215,.19,.22),E(0,.0,.3,.14,.115,.18),E(.12,.21,.14,.07,.05,.07),E(.13,-.01,.16,.09,.07,.1)),(x,y,z)=>-(y+.06)-Math.max(0,.1-z)*1.3);
 const jaw=cut(U(.05,E(0,-.01,.2,.125,.075,.2),E(0,-.01,.06,.15,.065,.12)),(x,y,z)=>y,.02);
 return assemble({body,bb:[[-.4,.14,-1.1],[.4,.88,.6]],hp:[0,.62,.4],head,hb:[[-.28,-.2,-.18],[.28,.32,.52]],jaw,jb:[[-.2,-.12,-.1],[.2,.04,.44]],jp:[0,-.065,.0],tg:[.004,.22,.065,.13],
  bc(p,n){let c=mc(mc(dk,col,sst(.2,.5,p[1])),top,sst(.3,1,n[1])*.4);c=mc(c,dk,spots(p,[[.16,.72,-.15,.065],[.24,.62,-.32,.07],[.12,.73,-.4,.05],[.27,.58,-.05,.05],[.1,.5,-.66,.05]],.8));return mc(c,bel,sst(-.35,-.75,n[1]))},
  hc(p,n){if(n[1]<-.75&&p[1]<-.035&&p[2]>.08)return mouth;let c=mc(col,top,sst(.2,1,n[1])*.45);return mc(c,lin('#ff8fae'),(1-sst(.03,.075,Math.hypot(Math.abs(p[0])-.17,p[1]+.005,p[2]-.22)))*.85)},
  jc(p,n){return n[1]>.75?mouth:mc(col,bel,.55)},
  leg:cut(U(.07,C([0,.02,0],[0,-.2,0],.135,.115),E(0,-.27,.02,.125,.08,.14)),(x,y,z)=>-(y+.33),.02),lp:[[.2,.33,.17],[.2,.33,-.36]],toe:[.07,.145],
  lc(p,n){return mc(col,dk,sst(0,-.3,p[1])*.45)},
  more(r,h,R){R.lids=eyes(h,.132,.12,.24,.086,.68,'#2f86d8');
   const ff=U(.05,E(0,0,0,.4,.36,.05),E(0,-.05,.03,.2,.2,.09)),g=new T.Group();g.position.set(0,.17,-.03);g.rotation.x=-.3;h.add(g);
   add(g,mesh(ff,[-.44,-.4,-.12],[.44,.4,.16],.0185,(p,n)=>{const a=Math.atan2(p[1],p[0]),q=Math.hypot(p[0]/.4,p[1]/.36);let c=mc(fr,fd,(1-sst(.6,.72,q))*(n[2]>0?1:.4));const k=Math.round(a/.45)*.45,d=Math.hypot(p[0]-Math.cos(k)*.325,p[1]-Math.sin(k)*.292);return mc(c,ye,(1-sst(.03,.042,d)))},(x,y,z)=>Math.min(ff(x,y,z),head(x,y+.17,z-.03))),skin,0,0,0);
   for(let i=0;i<13;i++){const a=-.62+i*.365;const o=add(g,cone,beakM,Math.cos(a)*.375,Math.sin(a)*.337,0,.055,.1,.035);o.rotation.z=a-Math.PI/2}
   const hf=U(.03,C([.11,.17,.2],[.155,.33,.33],.052,.036,1),C([.155,.33,.33],[.16,.47,.52],.036,.008,1),C([0,.08,.4],[0,.2,.46],.045,.01));
   add(h,mesh(hf,[-.24,.04,.12],[.24,.52,.58],.0125,(p,n)=>mc(lin('#e8c891'),lin('#fff6e2'),sst(.12,.32,p[1])),null),skin,0,0,0);
   const bf=cut(U(.04,E(0,-.0,.43,.085,.085,.09),C([0,.0,.47],[0,-.09,.52],.05,.012)),(x,y,z)=>-(y+.1),.02);add(h,mesh(bf,[-.12,-.14,.3],[.12,.12,.58],.0125,()=>ye,null),skin,0,0,0)}})},
bra:()=>sauro(['#8356cc','#4d2c8f','#b48af0','#ead9fb']),
ste:()=>sauro(['#5aa82e','#2d6a1c','#93d152','#eef3b4'],true)};
function sauro(C1,st){const col=lin(C1[0]),dk=lin(C1[1]),top=lin(C1[2]),bel=lin(C1[3]),mouth=lin('#7a1c30'),ye=lin(st?C1[1]:'#ffc928');
 const body=st?U(.17,E(0,.53,-.12,.28,.3,.36),E(0,.47,.1,.24,.22,.25),C([0,.46,.2],[0,.55,.5],.17,.125),C([0,.5,-.42],[0,.36,-.82],.19,.09),C([0,.36,-.82],[0,.42,-1.2],.09,.025)):U(.18,E(0,.5,-.02,.28,.26,.32),E(0,.5,-.26,.27,.25,.28),C([0,.56,.14],[0,.98,.3],.2,.125),C([0,.98,.3],[0,1.4,.34],.125,.105),C([0,.48,-.44],[0,.27,-.78],.17,.09),C([0,.27,-.78],[0,.2,-1.2],.09,.02));
 const head=cut(U(.08,E(0,.07,.0,.165,.145,.165),E(0,.02,.17,.14,.085,.145),E(.07,.075,.27,.035,.028,.03),E(.1,.0,.09,.075,.05,.09)),(x,y,z)=>-(y+.035)-Math.max(0,.07-z)*1.3);
 const jaw=cut(U(.05,E(0,-.01,.15,.125,.06,.155),E(0,-.01,.04,.135,.055,.1)),(x,y,z)=>y,.02);
 const dots=st?[[.2,.7,-.05,.055],[.24,.6,-.3,.06],[.25,.52,-.02,.045],[.14,.52,-.6,.045],[.2,.46,.2,.045]]:[[.1,.74,-.12,.055],[.2,.64,-.28,.06],[.07,.72,-.36,.045],[.23,.6,-.02,.05],[.1,.55,-.56,.045],[.13,.84,.2,.04],[.09,1.03,.21,.035],[.08,1.2,.235,.03],[.2,.46,-.42,.045],[.06,.42,-.72,.035]];
 return assemble({body,bb:st?[[-.38,.12,-1.28],[.38,.94,.68]]:[[-.38,.12,-1.28],[.38,1.56,.54]],hp:st?[0,.58,.54]:[0,1.42,.34],head,hb:[[-.22,-.15,-.22],[.22,.26,.38]],jaw,jb:[[-.19,-.11,-.1],[.19,.04,.36]],jp:[0,-.04,.0],tg:[.004,.17,.065,.1],
  bc(p,n){let c=mc(mc(dk,col,sst(.18,.5,p[1])),top,sst(.3,1,n[1])*.4);c=mc(c,ye,spots(p,dots));return mc(c,bel,Math.max(sst(-.35,-.75,n[1]),(st?0:1)*sst(.45,.75,n[2])*(1-sst(.08,.13,Math.abs(p[0])))*sst(.3,.5,p[1])))},
  hc(p,n){if(n[1]<-.75&&p[1]<-.015&&p[2]>.05)return mouth;let c=mc(col,top,sst(.2,1,n[1])*.45+sst(.1,.3,p[2])*.3);c=mc(c,dk,1-sst(.01,.02,Math.hypot(Math.abs(p[0])-.06,p[1]-.075,p[2]-.3)));return mc(c,lin('#ff8fc0'),(1-sst(.025,.06,Math.hypot(Math.abs(p[0])-.145,p[1]-.0,p[2]-.12)))*.85)},
  jc(p,n){return n[1]>.75?mouth:mc(col,bel,.55)},
  leg:cut(U(.07,C([0,.02,0],[0,-.22,0],.13,.105),E(0,-.29,.02,.115,.07,.13)),(x,y,z)=>-(y+.34),.02),lp:[[.185,.34,.15],[.185,.34,-.32]],toe:[.064,.132],
  lc(p,n){return mc(col,dk,sst(0,-.3,p[1])*.45)},
  more(r,h,R){R.lids=eyes(h,.104,.12,.1,.078,.75,C1[0]);if(st)plates(r,body)}})}
function slab(pts,d,m){const s=new T.Shape();s.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)s.quadraticCurveTo(...pts[i]);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:d*.6,bevelThickness:d*.6,bevelSegments:4,curveSegments:14});g.translate(0,0,-d/2);g.rotateY(Math.PI/2);return new T.Mesh(g,m)}// 옆면이 x 를 보는 판, 모양의 +x 는 -z
function plates(r,body){const a=M('#ff9a2e'),b=M('#ffc23d');[[.34,.1],[.2,.15],[.05,.2],[-.11,.235],[-.27,.23],[-.43,.19],[-.58,.15],[-.72,.11],[-.84,.08]].forEach(([z,h],i)=>{const q=hit(body,[0,2,z],[0,-1,0]);if(!q)return;const w=h*.62,o=slab([[-w*.5,-.03],[-w*1.15,h*.45,0,h*1.15],[w*1.15,h*.45,w*.5,-.03]],.022,i%2?a:b);o.position.set((i%2?1:-1)*.045,q.p[1],z);o.rotation.set(Math.atan2(q.n[2],q.n[1])*.8,0,(i%2?-1:1)*.2);o.castShadow=o.receiveShadow=true;r.add(o)});
 for(const z of[-1.0,-1.1])for(const i of[-1,1]){const c=add(r,cone,ivory,i*.02,.4,z,.024,.2,.024);c.rotation.set(-.5,0,-i*1.0)}}
function sail(r){const m=M('#ff8b3d'),o=slab([[-.12,.84],[-.05,1.12,.12,1.2],[.34,1.24,.5,.86],[.6,.55,.78,.36],[.4,.3,.05,.6]],.026,m);o.castShadow=o.receiveShadow=true;r.add(o);const rm=M('#ffd257');for(let i=0;i<6;i++){const z=-.03-i*.105,y=[.9,.84,.74,.62,.52,.44][i],l=[.2,.33,.42,.42,.3,.13][i];for(const k of[-1,1]){const c=add(r,cone,rm,k*.02,y-.06,z,.016,l,.012);c.rotation.x=-.12}}}


/* ---------- 무대 ---------- */
let rn=null,scene,cam,sun,env,floor,egg,eggN=-1,eggC,eggT;const made={};
const VW=3.3,VH=2.55,LOOK=.86,DIST=7.4;
function init(){if(rn)return;rn=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});rn.outputEncoding=T.sRGBEncoding;rn.setPixelRatio(1);rn.shadowMap.enabled=true;rn.shadowMap.type=T.PCFSoftShadowMap;rn.setClearColor(0,0);
 // 간단한 조명 상자로 반사광 만들기
 const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,32,16),new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true})));{const g=s.children[0].geometry,p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=sst(-8,14,p.getY(i)),q=mc(lin('#7a4a38'),lin('#ffe8cc'),k);c.push(q.r,q.g,q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3))}
 const bx=(x,y,z,w,h,v)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v,v),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};bx(-8,9,8,7,7,7);bx(10,4,3,3,9,2.5);
 const pg=new T.PMREMGenerator(rn);env=pg.fromScene(s,.03).texture;
 scene=new T.Scene();scene.environment=env;
 cam=new T.PerspectiveCamera(2*Math.atan(VH/2/DIST)*180/Math.PI,VW/VH,1,30);cam.position.set(0,LOOK+1.5,DIST);cam.lookAt(0,LOOK,0);cam.updateMatrixWorld();
 lights(scene,2.3,1.9);
 floor=new T.Mesh(new T.CircleGeometry(1.8,48),new T.ShadowMaterial({color:0x2a0f1c,opacity:.42}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)}
function lights(s,r,far){s.add(new T.HemisphereLight(0xfff0dc,0x8a5a4a,.22));const d=new T.DirectionalLight(0xfff0d8,1.12);d.position.set(-3.2,5.4,4.2);d.castShadow=true;d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:16});d.shadow.bias=-.0006;d.shadow.normalBias=.02;d.shadow.radius=5;s.add(d);const b=new T.DirectionalLight(0xffb070,.55);b.position.set(4,3,-5);s.add(b);return d}
function get(k){init();if(!made[k]){made[k]=B[k]();made[k].root.visible=false;scene.add(made[k].root)}return made[k]}
function getEgg(n){init();if(!egg){const pts=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI,y=-Math.cos(a);pts.push(new T.Vector2(Math.sin(a)*.36*(1-.16*y),.46+y*.46))}
  eggC=document.createElement('canvas');eggC.width=1024;eggC.height=512;eggT=new T.CanvasTexture(eggC);eggT.encoding=T.sRGBEncoding;egg=new T.Mesh(new T.LatheGeometry(pts,56),new T.MeshPhysicalMaterial({map:eggT,roughness:.45,clearcoat:.3,envMapIntensity:.6}));egg.castShadow=egg.receiveShadow=true;scene.add(egg)}
 if(n!==eggN){eggN=n;const c=eggC.getContext('2d');c.fillStyle='#fff0d4';c.fillRect(0,0,1024,512);for(let i=0;i<26;i++){const x=(i*397)%1024,y=90+(i*173)%330,r=18+(i*7)%5*9;c.fillStyle=i%3?'#ef6a3a':'#f59a5a';for(const o of[-1024,0,1024]){c.beginPath();c.ellipse(x+o,y,r,r*1.05,0,0,7);c.fill()}}
  if(n){c.lineJoin='round';for(const[w,col,dy]of[[13,'#ffffff',4],[10,'#4a1d28',0]]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();const st=n*4+2;for(let i=0;i<=st;i++)c[i?'lineTo':'moveTo'](512+(i-st/2)*46,235+dy+(i%2?-34:28));c.stroke()}}eggT.needsUpdate=true}
 return egg}
let pw=0,ph=0;const pv=()=>new T.Vector3();
let px0=640;function render(){const px=px0,h=Math.round(clamp(px,256,1150)/64)*64,w=Math.round(h*VW/VH);if(w!==pw||h!==ph){rn.setSize(w,h,false);pw=w;ph=h}rn.render(scene,cam)}
function blit(g,x,foot,u){// u: 3D 한 칸이 화면에서 몇 px 인지
 const o=pv().project(cam),a=new T.Vector3(1,0,0).project(cam),k=u/((a.x-o.x)/2*pw),w=pw*k,h=ph*k;g.drawImage(rn.domElement,x-w/2,foot-(.5-o.y/2)*h,w,h)}
const only=n=>{for(const k in made)made[k].root.visible=k===n;if(egg)egg.visible=n==='egg'};
/* ---------- 먹이: 돌아가는 모습을 그림 16장으로 구워 둠 ---------- */
const foods={};
function foodSprites(k){init();if(foods[k])return foods[k];const s=new T.Scene(),G=new T.Group();s.environment=env;lights(s,1);s.add(G);const S=160,c=new T.PerspectiveCamera(24,1,.1,10);c.position.set(0,.5,2.7);c.lookAt(0,0,0);
 if(k==='meat'){const f=U(.12,E(0,.14,0,.27,.23,.25),E(.0,-.03,0,.17,.2,.16)),a=lin('#b5502a'),b=lin('#e58a4a');add(G,mesh(f,[-.34,-.38,-.32],[.34,.36,.32],.022,(p,n)=>mc(a,b,sst(-.1,.9,n[1])*.7+Math.max(0,Math.sin(p[0]*22+p[1]*9)*.18)),null),skin,0,0,0);add(G,mesh(U(.03,C([0,-.1,0],[0,-.44,0],.062,.055),E(.075,-.47,0,.085,.075,.075)),[-.2,-.58,-.12],[.2,-.06,.12],.016,()=>lin('#fff3dc'),null),skin,0,0,0);G.rotation.z=.55}
 else if(k==='leaf'){const m=[M('#4db33d'),M('#7ccf4a'),M('#2f9140')];const st=add(G,cone,M('#8a5a3a'),0,-.46,0,.03,.8,.03);for(let i=0;i<7;i++){const y=-.2+i*.085,a=i*2.4,o=add(G,ball,m[i%3],Math.cos(a)*.17*(1-i*.06),y+.05,Math.sin(a)*.17*(1-i*.06),.27-i*.016,.035,.15);o.rotation.order='YZX';o.rotation.set(0,-a,.55)}add(G,ball,m[1],0,.42,0,.05,.13,.03)}
 else{const m=[M('#58c040'),M('#8ade55'),M('#36a047')];for(let i=0;i<26;i++){const a=i*2.4,q=Math.sqrt(i/26)*.13,o=add(G,cone,m[i%3],Math.cos(a)*q,-.4,Math.sin(a)*q,.035,.62+((i*7)%5)*.06,.014);o.rotation.order='YXZ';o.rotation.set(q*3.6,Math.PI/2-a,0)}const b=add(G,new T.TorusGeometry(.1,.03,10,24),M('#ff8b3d'),0,-.2,0);b.rotation.x=Math.PI/2;b.scale.set(1.15,1.15,1);add(G,ball,M('#ff8fc0'),.12,.2,.08,.05);add(G,ball,M('#ffd23e'),-.12,.12,.12,.045)}
 const A=[],ow=pw,oh=ph;rn.setSize(S,S,false);for(let i=0;i<16;i++){G.rotation.y=i/16*6.283;rn.render(s,c);const v=document.createElement('canvas');v.width=v.height=S;v.getContext('2d').drawImage(rn.domElement,0,0);A.push(v)}pw=ph=0;return foods[k]=A}
/* ---------- 치카치카: 머리만 크게, 둥근 이빨 16개, 세균, 칫솔 ---------- */
const DEN={rex:[.15,.235,.178,-.062,.135,.205,.18,1],spi:[.112,.285,.218,-.062,.1,.26,.212,1],bra:[.112,.165,.128,-.05,.095,.15,.128,.72],ste:[.112,.165,.128,-.05,.095,.15,.128,.72]};
let camH=null,brushG=null;
function showBody(R,on){if(R.bodyOn===on)return;R.bodyOn=on;for(const c of R.root.children)if(c!==R.head)c.visible=on;floor.visible=on;if(R.den)R.den.forEach(m=>m.visible=!on);if(R.cones)R.cones.forEach(m=>m.visible=on)}
function dental(kind){const R=get(kind);if(R.den)return R;const D=DEN[kind],z=D[7],all=[];R.cones=[R.head,R.jaw].flatMap(p=>p.children.filter(c=>c.geometry===cone&&c.material===ivory));
 R.mats=[0,1,2,3,4,5].map(()=>M('#ffffff',{roughness:.22,clearcoat:.9}));R.spots=[];R.germs=[];R.at=[];
 const throat=add(R.head,ball,M('#5a1424',{roughness:.7}),0,-.07*z,.03,.14*z,.1*z,.1*z);all.push(throat);
 for(const up of[1,0]){const P=up?R.head:R.jaw,rx=D[up?0:4],z0=D[up?1:5],rz=D[up?2:6],n=8;
  for(let i=0;i<n;i++){const a=(i-(n-1)/2)/((n-1)/2)*1.2,q=(up?0:3)+(Math.abs(a)<.45?1:a<0?0:2),x=Math.sin(a)*rx,Z=z0+Math.cos(a)*rz,y=up?D[3]:.024*z,g=new T.Group();g.position.set(x,y,Z);g.rotation.y=a;P.add(g);all.push(g);
   add(g,ball,R.mats[q],0,0,0,.031*z,(up?.047:.04)*z,.022*z);for(let k=0;k<2;k++){const b=add(g,ball,M(k?'#8a6a1c':'#6b8a2a',{roughness:.6}),(k?.011:-.012)*z,(k?-.014:.012)*z,.0185*z,.0105*z,.0125*z,.006*z);R.spots.push({b,q,s:b.scale.clone()})}}
  for(const c of[0,1,2]){const a=(c-1)*.88;R.at[(up?0:3)+c]=[P,Math.sin(a)*rx,up?D[3]:.024*z,z0+Math.cos(a)*rz,a];
   const g=new T.Group(),m=M(['#8bd13f','#b565e0','#ff7f50','#4fc3d9','#e8579a','#d9b52e'][(up?0:3)+c],{roughness:.35});g.position.set(Math.sin(a)*(rx+.03*z),(up?D[3]:.024*z)+.012*z,z0+Math.cos(a)*(rz+.035*z));P.add(g);all.push(g);add(g,ball,m,0,0,0,.034*z);
   for(let k=0;k<6;k++)add(g,ball,m,Math.cos(k*1.047)*.034*z,Math.sin(k*1.047)*.034*z,0,.0095*z);for(const i of[-1,1]){add(g,ball,white,i*.013*z,.008*z,.028*z,.011*z);add(g,ball,black,i*.013*z,.007*z,.037*z,.0055*z)}add(g,ball,black,0,-.014*z,.031*z,.009*z,.004*z,.004*z);R.germs.push({g,q:(up?0:3)+c,y:g.position.y})}}
 R.den=all;all.forEach(m=>m.visible=false);return R}
function brushMesh(){if(brushG)return brushG;brushG=new T.Group();const h=M('#ff5fa2'),w=M('#ffffff');const f=U(.03,C([0,0,0],[.12,0,0],.021,.021),C([.12,0,0],[.24,0,.01],.014,.014),C([.24,0,.01],[.62,-.03,.06],.024,.03));
 add(brushG,mesh(f,[-.05,-.09,-.05],[.68,.05,.12],.0115,p=>mc(lin('#ff5fa2'),lin('#ffffff'),1-sst(.004,.012,Math.abs(p[0]-.36)-.02)),null),skin,0,0,0);
 for(let i=0;i<6;i++)for(let k=0;k<3;k++)add(brushG,ball,(i+k)%2?w:M('#7fd4ff'),-.005+i*.024,(k-1)*.012,-.036,.0095,.0075,.026);return brushG}
const DIRTY=lin('#c9a33a'),CLEAN=lin('#ffffff');
function headView(g,kind,cx,cy,faceH,o){// o: yaw,pitch,roll,mouth,eye,smile,clean[6],zone,brush{on,dx,dy,side}
 const R=dental(kind),t=o.t,z=DEN[kind][7],E=1.55*z;only(kind);showBody(R,false);if(!camH)camH=new T.PerspectiveCamera(20,1,.5,20);
 R.root.rotation.y=0;R.root.scale.set(1,1,1);const hp=R.head.position,cY=hp.y+.05*z,dist=E/2/Math.tan(10*Math.PI/180);camH.position.set(0,cY,hp.z+.1+dist);camH.lookAt(0,cY,hp.z+.1);camH.updateMatrixWorld();
 R.head.rotation.order='YXZ';R.head.rotation.set(o.pitch-.1,o.yaw,-o.roll);R.jaw.rotation.x=.12+o.mouth*.5;const au=t%3700<140?1:0;
 R.lids.forEach((l,i)=>{const c=o.eye?o.eye[i]:au;l.lid.rotation.x=mix(-1,1.42,c);l.q.visible=l.q2.visible=c<.55;l.low.rotation.x=Math.PI+mix(1,-.5,Math.max(o.smile||0,c*.4));l.g.scale.setScalar(1)});
 R.mats.forEach((m,i)=>{m.color.copy(DIRTY).lerp(CLEAN,o.clean[i]);m.emissive.copy(CLEAN).multiplyScalar(o.clean[i]>=1?.1+.08*Math.sin(t/180+i):0)});
 for(const q of R.spots){const k=clamp(1-o.clean[q.q]*1.15);q.b.visible=k>.02;q.b.scale.copy(q.s).multiplyScalar(k)}
 for(const e of R.germs){const c=o.clean[e.q],cur=o.zone===e.q&&o.brush.on;e.g.visible=c<1;e.g.scale.setScalar(1-c*.55);e.g.position.y=e.y+Math.abs(Math.sin(t/(cur?70:260)+e.q))*.014*z;e.g.rotation.z=Math.sin(t/(cur?60:300)+e.q)*(cur?.4:.15)}
 const B=brushMesh();let out={};const at=R.at[o.zone]||R.at[1];
 if(o.brush&&o.zone<6){const[P,x,y,Z,a]=at;if(B.parent!==P)P.add(B);B.visible=true;const s=o.brush.side,k=z*1.05;B.scale.set(s*k,k,k);B.rotation.set(0,a*.75,s*.06);B.position.set(x+o.brush.dx*z-s*.05*z,y+o.brush.dy*z,Z+.075*z)}else B.visible=false;
 const px=Math.round(clamp(px0,256,1024)/64)*64;if(pw!==px||ph!==px){rn.setSize(px,px,false);pw=ph=px}rn.render(scene,camH);
 const u=faceH/(.46*z),w=E*u;g.drawImage(rn.domElement,cx-w/2,cy-w/2,w,w);
 const sp=(P,a,b,c)=>{const v=P.localToWorld(new T.Vector3(a,b,c)).project(camH);return{x:cx+v.x*w/2,y:cy-v.y*w/2}};
 out.zones=R.at.map(q=>sp(...q));out.w=w;return out}
const icons={};
return{
 food:foodSprites,head:headView,warmHead:k=>dental(k),
 icon(k){if(!icons[k]){const o=px0,v=document.createElement('canvas');v.width=v.height=112;const c=v.getContext('2d'),u={rex:112,spi:112,tri:92,bra:120,ste:120}[k],y={rex:172,spi:172,tri:120,bra:238,ste:136}[k];px0=512;this.dino(c,k,k==='ste'||k==='tri'?48:56,y,u,.45,.3,{t:900,lift:[0,0],arm:.3,mouth:.25,eye:[0,0]});px0=o;icons[k]=v}return icons[k]},
 warm:k=>get(k),
 dino(g,kind,x,foot,u,yb,yh,o){const R=get(kind),t=o.t;only(kind);showBody(R,true);const sway=Math.sin(t/1100)*.09;
  R.root.rotation.y=yb+sway;R.root.scale.set(o.sx||1,o.sy||1,o.sx||1);let rel=Math.atan2(Math.sin(yh-yb),Math.cos(yh-yb));
  R.head.rotation.order='YXZ';R.head.rotation.set(-o.mouth*.28+Math.sin(t/640)*.03,clamp(rel,-1.45,1.45),-(o.roll||0)*Math.cos(yh));R.jaw.rotation.x=.03+o.mouth*.62;
  tail.value=Math.sin(t/300)*.32+Math.sin(yb)*0;
  for(const q of R.legs){const d=q.userData,i=d.s>0?1:0,ls=o.ls||o.lift,front=Math.cos(yb)>0,l=(R.legs.length>2&&!d.f?ls[front?1-i:i]:ls[front?i:1-i]);q.position.y=d.y+l*.13;q.rotation.x=-l*.5}
  for(const[a,i]of R.arms.map((a,i)=>[a,i?1:-1]))a.rotation.set(-o.arm*1.5+Math.sin(t/500+i)*.06,i*(.15+o.arm*.3),0);
  const au=t%3700<140?1:0;R.lids.forEach((l,i)=>{const c=o.eye?o.eye[i]:au;l.lid.rotation.x=mix(-1.0,1.42,c);l.q.visible=l.q2.visible=c<.55;l.low.rotation.x=Math.PI+mix(1.0,-.5,Math.max(o.smile||0,c*.4));l.g.scale.setScalar(1+(o.wide||0)*.16)});
  render();blit(g,x,foot,u);const jp=R.jaw.localToWorld(new T.Vector3(0,0,.26)).project(cam),o0=pv().project(cam),a1=new T.Vector3(1,0,0).project(cam),k=u/(a1.x-o0.x),hp=R.head.localToWorld(new T.Vector3(0,.45,0)).project(cam);return{x:x+(jp.x-o0.x)*k,y:foot-(jp.y-o0.y)*k*VH/VW,top:foot-(hp.y-o0.y)*k*VH/VW}},
 setPx(v){px0=v},
 egg(g,x,foot,u,n,w,t){const e=getEgg(n);only('egg');e.rotation.set(0,Math.PI+Math.sin(t/1500)*.25,w);render();blit(g,x,foot,u)},
 forest(W,H,q){init();const s=new T.Scene(),asp=W/H,rnd=(i=>()=>{i=(i*16807)%2147483647;return i/2147483647})(77);s.environment=env;
  const bg=document.createElement('canvas');bg.width=16;bg.height=256;{const c=bg.getContext('2d'),l=c.createLinearGradient(0,0,0,256);l.addColorStop(0,'#4aa3df');l.addColorStop(.4,'#9fd6ee');l.addColorStop(.62,'#ffe9c0');l.addColorStop(1,'#ffd9a0');c.fillStyle=l;c.fillRect(0,0,16,256)}const bt=new T.CanvasTexture(bg);bt.encoding=T.sRGBEncoding;s.background=bt;s.fog=new T.Fog(lin('#ffe3b8'),11,62);
  const C=new T.PerspectiveCamera(38,asp,.1,120);C.position.set(0,2.0,8.5);C.lookAt(0,2.0,0);C.setViewOffset(W,H,0,-H*.1,W,H);
  const d=lights(s,12);d.position.set(-7,11,7);d.shadow.camera.far=40;d.shadow.mapSize.set(2048,2048);d.shadow.bias=-.001;
  const mt=(c,r=.85)=>new T.MeshStandardMaterial({color:lin(c),roughness:r,envMapIntensity:.45});
  const put=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;s.add(o);return o};
  const nz=(x,z)=>Math.sin(x*.7+1)*Math.cos(z*.6)*.5+Math.sin(x*1.9+z*1.3)*.18,gh=(x,z)=>sst(3,16,Math.hypot(x*.8,z-3))*(1.0+nz(x,z)*1.1)+nz(x*2,z*2)*.05;
  {const g=new T.PlaneGeometry(120,80,200,150);g.rotateX(-Math.PI/2);g.translate(0,0,-28);const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,gh(x,z));const path=1-sst(2.4,5.2,Math.hypot(x*.62,(z-4)*.8)+nz(x*2,z*2)*.7),q=mc(mc(lin('#4f9a3c'),lin('#8cc152'),.5+nz(x*1.7,z*1.4)*.8),lin('#c98a52'),path);c.push(q.r,q.g,q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();put(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.4}),0,0,0)}
  // 화산
  const vx=Math.min(9,asp*6.2),vz=-34;{const pr=[[.01,8.6],[1.3,8.7],[1.75,9.4],[2.1,9.2],[3.2,7],[5,4.4],[8,1.9],[12.5,-1]].map(a=>new T.Vector2(...a)),g=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(50),90),p=g.attributes.position,c=[];
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),r=Math.hypot(x,z),k=1+Math.sin(a*9+y*.35)*.055*sst(1.8,4,r)+Math.sin(a*21)*.02*sst(2,4,r);p.setX(i,x*k);p.setZ(i,z*k);const lava=(r<1.7?1:0)+(1-sst(.1,.2,Math.abs(Math.sin(a*2.5+Math.sin(y*1.3)*.25))))*sst(4.2,6.4,y);const q=mc(mc(lin('#7e5a4a'),lin('#a5493a'),sst(2,9,y)),lin('#ff7a1c'),clamp(lava));c.push(q.r*(1+clamp(lava)*1.6),q.g*(1+clamp(lava)*1.4),q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
   put(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,envMapIntensity:.4,side:T.DoubleSide,fog:true}),vx,0,vz);
   const cm=new T.MeshStandardMaterial({color:0xffffff,roughness:1,fog:false,envMapIntensity:.8});for(let i=0;i<16;i++){const k=i/16,o=put(ball,cm,vx+k*4.5+(rnd()-.5)*1.6,10+k*7+(rnd()-.5),vz-1+(rnd()-.5)*2);o.scale.setScalar(.8+k*1.5+rnd()*.5);o.receiveShadow=false}
   for(const[cx,cy,z]of[[-asp*9,13,-40],[-asp*2,16,-46]])for(let i=0;i<7;i++){const o=put(ball,cm,cx+(i-3)*1.35,cy+Math.sin(i*2.2)*.35,z+rnd());o.scale.set(1.5,1.0+Math.sin(i/6*3.14)*.8,1.2);o.castShadow=o.receiveShadow=false}}
  // 야자수
  const leafG=(()=>{const g=new T.PlaneGeometry(.62,2.1,6,12);g.translate(0,1.05,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i)/2.1,x=p.getX(i)*Math.sin(Math.PI*Math.min(1,v*.92+.08))**.7*(1+.12*Math.sin(v*50));p.setXYZ(i,x,Math.sin(v*1.75)*1.35,v*v*.2+(1-Math.cos(v*1.75))*1.15-Math.abs(x)*.0);p.setZ(i,p.getZ(i)-Math.abs(x)*.55)}g.computeVertexNormals();return g})();
  const lm=['#2f8f3f','#4aa845','#247a3c'].map(c=>{const m=mt(c,.55);m.side=T.DoubleSide;m.emissive=lin(c);m.emissiveIntensity=.28;return m}),tm=mt('#8a5a3a');
  const palm=(x,z,h,ln)=>{const y=gh(x,z),cv=new T.QuadraticBezierCurve3(new T.Vector3(x,y-.1,z),new T.Vector3(x+ln*.2,y+h*.55,z),new T.Vector3(x+ln,y+h,z)),g=new T.TubeGeometry(cv,36,.17,10),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const v=Math.floor(i/11)/36,c=cv.getPoint(v),k=(1.35-v*.65)*(1+.13*((v*17)%1))*(h/4.6);p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,c.y+(p.getY(i)-c.y)*k,c.z+(p.getZ(i)-c.z)*k)}g.computeVertexNormals();put(g,tm,0,0,0);
   for(let i=0;i<11;i++){const l=put(leafG,lm[i%3],x+ln,y+h,z);l.rotation.order='YXZ';l.rotation.set(.35+(i%3)*.27,i/11*6.283+rnd()*.3,0);l.scale.setScalar(h/4.6*(1+rnd()*.25))}for(let i=0;i<3;i++)put(ball,tm,x+ln+Math.cos(i*2.1)*.17,y+h-.14,z+Math.sin(i*2.1)*.17).scale.setScalar(.14*h/4.6)};
  const e=z=>Math.tan(19*Math.PI/180)*asp*(8.5-z);
  palm(-e(1)*.93,1,4.3,.35);palm(e(0)*.96,0,4.6,-.4);palm(-e(-6)*.72,-6,4.4,-.4);palm(e(-8)*.66,-8,4.2,.5);palm(-e(-14)*.42,-14,4.6,.4);palm(e(-16)*.9,-16,5,.3);palm(-e(-20)*.75,-20,5,.3);palm(e(-19)*.2,-19,4.2,-.4);
  // 바위와 고사리
  const rk=[mt('#8f857c'),mt('#a3978a')];const rock=(x,z,r)=>{const g=new T.SphereGeometry(1,28,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),k=1+.13*Math.sin(X*3.1+x)*Math.cos(Z*2.7+z)+.07*Math.sin(Y*6+X*4);p.setXYZ(i,X*k,Y*k*.72,Z*k)}g.computeVertexNormals();const o=put(g,rk[(x*7|0)&1],x,gh(x,z)+r*.2,z);o.scale.setScalar(r)};
  rock(-e(-2)*.62,-2,.42);rock(-e(-2.3)*.5,-2.4,.24);rock(e(-3)*.72,-3,.55);rock(e(2)*.8,2,.2);rock(e(-9)*.3,-9,.4);
  const fern=(x,z,r)=>{for(let i=0;i<12;i++){const l=put(leafG,lm[i%3],x,gh(x,z)-.03,z);l.rotation.order='YXZ';l.rotation.set(.1+(i%2)*.4,i/12*6.283,0);l.scale.set(r*.6,r*.55,r*.55)}};
  fern(-e(3.2)*.86,3.2,.85);fern(e(3.4)*.9,3.4,.9);fern(-e(-4)*.85,-4,1.1);fern(e(-5)*.5,-5,.8);fern(-e(-8)*.35,-8,.9);fern(e(-1)*.72,-1,.7);
  const w=Math.round(W*q),h=Math.round(H*q),out=document.createElement('canvas');out.width=w;out.height=h;rn.setSize(w,h,false);pw=ph=0;rn.render(s,C);out.getContext('2d').drawImage(rn.domElement,0,0);
  s.traverse(o=>{if(o.geometry&&o.geometry!==ball&&o.geometry!==cone)o.geometry.dispose()});bt.dispose();return out}
}})();
