// Map logic: road graph, routing, landmarks and spatial lookups from MAP. 1 unit = 1 metre, x = east, z = south.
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
function nearRoad(x,z){let m=60,p=null;for(const[a,b,c,d,h]of RG.get(gk(Math.floor(x/RC),Math.floor(z/RC)))||[]){if(h<3)continue;const ux=c-a,uz=d-b,t=Math.max(0,Math.min(1,((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz||1))),e=Math.hypot(x-a-ux*t,z-b-uz*t)-h;if(e<m){m=e;p=[a+ux*t,b+uz*t,e]}}return p}
const inTown=(x,z)=>Math.hypot(x-420,z-420)<750||Math.hypot(x+1450,z-1850)<450;
function cellPlants(i,j){const k=gk(i,j);let a=TREES.get(k);if(a)return a;a=[]; // [x,z,random,kind] kind 0 palm, 1 tree, 2 banana, 3 bush
  if(Math.hypot(i+.5,j+.5)*CELL<3150)for(let t=0;t<72;t++){const x=(i+hash(k,t*3))*CELL,z=(j+hash(k,t*3+1))*CELL,r=hash(k,t*3+2),q=t<24?0:t<39?1:t<51?2:3;if(free(x,z,q===1?2.2:1.2))a.push([x,z,r,q])}
  TREES.set(k,a);return a}
