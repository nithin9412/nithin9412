// World: turns MAP (real roads, buildings, water) into a true-scale three.js scene. 1 unit = 1 metre, x = east, z = south.
const HALF=[4.6,4.2,3.8,3.8], T=THREE;
const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const LM=[ // real places: name, x, z, note
['Mammiyur Temple',38,-12],['Guruvayur Temple',366,491],['KSRTC Bus Stand',155,378],['Mammiyoor Junction',-111,-374],
['Little Flower College',228,-658],['Sree Venkitachalapathy Temple',1060,-48],['Guruvayur Railway Station',1073,200],
['Parthasarathy Temple',936,249],['Private Bus Stand',849,633],['Chamundeswari Temple',653,384],['Muthuvattur',-720,443],
['Perumthatta Siva Temple',290,1437],["Palayur St Thomas Church",-464,1822],['Chavakkad Bus Stand',-1521,1881],
['Manathala Viswanatha Temple',-2367,1218],['Punnathur Kotta Elephants',-742,-1732],["St Lazar's Church",23,-1889],
['Kottapadi Junction',1242,-2257],['Chowallurpadi',2633,-211]].map(([name,x,z],i)=>({name,x,z,i}));

/* ---------- road graph ---------- */
const DE=[], OUT={};
MAP.edges.forEach((e,i)=>{
  const p=[];for(let j=0;j<e[4].length;j+=2)p.push([e[4][j]/10,e[4][j+1]/10]);
  for(const r of[0,1]){
    const pts=r?p.slice().reverse():p,cum=[0];
    for(let j=1;j<pts.length;j++)cum.push(cum[j-1]+Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));
    const k=i*2+r;DE[k]={k,a:e[r],b:e[1-r],kind:e[2],name:MAP.names[e[3]],pts,cum,len:cum[cum.length-1]};
    (OUT[e[r]]=OUT[e[r]]||[]).push(k);
  }
});
function rawAt(P,s){ // point on a polyline, extended straight past both ends
  const{pts,cum}=P;let j=1;while(j<cum.length-1&&cum[j]<s)j++;
  const l=cum[j]-cum[j-1]||1e-6,t=(s-cum[j-1])/l,a=pts[j-1],b=pts[j];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
const SM=[-6,-3,0,3,6];
function smooth(P,s){let x=0,z=0;for(const o of SM){const q=rawAt(P,s+o);x+=q[0];z+=q[1]}return[x/5,z/5]}
function pose(P,s){const a=smooth(P,s-1),b=smooth(P,s+1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,c=smooth(P,s);return{x:c[0],z:c[1],dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l}}
for(const e of DE){ // classify the exits of each junction as left / straight / right
  const w=Math.min(12,e.len),A=rawAt(e,e.len-w),B=rawAt(e,e.len),ax=B[0]-A[0],az=B[1]-A[1];
  const o=OUT[e.b].filter(k=>k!==(e.k^1)).map(k=>{const f=DE[k],C=rawAt(f,0),D=rawAt(f,Math.min(12,f.len)),bx=D[0]-C[0],bz=D[1]-C[1];
    return{k,a:Math.atan2(ax*bz-az*bx,ax*bx+az*bz)}}).sort((p,q)=>p.a-q.a);
  let S=null;const m=o.slice().sort((p,q)=>Math.abs(p.a)-Math.abs(q.a))[0];
  if(o.length===1||Math.abs(m.a)<.87||o.every(q=>q.a<0)||o.every(q=>q.a>0))S=m;
  const L=o.filter(q=>q!==S&&q.a<(S?S.a:0)).pop(),R=o.find(q=>q!==S&&q.a>(S?S.a:0));
  e.opt={L:L?L.k:null,S:S?S.k:null,R:R?R.k:null};e.next=[e.opt.L,e.opt.S,e.opt.R].filter(k=>k!==null);
}
const PREV=DE.map(()=>[]);DE.forEach(e=>e.next.forEach(n=>PREV[n].push(e.k)));
for(const l of LM){ // where each landmark meets the road
  let b=1e9;for(let k=0;k<DE.length;k+=2){const e=DE[k];if(l.name==='Guruvayur Temple'&&e.kind!==3)continue;for(let s=0;s<=e.len;s+=3){const q=rawAt(e,s),d=Math.hypot(q[0]-l.x,q[1]-l.z);
    const pen=(s<14||s>e.len-14)?25:0;if(d+pen<b){b=d+pen;l.k=k;l.s=s}}}
  const q=rawAt(DE[l.k],l.s);l.rx=q[0];l.rz=q[1];
}
function distTo(l){ // metres to a landmark from the start of every directed edge
  const D=new Float64Array(DE.length).fill(1e9),Q=[];D[l.k]=l.s;D[l.k^1]=DE[l.k].len-l.s;Q.push(l.k,l.k^1);
  for(let i=0;i<Q.length;i++){const k=Q[i];for(const p of PREV[k]){const v=D[k]+DE[p].len;if(v<D[p]-1e-6){D[p]=v;Q.push(p)}}}
  return D;
}

/* ---------- spatial grids ---------- */
const RG=new Map(),gk=(i,j)=>i*4096+j,RC=40;
function addSeg(x1,z1,x2,z2,h){for(let i=Math.floor((Math.min(x1,x2)-12)/RC);i<=Math.floor((Math.max(x1,x2)+12)/RC);i++)for(let j=Math.floor((Math.min(z1,z2)-12)/RC);j<=Math.floor((Math.max(z1,z2)+12)/RC);j++){const k=gk(i,j);let a=RG.get(k);if(!a)RG.set(k,a=[]);a.push([x1,z1,x2,z2,h])}}
MAP.edges.forEach(e=>{const c=e[4];for(let i=0;i+3<c.length;i+=2)addSeg(c[i]/10,c[i+1]/10,c[i+2]/10,c[i+3]/10,HALF[e[2]])});
MAP.extra.forEach(([k,c])=>{for(let i=0;i+3<c.length;i+=2)addSeg(c[i]/10,c[i+1]/10,c[i+2]/10,c[i+3]/10,k===3?1.6:2.6)});
MAP.streams.forEach(([w,c])=>{for(let i=0;i+3<c.length;i+=2)addSeg(c[i]/10,c[i+1]/10,c[i+2]/10,c[i+3]/10,w/20)});
function roadGap(x,z){let m=12;for(const[a,b,c,d,h]of RG.get(gk(Math.floor(x/RC),Math.floor(z/RC)))||[]){const ux=c-a,uz=d-b,t=Math.max(0,Math.min(1,((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz||1)));m=Math.min(m,Math.hypot(x-a-ux*t,z-b-uz*t)-h)}return m}
const CELL=100,BG=new Map(),TREES=new Map();
{const b=atob(MAP.buildings),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const v=new DataView(u.buffer);
 for(let i=0;i<MAP.nb;i++){const o=i*8,B={x:v.getInt16(o,1)/10,z:v.getInt16(o+2,1)/10,w:u[o+4]/4,d:u[o+5]/4,a:u[o+6]/255*Math.PI,h:u[o+7]/4,i};
  const k=gk(Math.floor(B.x/CELL),Math.floor(B.z/CELL));let a=BG.get(k);if(!a)BG.set(k,a=[]);a.push(B)}}
function hitsBuilding(x,z,r){const ci=Math.floor(x/CELL),cj=Math.floor(z/CELL);for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++)for(const b of BG.get(gk(i,j))||[]){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.a),s=Math.sin(b.a);if(Math.abs(dx*c+dz*s)<b.w/2+r&&Math.abs(-dx*s+dz*c)<b.d/2+r)return true}return false}
const inPoly=(c,x,z)=>{let r=false;for(let i=0,j=c.length-2;i<c.length;j=i,i+=2){const a=c[i]/10,b=c[i+1]/10,p=c[j]/10,q=c[j+1]/10;if(b>z!==q>z&&x<(p-a)*(z-b)/(q-b)+a)r=!r}return r};
const nearTemple=(x,z)=>(x>304&&x<404&&z>360&&z<540)||(x>14&&x<62&&z>-34&&z<10);
const free=(x,z,r)=>roadGap(x,z)>r&&!nearTemple(x,z)&&!hitsBuilding(x,z,r)&&!MAP.water.some(c=>inPoly(c,x,z));
function cellPlants(i,j){const k=gk(i,j);let a=TREES.get(k);if(a)return a;a=[];
  if(Math.hypot(i+.5,j+.5)*CELL<3150){const n=20;for(let t=0;t<n;t++){const x=(i+hash(k,t*3))*CELL,z=(j+hash(k,t*3+1))*CELL,r=hash(k,t*3+2);if(free(x,z,1.1))a.push([x,z,r,t<13?0:1])}}
  TREES.set(k,a);return a}

/* ---------- mesh building: many primitives, one geometry ---------- */
const box=(x=1,y=1,z=1)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),sph=(r,n=12)=>new T.SphereGeometry(r,n,Math.ceil(n*.7));
function hip(w,d,h,ridge=.45,o=0){ // Kerala hipped roof, ridge along x
  const x=w/2+o,z=d/2+o,r=w*ridge/2,g=new T.BufferGeometry();
  const A=[-x,0,z],B=[x,0,z],C=[x,0,-z],D=[-x,0,-z],E=[-r,h,0],F=[r,h,0];
  g.setAttribute('position',new T.Float32BufferAttribute([A,B,F,A,F,E,B,C,F,C,D,E,C,E,F,D,A,E,A,D,C,A,C,B].flat(),3));g.computeVertexNormals();return g}
const _m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3,_s=new T.Vector3,_c=new T.Color;
function build(parts){ // [geometry,colour,[x,y,z],[rx,ry,rz],[sx,sy,sz]]
  const P=[],N=[],C=[];
  for(let[g,col,p=[0,0,0],r=[0,0,0],s=[1,1,1]]of parts){g=g.index?g.toNonIndexed():g.clone();
    g.applyMatrix4(_m.compose(_v.set(...p),_q.setFromEuler(_e.set(...r)),_s.set(...s)));_c.set(col);
    const a=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<a.length;i+=3){P.push(a[i],a[i+1],a[i+2]);N.push(n[i],n[i+1],n[i+2]);C.push(_c.r,_c.g,_c.b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g}
const VC=new T.MeshLambertMaterial({vertexColors:true}),VC2=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const mesh=(parts,m=VC)=>{const o=new T.Mesh(build(parts),m);o.castShadow=true;return o};
function canvasTex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}

const scene=new T.Scene();scene.fog=new T.Fog('#ffd2a1',70,300);
scene.background=canvasTex(4,512,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#3d93ad');l.addColorStop(.2,'#8fc3bd');l.addColorStop(.4,'#ffd2a1');l.addColorStop(1,'#ffd2a1');g.fillStyle=l;g.fillRect(0,0,w,h)});
scene.add(new T.HemisphereLight('#ffe9cf','#7d8a4a',.7));
const sun=new T.DirectionalLight('#ffe2b0',.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:220});sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;scene.add(sun,sun.target);

/* ---------- flat map layers ---------- */
function flat(col,y,tex){const P=[];return{P,
  tri(a,b,c){const u=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const q of u<0?[a,b,c]:[a,c,b])P.push(q[0],y,q[1])},
  ribbon(p,h){const n=p.length,L=[],R=[];for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],q=p[i];let nx=0,nz=0;
      const u=i?[q[0]-a[0],q[1]-a[1]]:[b[0]-q[0],b[1]-q[1]],v=i<n-1?[b[0]-q[0],b[1]-q[1]]:u,lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;
      nx=-u[1]/lu-v[1]/lv;nz=u[0]/lu+v[0]/lv;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const m=h/Math.max(.5,-nx*u[1]/lu+nz*u[0]/lu);L.push([q[0]+nx*m,q[1]+nz*m]);R.push([q[0]-nx*m,q[1]-nz*m])}
    for(let i=1;i<n;i++){this.tri(L[i-1],R[i-1],L[i]);this.tri(R[i-1],R[i],L[i])}},
  disc(x,z,r){for(let i=0;i<14;i++){const a=i/14*6.2832,b=(i+1)/14*6.2832;this.tri([x,z],[x+Math.cos(a)*r,z+Math.sin(a)*r],[x+Math.cos(b)*r,z+Math.sin(b)*r])}},
  poly(c){const v=[];for(let i=0;i<c.length;i+=2)v.push(new T.Vector2(c[i]/10,c[i+1]/10));for(const f of T.ShapeUtils.triangulateShape(v,[]))this.tri(...f.map(i=>[v[i].x,v[i].y]))},
  done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));const n=new Float32Array(P.length),uv=new Float32Array(P.length/3*2);for(let i=0;i<P.length/3;i++){n[i*3+1]=1;uv[i*2]=P[i*3]/9;uv[i*2+1]=P[i*3+2]/9}
    g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));const m=new T.Mesh(g,new T.MeshLambertMaterial({color:col,map:tex||null}));m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m}}}
const xy=c=>{const p=[];for(let i=0;i<c.length;i+=2)p.push([c[i]/10,c[i+1]/10]);return p};
const speck=(base,cols,n,s)=>canvasTex(256,256,(g,w)=>{g.fillStyle=base;g.fillRect(0,0,w,w);for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];const r=hash(i,9)*s+1;g.fillRect(hash(i,1)*w,hash(i,2)*w,r,r)}},true);
const tar=speck('#74706e',['#6a6664','#7f7b78','#625e5d'],900,3),stone=canvasTex(256,256,(g,w)=>{g.fillStyle='#d9c6a4';g.fillRect(0,0,w,w);for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle=['#e2d1b1','#d3be9a','#dccaa8'][Math.floor(hash(i,j)*3)];g.fillRect(i*32+1,j*32+1,30,30)}},true);
const grass=speck('#8fa650',['#849b47','#9bb05a','#a39a55','#7b9242'],1500,6);grass.repeat.set(70,70);
const ground=new T.Mesh(new T.PlaneGeometry(840,840),new T.MeshLambertMaterial({map:grass}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
{
  const field=flat('#a9c04e',.015),park=flat('#6f9a45',.015),play=flat('#c98f5a',.015),wat=flat('#3f9aa0',.03),bank=flat('#b9785a',.022),soil=flat('#a8623f',.045),lane=flat('#b99a78',.06),road=flat('#ffffff',.085,tar),nada=flat('#dcd2c4',.1,stone),mark=flat('#fff3d6',.125),bal=flat('#8d8078',.05),rails=flat('#5a4a44',.14);
  for(const[k,c]of MAP.green)(k===3?field:k===2?park:play).poly(c);
  for(const c of MAP.water){wat.poly(c);const p=xy(c);p.push(p[0],p[1]);if(p.length<12)bank.ribbon(p,1.3)}
  for(const[w,c]of MAP.streams)wat.ribbon(xy(c),w/20);
  for(const[k,c]of MAP.extra)lane.ribbon(xy(c),k===3?1.4:2.4);
  for(const c of MAP.rail){const p=xy(c);bal.ribbon(p,2.2);for(const o of[-.8,.8]){const q=p.map((a,i)=>{const b=p[Math.min(p.length-1,i+1)],d=p[Math.max(0,i-1)],l=Math.hypot(b[0]-d[0],b[1]-d[1])||1;return[a[0]-(b[1]-d[1])/l*o,a[1]+(b[0]-d[0])/l*o]});rails.ribbon(q,.09)}}
  MAP.edges.forEach((e,i)=>{const D=DE[i*2],p=D.pts,h=HALF[e[2]],F=e[2]===3?nada:road;soil.ribbon(p,h+1.1);F.ribbon(p,h);
    for(const q of[p[0],p[p.length-1]]){soil.disc(q[0],q[1],h+1.1);F.disc(q[0],q[1],h)}
    if(e[2]<2)for(let s=11;s<D.len-14;s+=9)mark.ribbon([rawAt(D,s),rawAt(D,s+3.5)],.09);
    if(!e[2])for(const o of[-1,1]){let r=[];for(let s=12;s<D.len-12;s+=6){const q=pose(D,s);r.push([q.x-q.dz*o*4.1,q.z+q.dx*o*4.1])}if(r.length>1)mark.ribbon(r,.07)}});
  for(const l of[field,park,play,bank,wat,soil,bal,lane,road,nada,mark,rails])l.done();
}

/* ---------- instanced town ---------- */
const wallTex=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<3;i++){const x=22+i*82;g.fillStyle='#e6ddd0';g.fillRect(x-5,30,58,66);g.fillStyle='#4b5a5e';g.fillRect(x,36,48,54);g.fillStyle='#7d9298';g.fillRect(x,36,48,12);g.fillStyle='#e6ddd0';g.fillRect(x+22,36,4,54);g.fillStyle='#d8cdbd';g.fillRect(x-8,98,64,6)}},true);
function inst(g,m,n,shadow=true){const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=true;o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);o.count=0;scene.add(o);return o}
const wallG=f=>{const g=box();g.translate(0,.5,0);const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){if(Math.abs(n.getY(i))>.5)u.setXY(i,.02,.02);else u.setY(i,u.getY(i)*f)}return g};
const WM=new T.MeshLambertMaterial({map:wallTex}),PM=new T.MeshLambertMaterial({color:'#fff'});
const walls=[1,2,3,4].map(f=>inst(wallG(f),WM,1500)),hips=inst(hip(1,1,1,.42),PM,2200),slab=inst(box(),PM,1800),signs=inst(box(),PM,900);
const palmG=(()=>{const p=[];let x=0;for(let i=0;i<4;i++){p.push([cyl(.16-.02*i,.19-.02*i,2.1,6),i%2?'#8a7358':'#9a8265',[x+.12*i,1+i*2,0],[0,0,-.12*i*.6]]);x+=.12*i}
  const f=[];for(let k=0;k<9;k++){const a=k/9*6.283,c=Math.cos(a),s=Math.sin(a),L=[[0,0],[1.1,.55],[2.2,.35],[3.1,-.6],[3.6,-1.7]],W=[.12,.5,.6,.45,.05];for(let i=0;i<4;i++){const P=(j,o)=>[c*L[j][0]-s*W[j]*o,L[j][1]-(o?.18:0),s*L[j][0]+c*W[j]*o];for(const o of[-1,1]){f.push(...P(i,0),...P(i+1,0),...P(i+1,o),...P(i,0),...P(i+1,o),...P(i,o))}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f,3));const n=new Float32Array(f.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new T.BufferAttribute(n,3));
  p.push([g,'#5f8f35',[x+.3,8,0]]);for(let i=0;i<4;i++)p.push([sph(.2,6),'#d89a3a',[x+.3+Math.cos(i*1.6)*.28,7.7,Math.sin(i*1.6)*.28]]);return build(p)})();
const bushG=(()=>{const p=[[cyl(.1,.16,1.6,5),'#7a6040',[0,.8,0]]];for(const[x,y,z,r,c]of[[0,2.5,0,1.5,'#4f8038'],[.9,2,.4,1,'#5d8f3e'],[-.8,2.1,-.5,1.1,'#477534'],[.1,3.3,-.2,1,'#6a9c45']])p.push([sph(r,7),c,[x,y,z]]);return build(p)})();
const poleG=build([[cyl(.1,.14,7.5,6),'#b9b0a4',[0,3.75,0]],[box(1.7,.12,.12),'#8c8379',[0,7,0]],[box(1.1,.1,.1),'#8c8379',[0,6.4,0]]]);
const palms=inst(palmG,VC2,1600),bushes=inst(bushG,VC,1000),poles=inst(poleG,VC,400);
const PO=[];for(let k=0;k<DE.length;k+=2){const e=DE[k];if(e.kind<2)for(let s=20,n=0;s<e.len-16;s+=42,n++){const q=pose(e,s),o=(HALF[e.kind]+1.1)*(k%4?1:-1),x=q.x-q.dz*o,z=q.z+q.dx*o;if(roadGap(x,z)>.7)PO.push([x,z,Math.atan2(-q.dz,q.dx)+Math.PI/2])}}
const WC=['#fff4dc','#ffe0b5','#f7c9a8','#d8ead0','#f6d7d0','#ffeaa8','#ffffff','#cfe2e4','#f2b98f'],RCOL=['#b5482a','#a63f25','#c25a35','#94402c'],SC=['#0b6b45','#c4262e','#1f4f9c','#f0a500','#7b2a6b','#e2571e'];
const M4=new T.Matrix4,put=(o,x,y,z,ry,sx,sy,sz,c)=>{if(o.count>=o.instanceMatrix.count)return;_q.setFromEuler(_e.set(0,ry,0));M4.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));o.setMatrixAt(o.count,M4);o.setColorAt(o.count,_c.set(c));o.count++};
let lastX=1e9,lastZ=1e9;
function townAround(x,z,force){
  ground.position.set(Math.round(x/12)*12,0,Math.round(z/12)*12);
  sun.target.position.set(x,0,z);sun.position.set(x+60,85,z+35);
  if(!force&&Math.hypot(x-lastX,z-lastZ)<35)return;lastX=x;lastZ=z;
  const all=[...walls,hips,slab,signs,palms,bushes,poles];all.forEach(o=>o.count=0);
  const R=330,i0=Math.floor((x-R)/CELL),j0=Math.floor((z-R)/CELL);
  for(let i=i0;i<=i0+7;i++)for(let j=j0;j<=j0+7;j++){
    for(const b of BG.get(gk(i,j))||[]){const dd=Math.hypot(b.x-x,b.z-z);if(dd>R)continue;
      const r=hash(b.i,1),ar=b.w*b.d,town=Math.hypot(b.x-420,b.z-420)<750||Math.hypot(b.x+1450,b.z-1850)<450;
      if(b.g===undefined)b.g=roadGap(b.x+0,b.z)-b.d/2;
      let f=b.h?Math.max(1,Math.min(4,Math.round(b.h/3.2))):ar>420?(r<.5?3:town?4:2):town&&ar>90?(r<.4?1:r<.8?2:3):r<.72?1:2;
      const H=f*3.2,W=WC[Math.floor(hash(b.i,2)*WC.length)],isHip=ar<260&&f<3&&hash(b.i,3)<(town?.5:.85);
      put(walls[f-1],b.x,0,b.z,-b.a,b.w,H,b.d,W);
      if(isHip)put(hips,b.x,H-.15,b.z,-b.a,b.w+1.3,Math.min(3.4,b.d*.34),b.d+1.3,RCOL[Math.floor(r*4)]);else put(slab,b.x,H+.2,b.z,-b.a,b.w+.6,.5,b.d+.6,'#e9dcc6');
      if(b.g<9&&town&&ar>50)put(signs,b.x,2.95,b.z,-b.a,b.w+.5,.8,b.d+.5,SC[Math.floor(hash(b.i,4)*6)])}
    for(const[a,c,r,t]of cellPlants(i,j)){if(Math.hypot(a-x,c-z)>R)continue;const s=.8+r*.5;put(t?bushes:palms,a,0,c,r*40,s,s*(t?1:.85+hash(r*999)*.4),s,r<.5?'#ffffff':'#e9efcf')}}
  for(const p of PO)if(Math.abs(p[0]-x)<220&&Math.abs(p[1]-z)<220)put(poles,p[0],0,p[1],p[2],1,1,1,'#ffffff');
  for(const o of all){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
}

/* ---------- temples, canopy, arches ---------- */
const TILE='#ad4427',GOLD='#f2b632',WOOD='#7a3b20',WHITE='#fff3dc',LAT='#b9583a';
function hall(p,x,z,w,d,h,rh,col=WHITE,roof=TILE,y=0){const flip=d>w;p.push([box(w,h,d),col,[x,y+h/2,z]],[box(w+.3,.5,d+.3),WOOD,[x,y+.25,z]],[box(w+.2,.35,d+.2),WOOD,[x,y+h-.2,z]],[hip(flip?d:w,flip?w:d,rh,.6,1.2),roof,[x,y+h,z],[0,flip?Math.PI/2:0,0]])}
function gopuram(p,x,z,w,d){hall(p,x,z,w,d,5,2.4);p.push([box(d*1.02,3.6,w*.32),'#4a2114',[x,1.8,z],[0,Math.PI/2,0]]);hall(p,x,z,w*.66,d*.66,3,2.6,WHITE,TILE,6.6);for(const o of[-1,0,1])p.push([new T.ConeGeometry(.22,1.1,6),GOLD,[x,12.6,z+o*d*.13]])}
const lamp=(p,x,z,h)=>{p.push([cyl(.25,.45,h,8),'#6b5a3c',[x,h/2,z]]);for(let i=1;i<7;i++)p.push([cyl(.95-i*.09,.95-i*.09,.14,12),GOLD,[x,i*h/7+.4,z]])};
const flag=(p,x,z,h)=>{p.push([cyl(1.1,1.4,1.2,8),LAT,[x,.6,z]],[cyl(.2,.3,h,10),GOLD,[x,h/2,z]]);for(let i=1;i<h/1.5;i++)p.push([cyl(.36,.36,.18,10),'#d99a1e',[x,i*1.5,z]]);p.push([box(1.6,.5,.5),GOLD,[x+.4,h+.2,z]])};
{let p=[]; // Guruvayur: nalambalam ring, two-tier sreekovil, golden flagstaff to the east
 for(const[x,z,w,d]of[[363,470,46,6],[363,514,46,6],[343,492,6,40]])hall(p,x,z,w,d,4.2,2.4);
 hall(p,383,477,6,10,4.2,2.4);hall(p,383,507,6,10,4.2,2.4);gopuram(p,384,492,8,14);
 hall(p,361,492,13,13,5,3,'#e8c274','#c9862b');hall(p,361,492,7.5,7.5,2.4,3.6,'#e8c274',GOLD,7);p.push([new T.ConeGeometry(.35,1.6,8),GOLD,[361,13.7,492]]);
 flag(p,391.5,492,20);lamp(p,391,482,7);lamp(p,391,502,7);scene.add(mesh(p));
 p=[];hall(p,38,-12,12,12,4.4,2.8,'#f0d2a0','#b87426');hall(p,38,-12,6.6,6.6,2.2,3.2,'#f0d2a0',GOLD,6.6);p.push([new T.ConeGeometry(.3,1.4,8),GOLD,[38,12.6,-12]]);
 for(const[x,z,w,d]of[[38,-24,26,3.6],[24,-12,3.6,22]])hall(p,x,z,w,d,3.6,1.7);gopuram(p,38,1,12,6);flag(p,48.5,-12,13);lamp(p,30,5.5,5);lamp(p,46,5.5,5);scene.add(mesh(p));
 // East Nada's roofed walkway
 p=[];for(let k=0;k<DE.length;k+=2)if(DE[k].name==='East Nada Walkway')for(let s=12;s<DE[k].len-10;s+=9){const q=pose(DE[k],s),a=Math.atan2(-q.dz,q.dx);for(const o of[-4.5,4.5])p.push([cyl(.14,.18,8.4,6),'#e8dcc4',[q.x-q.dz*o,4.2,q.z+q.dx*o]]);p.push([box(9.3,.18,9.8),'#d8512e',[q.x,8.5,q.z],[0,a,0]],[box(.25,.3,9.6),'#f2b632',[q.x,8.2,q.z],[0,a,0]])}
 scene.add(mesh(p));
}
const label=(txt,w=512,bg='#a3341c',fg='#fff6e0')=>canvasTex(w,96,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='#ffb81c';g.lineWidth=6;g.strokeRect(6,6,W-12,H-12);g.fillStyle=fg;let s=52;do g.font=`700 ${s}px "Baloo Chettan 2","Trebuchet MS",sans-serif`;while(g.measureText(txt).width>W-44&&--s>16);g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,H/2+4)});
function addSigns(){ // called once the font is ready
  for(const l of LM){const e=DE[l.k],q=pose(e,l.s),h=HALF[e.kind]+.9,g=new T.Group,p=[];
    for(const o of[-h,h]){p.push([cyl(.28,.34,6.2,8),'#fff3dc',[o,3.1,0]]);for(let i=0;i<6;i++)p.push([cyl(.36,.36,.35,8),i%2?'#ffb81c':'#d8512e',[o,.8+i,0]]);p.push([sph(.45,8),GOLD,[o,6.6,0]])}
    for(let i=0;i<=16;i++){const t=i/16*2-1;p.push([sph(.24,6),i%2?'#ff9d00':'#ffd23c',[t*h,5.1-.8*(1-t*t)*Math.abs(Math.sin(t*6)),0]])}
    p.push([box(h*2+.8,1.5,.25),'#a3341c',[0,6,0]]);g.add(mesh(p));
    const m=new T.MeshBasicMaterial({map:label(l.name,640)});for(const s of[1,-1]){const b=new T.Mesh(new T.PlaneGeometry(h*2+.4,1.35),m);b.position.set(0,6,s*.14);if(s<0)b.rotation.y=Math.PI;g.add(b)}
    g.position.set(q.x,0,q.z);g.rotation.y=Math.atan2(q.dx,q.dz);scene.add(g)}
  for(const[n,X,Y]of MAP.stops){const x=X/10,z=Y/10;let b=null,bd=30;for(let k=0;k<DE.length;k+=2)for(let s=12;s<DE[k].len-12;s+=4){const q=rawAt(DE[k],s),d=Math.hypot(q[0]-x,q[1]-z);if(d<bd){bd=d;b=[k,s]}}
    if(!b)continue;const q=pose(DE[b[0]],b[1]),side=((x-q.x)*-q.dz+(z-q.z)*q.dx)>0?1:-1,o=(HALF[DE[b[0]].kind]+2.3)*side,px=q.x-q.dz*o,pz=q.z+q.dx*o;if(roadGap(px,pz)<1)continue;
    const g=new T.Group;g.add(mesh([[box(5,.2,2.4),'#1f6f5c',[0,2.9,0]],[box(5,2.4,.12),'#f3e3c2',[0,1.4,-1.1]],[box(4.4,.12,.6),WOOD,[0,.6,-.7]],[cyl(.07,.07,2.9,6),'#777',[-2.3,1.45,1]],[cyl(.07,.07,2.9,6),'#777',[2.3,1.45,1]]]));
    const b2=new T.Mesh(new T.PlaneGeometry(4.6,.8),new T.MeshBasicMaterial({map:label(n,512,'#0b5d3b','#fff')}));b2.position.set(0,3.4,.9);g.add(b2);g.position.set(px,0,pz);g.rotation.y=Math.atan2(q.dz*side,-q.dx*side);scene.add(g)}
}
