// Game: runner, chaser, obstacles, junction choices, HUD, maps, sound.
{
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),LANE=2.25,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gvr.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gvr.'+k,JSON.stringify(v))}catch{}}};
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;let ratio=Math.min(devicePixelRatio||1,2);
const cam=new T.PerspectiveCamera(62,1,.4,420);
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:60;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

/* ---------- characters ---------- */
const SKIN='#9a5c36',limb=(parts,x,y,z)=>{const g=new T.Group;g.position.set(x,y,z);g.add(mesh(parts));return g};
const hero=new T.Group,body=new T.Group;hero.add(body);scene.add(hero); // faces +z
{body.add(mesh([[cyl(.25,.2,.62,10),'#c4262e',[0,1.2,0],,[1,1,.7]],[sph(.25,10),'#c4262e',[0,1.45,0],,[1.12,.5,.75]],[cyl(.06,.07,.14,8),SKIN,[0,1.6,0]],[sph(.2,14),SKIN,[0,1.82,.01],,[.92,1.08,.98]],[sph(.215,14),'#1d120d',[0,1.89,-.05],,[1,.92,1]],
  [cyl(.23,.3,.5,10),'#fffaf0',[0,.78,0],,[1,1,.75]],[cyl(.305,.31,.07,10),'#f2b632',[0,.56,0],,[1,1,.75]],[box(.09,.62,.03),'#f2b632',[.12,1.2,.18]],[box(.3,.26,.13),'#c9a15a',[0,1.22,-.24]],[box(.34,.05,.17),'#7a4a1f',[0,1.36,-.24]]].map(a=>(a[3]=a[3]||[0,0,0],a))))}
const leg=x=>limb([[cyl(.085,.07,.62,7),SKIN,[0,-.3,0]],[box(.13,.08,.26),'#5a3018',[0,-.6,.06]]],x,.66,0),arm=x=>limb([[cyl(.075,.06,.34,7),'#c4262e',[0,-.13,0]],[cyl(.055,.045,.34,7),SKIN,[0,-.36,.08],[-.5,0,0]],[sph(.06,6),SKIN,[0,-.5,.16]]],x,1.48,0);
const lL=leg(.12),lR=leg(-.12),aL=arm(.31),aR=arm(-.31);body.add(lL,lR,aL,aR);
const bubble=new T.Mesh(sph(1.15,18),new T.MeshBasicMaterial({color:'#ffd86b',transparent:true,opacity:.28,depthWrite:false}));bubble.position.y=1;hero.add(bubble);
function elephant(){const g=new T.Group,G='#77706f',D='#635c5c',b=new T.Group;g.add(b);
  b.add(mesh([[sph(.78,14),G,[0,1.35,-.1],[0,0,0],[.92,.9,1.25]],[sph(.52,14),G,[0,1.75,1],[0,0,0],[.95,1,.9]],[sph(.3,10),G,[0,2.12,.92]],[sph(.06,6),'#1a1210',[.4,1.82,1.27]],[sph(.06,6),'#1a1210',[-.4,1.82,1.27]],
    [box(.5,.72,.1),GOLD,[0,1.86,1.44],[-.18,0,0]],[sph(.13,8),'#d3121b',[0,2,1.52],[0,0,0],[1,1,.4]],[sph(.09,8),'#d3121b',[0,1.72,1.52],[0,0,0],[1,1,.4]],[cyl(.05,.02,.45,6),'#fff6e0',[.24,1.4,1.5],[1.1,0,0]],[cyl(.05,.02,.45,6),'#fff6e0',[-.24,1.4,1.5],[1.1,0,0]],
    [box(1.5,.06,.9),'#c4262e',[0,2.04,-.15]],[box(1.52,.5,.08),GOLD,[0,1.8,.28]],[box(1.52,.5,.08),GOLD,[0,1.8,-.58]],[cyl(.03,.02,.7,5),D,[0,1.3,-1.1],[.3,0,0]]]));
  const L=[];for(const[x,z]of[[.38,.55],[-.38,.55],[.38,-.65],[-.38,-.65]]){const l=limb([[cyl(.22,.24,.95,9),D,[0,-.45,0]],[cyl(.25,.25,.1,9),'#d9cbb8',[0,-.9,0]]],x,.95,z);b.add(l);L.push(l)}
  const tr=limb([[cyl(.13,.17,.55,8),G,[0,-.22,.05],[-.2,0,0]],[cyl(.09,.13,.5,8),G,[0,-.66,.16],[-.25,0,0]],[cyl(.06,.09,.35,8),G,[0,-.98,.32],[-.8,0,0]]],0,1.65,1.4);b.add(tr);
  const E=[1,-1].map(s=>{const e=limb([[cyl(.45,.45,.06,12),D,[s*.36,-.1,0],[Math.PI/2,0,0],[1,1,1.2]]],s*.4,1.9,.85);b.add(e);return e});
  g.pose=t=>{L.forEach((l,i)=>l.rotation.x=Math.sin(t+(i%3?Math.PI:0))*.6);tr.rotation.x=-.35+Math.sin(t*.5)*.3;tr.rotation.z=Math.sin(t*.35)*.25;E.forEach((e,i)=>e.rotation.y=(i?-1:1)*(.35+Math.sin(t*.6)*.3));b.position.y=Math.abs(Math.sin(t))*.07;b.rotation.z=Math.sin(t)*.03};g.pose(0);return g}
const aana=elephant();scene.add(aana);
{const l=LM.find(l=>l.name.startsWith('Punnathur')),q=pose(DE[l.k],l.s);let n=0;for(let i=0;i<60&&n<3;i++){const a=i*2.4,r=9+i*.35,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r;if(free(x,z,2)){const e=elephant();e.scale.setScalar(1.45);e.position.set(x,0,z);e.rotation.y=Math.atan2(q.x-x,q.z-z);scene.add(e);n++}}}

/* ---------- things on the road (all face +z, the way the runner is going) ---------- */
const wheel=(x,y,z,r,w=.2)=>[cyl(r,r,w,12),'#22201f',[x,y,z],[0,0,Math.PI/2]];
const KIND={
  auto:{half:1.5,wid:1.5,hit:'crash',why:'You ran into an auto',v:4.5,p:[[box(1.4,.75,2.3),'#1f1d1c',[0,.75,.1]],[box(1.1,.7,.6),'#1f1d1c',[0,.7,-1.2]],[box(1.42,.12,2.4),'#ffb81c',[0,1.16,.1]],[box(1.36,.2,2.2),'#ffb81c',[0,1.92,.15]],[box(1.3,.75,.06),'#9cc4c9',[0,1.5,-.95],[-.15,0,0]],[box(1.36,.7,.08),'#ffb81c',[0,1.55,1.2]],[cyl(.05,.05,.75,5),'#1f1d1c',[.62,1.5,.1]],[cyl(.05,.05,.75,5),'#1f1d1c',[-.62,1.5,.1]],[sph(.14,8),'#fff7d0',[0,.85,-1.5]],[box(.5,.16,.05),'#fff',[0,.5,-1.52]],wheel(0,.28,-1.2,.28),wheel(.62,.28,.8,.28),wheel(-.62,.28,.8,.28)]},
  bus:{half:4.6,wid:1.7,hit:'crash',why:'You ran into the KSRTC bus',v:6,p:[[box(2.1,1.15,9),'#c4262e',[0,1.1,0]],[box(2.1,.35,9.02),'#ffcf3f',[0,1.75,0]],[box(2.04,.8,8.8),'#38464a',[0,2.3,0]],[box(2.1,.45,9),'#c4262e',[0,2.9,0]],[box(1.9,.9,.06),'#a7cfd3',[0,2.2,-4.5]],[box(1.3,.3,.06),'#fff3b0',[0,2.92,-4.53]],[box(1.5,.3,.06),'#2a2422',[0,1.05,-4.53]],[sph(.15,8),'#fff7d0',[.8,.9,-4.5]],[sph(.15,8),'#fff7d0',[-.8,.9,-4.5]],...[-3.6,-2.4,-1.2,0,1.2,2.4,3.6].map(z=>[box(2.12,.82,.1),'#c4262e',[0,2.3,z]]),...[-3,3].flatMap(z=>[wheel(.95,.48,z,.48),wheel(-.95,.48,z,.48)])]},
  cow:{half:1,wid:1.2,hit:'crash',why:'You bumped into a cow',p:[[box(1.5,.75,.62),'#f3ead8',[0,1.1,0]],[sph(.38,9),'#a5673b',[-.35,1.15,.05],[0,0,0],[1.1,1,.95]],[box(.42,.4,.36),'#f3ead8',[1,1.45,0]],[box(.24,.24,.3),'#e0b9a0',[1.24,1.34,0]],[cyl(.02,.05,.3,5),'#5a4a3a',[.95,1.78,.14]],[cyl(.02,.05,.3,5),'#5a4a3a',[.95,1.78,-.14]],[cyl(.2,.2,.1,8),'#ff9d00',[.72,1.3,0],[0,0,1.2]],...[[.6,.2],[.6,-.2],[-.6,.2],[-.6,-.2]].map(([x,z])=>[cyl(.08,.07,.8,6),'#d9cbb2',[x,.4,z]])]},
  bar:{half:.3,wid:1.9,hit:'trip',jump:.75,why:'Tripped on a barricade',p:[[box(2.1,.32,.08),'#ffcf3f',[0,.78,0]],[box(2.1,.22,.08),'#fff',[0,.42,0]],...[-.75,-.25,.25,.75].map(x=>[box(.24,.33,.09),'#c4262e',[x,.78,0],[0,0,0]]),[box(.09,1,.5),'#4a4644',[.9,.45,0]],[box(.09,1,.5),'#4a4644',[-.9,.45,0]]]},
  nuts:{half:.7,wid:1.6,hit:'trip',jump:.6,why:'Tripped on coconuts',p:[...Array(12)].map((_,i)=>[sph(.27,7),i%3?'#6f9a3a':'#c98f3a',[(i%4-1.5)*.42+(i>8?.2:0),.25+(i>7?.34:0),((i>>2)%2-.5)*.45*(i>7?0:1)]])},
  rope:{half:.3,wid:9,hit:'trip',slide:1,why:'Caught in the festival garlands',p:[...[-3.7,3.7].flatMap(x=>[[cyl(.11,.13,3,7),'#fff3dc',[x,1.5,0]],[sph(.2,7),GOLD,[x,3.05,0]]]),[box(7.4,.12,.12),'#7a3b20',[0,2.2,0]],...[...Array(25)].map((_,i)=>[sph(.17,6),i%2?'#ff9d00':'#ffd23c',[-3.6+i*.3,1.42-Math.abs(Math.sin(i*.52))*.25,0]]),...[...Array(13)].map((_,i)=>[box(.26,.75,.03),i%2?'#4f8f3a':'#d8512e',[-3.6+i*.6,1.8,0]])]},
  board:{half:0,wid:0,hit:'',p:[[box(6.4,1.3,.14),'#1f1d1c',[0,1.5,0]],...[-2.4,-1.2,1.2,2.4].flatMap(x=>[[box(.75,.24,.05),'#ffcf3f',[x,1.7,-.09],[0,0,x<0?.8:-.8]],[box(.75,.24,.05),'#ffcf3f',[x,1.26,-.09],[0,0,x<0?-.8:.8]]]),[box(.14,1.5,.14),'#777',[2.4,.7,0]],[box(.14,1.5,.14),'#777',[-2.4,.7,0]]]},
  feather:{pick:'magnet',p:[[cyl(.025,.03,1.1,5),'#c9b25a',[0,0,0]],[sph(.34,10),'#1f8f6a',[0,.55,0],[0,0,0],[.8,1.15,.25]],[sph(.21,10),'#2456b8',[0,.6,0],[0,0,0],[1,1,.6]],[sph(.12,8),'#f2b632',[0,.6,0],[0,0,0],[1,1,1.3]]]},
  pot:{pick:'shield',p:[[sph(.36,12),'#a8562c',[0,0,0],[0,0,0],[1,.85,1]],[cyl(.24,.2,.18,10),'#8c4420',[0,.32,0]],[sph(.22,10),'#fff8dc',[0,.42,0],[0,0,0],[1,.7,1]]]},
  payasam:{pick:'double',p:[[cyl(.36,.24,.4,14),'#f2b632',[0,0,0]],[cyl(.32,.32,.05,14),'#f7e3c4',[0,.2,0]],[cyl(.4,.4,.05,14),'#d99a1e',[0,.17,0]],[sph(.05,6),'#8a4a1f',[.1,.24,.08]],[sph(.05,6),'#8a4a1f',[-.12,.24,-.05]]]}
};
for(const k in KIND)KIND[k].geo=build(KIND[k].p);
const seedM=inst((()=>{const g=build([[sph(.2,10),'#d3121b',[0,0,0],[0,0,0],[1,.85,.7]],[sph(.07,6),'#ffb0a0',[.07,.07,.11]]]);return g})(),VC,500,false);
const PU={magnet:['Peacock feather',10],shield:['Butter pot shield',15],double:['Payasam: double score',12]};

/* ---------- state ---------- */
let mode='home',S=null,startL=LM[0],drumOn=!store.get('mute',false);const visited=new Set(store.get('visited',[]));
const active=new Map();let rs=1;const rnd=()=>{rs=(Math.imul(rs,1664525)+1013904223)|0;return(rs>>>0)/4294967296};
function populate(k){
  const e=DE[k],items=[],seeds=[];let before=0;const A={items,seeds};active.set(k,A);
  const add=(t,s,l,o={})=>{const d=KIND[t],q=pose(e,s),x=l*LANE,m=new T.Mesh(d.geo,VC);m.castShadow=true;m.position.set(q.x-q.dz*x,o.y||0,q.z+q.dx*x);m.rotation.y=Math.atan2(q.dx,q.dz)+(o.r||0);scene.add(m);items.push({t,d,s,x,m,min:before+13+d.half,y:o.y||0,...o})};
  if(e.opt.S===null)add('board',e.len+HALF[e.kind]+2.2,0);
  if(S.d<1)A.first=true;
  let s=A.first?48:22,end=e.len-46;const hard=clamp(S.t/110,0,1);let lane=Math.floor(rnd()*3)-1;
  while(s<end){const r=rnd(),nada=e.kind===3;let row=0;
    if(LM.some(l=>(l.k>>1)===(k>>1)&&Math.abs((l.k===k?l.s:e.len-l.s)-s)<9)){s+=10;continue}
    if(r<.17)add('rope',s,0),row=2;
    else if(r<.32){for(const l of[-1,0,1])add('bar',s,l);row=1}
    else{const two=rnd()<.3+hard*.4,f=Math.floor(rnd()*3)-1;for(const l of[-1,0,1]){if(l===f||(!two&&l!==(f+2)%3-1))continue;const q=rnd();
        if(nada)add(q<.3?'cow':q<.65?'bar':'nuts',s,l,{r:0});
        else if(q<.13&&e.kind<2&&s>30&&end-s>10)add('bus',s+5,l,{go:e.len>160&&rnd()<.5});
        else add(q<.55?'auto':q<.65?'cow':q<.83?'bar':'nuts',s,l,{go:q<.25&&e.len>140})}
      lane=f}
    const gap=(36-hard*9)*(.9+rnd()*.35);
    if(rnd()<.8){const n=6+Math.floor(rnd()*4);for(let i=0;i<n;i++){const ss=s-6+i*2.1;if(ss>e.len-8)break;const y=row===1?.8+Math.max(0,1-((ss-s)/5)**2)*1.35:row===2&&Math.abs(ss-s)<3?.45:.8,q=pose(e,ss);seeds.push({s:ss,x:lane*LANE,y,wx:q.x-q.dz*lane*LANE,wz:q.z+q.dx*lane*LANE})}}
    S.pow-=gap;if(S.pow<0&&s+gap/2<end){S.pow=330+rnd()*200;const l=Math.floor(rnd()*3)-1;add(['feather','pot','payasam'][Math.floor(rnd()*3)],s+gap/2,l,{y:1.1,spin:1})}
    before=s;s+=gap}
}
function drop(k){for(const i of active.get(k).items)scene.remove(i.m);active.delete(k)}
function ahead(){ // keep obstacles on this road, the one just left, and every road the runner could take next
  const keep=new Set(S.tr.edges.slice(-2).map(e=>e.k)),last=S.tr.edges[S.tr.edges.length-1];
  let q=[[last.k,last.d1-S.d]];while(q.length){const[k,r]=q.pop();if(r>170)continue;for(const n of DE[k].next)if(!keep.has(n)){keep.add(n);q.push([n,r+DE[n].len])}}
  for(const k of[...active.keys()])if(!keep.has(k))drop(k);for(const k of keep)if(!active.has(k))populate(k);
}
function append(k){const e=DE[k],t=S.tr,d0=t.edges.length?t.edges[t.edges.length-1].d1:0;t.edges.push({k,d0,d1:d0+e.len});
  e.pts.forEach((p,i)=>{if(i||!t.pts.length){t.pts.push(p);t.cum.push(d0+e.cum[i])}});
  if(t.edges.length>4){t.edges.shift();const c=t.edges[0].d0-20;while(t.cum.length>3&&t.cum[1]<c){t.pts.shift();t.cum.shift()}}}
function newTarget(){S.tv.add(S.goal);const k=curE().k,opt=LM.filter(l=>!S.tv.has(l.i)).map(l=>({l,D:distTo(l)})).sort((a,b)=>a.D[k]-b.D[k]);
  if(!opt.length){S.tv.clear();return newTarget()}const c=opt[Math.floor(rnd()*Math.min(2,opt.length))];S.goal=c.l.i;S.D=c.D}
const curE=()=>S.tr.edges.find(e=>S.d<e.d1)||S.tr.edges[S.tr.edges.length-1];
function goalDist(){const c=curE(),l=LM[S.goal],s=S.d-c.d0;for(const[k,t]of[[l.k,l.s],[l.k^1,DE[l.k].len-l.s]])if(c.k===k&&t>=s)return t-s;const L=S.tr.edges[S.tr.edges.length-1];return L.d1-S.d+Math.min(...DE[L.k].next.map(n=>S.D[n]))}
function bestExit(k){let b=null,v=1e12;for(const x of['L','S','R']){const n=DE[k].opt[x];if(n!==null&&S.D[n]<v){v=S.D[n];b=x}}return b}
function begin(l){
  if(S)for(const k of[...active.keys()])drop(k);
  rs=(Date.now()^Math.random()*1e9)|0;startL=l;
  S={d:0,t:0,x:0,lane:0,y:0,vy:0,slide:0,danger:4,gap:9,seeds:0,pts:0,pw:{},pow:140,tr:{pts:[],cum:[],edges:[]},tv:new Set([l.i]),goal:l.i===1?0:1,want:null,fx:0,fz:0,run:0,dead:0,reached:[],slow:0,passed:new Set()};
  if(Math.hypot(l.x,l.z)>900)S.goal=LM.filter(o=>o!==l).sort((a,b)=>Math.hypot(a.rx-l.rx,a.rz-l.rz)-Math.hypot(b.rx-l.rx,b.rz-l.rz))[0].i; // far starts: nearest place first
  S.D=distTo(LM[S.goal]);
  // set off toward the first destination, far enough before the junction to get going
  let k=l.k,s=l.s;const go=k=>{const L=DE[k].len-(k===l.k?l.s:DE[k].len-l.s);return L+Math.min(...DE[k].next.map(n=>S.D[n]))};
  if(go(k^1)<go(k)){k^=1;s=DE[k].len-l.s}
  if(DE[k].len-s<55)s=Math.max(8,DE[k].len-55);
  append(k);S.d=0;ahead();S.d=s;for(const i of active.get(k).items)if(i.s<s+34&&i.d.hit){i.gone=true;i.m.visible=false}
  S.last=pose(S.tr,s);S.cx=S.last.dx;S.cz=S.last.dz;townAround(S.last.x,S.last.z,true);place(0);snapCam=true;
}
let snapCam=true;

/* ---------- controls ---------- */
const zone=()=>clamp(S.v*1.6,24,38);
function act(a){
  if(mode!=='run')return;
  if(a==='L'||a==='R'){const L=S.tr.edges[S.tr.edges.length-1],r=L.d1-S.d;
    if(r<zone()&&DE[L.k].opt[a]!==null){S.want=S.want===(a==='L'?'R':'L')&&DE[L.k].opt.S!==null?null:a;blip(520,.05);sign();return}
    S.lane=clamp(S.lane+(a==='L'?-1:1),-1,1)}
  if(a==='U'&&S.y<=.02){S.vy=8.6;S.slide=0;blip(300,.09,480)}
  if(a==='D'){S.slide=.72;if(S.y>0)S.vy=-13}
}
addEventListener('keydown',e=>{const a={ArrowLeft:'L',a:'L',A:'L',ArrowRight:'R',d:'R',D:'R',ArrowUp:'U',w:'U',W:'U',' ':'U',ArrowDown:'D',s:'D',S:'D'}[e.key];
  if(mode==='run'&&a){e.preventDefault();if(!e.repeat)act(a)}else if((e.key==='p'||e.key==='P'||e.key==='Escape')){if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='map')show('home')}else if((e.key==='m'||e.key==='M')&&mode==='run')mute();
  else if(e.key==='Enter'&&document.activeElement===document.body){if(mode==='home'||mode==='over')play(startL)}});
let tx=0,ty=0,tid=null;const C=$('c');
C.addEventListener('pointerdown',e=>{tid=e.pointerId;tx=e.clientX;ty=e.clientY});
addEventListener('pointermove',e=>{if(e.pointerId!==tid)return;const x=e.clientX-tx,y=e.clientY-ty;if(Math.max(Math.abs(x),Math.abs(y))<26)return;tid=null;act(Math.abs(x)>Math.abs(y)?(x<0?'L':'R'):(y<0?'U':'D'))});
addEventListener('pointerup',()=>tid=null);

/* ---------- simulation ---------- */
function die(why,sub){if(S.dead)return;S.dead=.01;S.why=why;S.sub=sub;thud();mode='dying';$('sign').hidden=true}
function trip(it){it.gone=true;if(S.pw.shield){delete S.pw.shield;toast('Butter pot saved you');blip(700,.1);return}
  if(S.danger>0&&S.t>5){S.gap=2;return die('The kutti aana caught you',it.d.why+', and your unniyappam is gone.')}
  S.danger=8;S.slow=1;thud();toast(it.d.why)}
function step(dt){
  S.t+=dt;S.slow=Math.max(0,S.slow-dt);S.v=(11+12*(1-Math.exp(-S.t/95)))*(1-.4*S.slow);S.d+=S.v*dt;S.run+=S.v*dt;
  S.pts+=S.v*dt*(S.pw.double?2:1);for(const k in S.pw)if((S.pw[k]-=dt)<=0)delete S.pw[k];
  S.x+=clamp(S.lane*LANE-S.x,-13*dt,13*dt);
  if(S.y>0||S.vy>0){S.vy-=22*dt;S.y+=S.vy*dt;if(S.y<=0){S.y=0;S.vy=0}}S.slide=Math.max(0,S.slide-dt);
  S.danger=Math.max(0,S.danger-dt);S.gap+=((S.danger?4.6:20)-S.gap)*dt*(S.danger?2.2:.7);
  const f=Math.exp(-7*dt);S.fx*=f;S.fz*=f;
  const L=S.tr.edges[S.tr.edges.length-1],left=L.d1-S.d,o=DE[L.k].opt;
  const pick=S.want&&o[S.want]!==null?S.want:o.S!==null?'S':null;
  if(left<5.5&&pick){const a=pose(S.tr,S.d);append(o[pick]);const b=pose(S.tr,S.d);S.fx+=a.x-b.x;S.fz+=a.z-b.z;if(S.want)S.lane=0;S.want=null;ahead();sign()}
  else if(left<.6){return die('You missed the turn','The road ends here. Swipe left or right when the sign lights up.')}
  // collisions, pickups
  for(const e of S.tr.edges){const A=active.get(e.k);if(!A)continue;
    for(const it of A.items){if(it.gone)continue;
      if(it.go){const far=e.d0+it.s-S.d;if(far<75&&it.s>Math.max(20,it.min)){it.s-=it.d.v*dt;const q=pose(DE[e.k],it.s);it.m.position.set(q.x-q.dz*it.x,0,q.z+q.dx*it.x);it.m.rotation.y=Math.atan2(q.dx,q.dz)}}
      if(it.spin)it.m.rotation.y+=dt*3;
      const g=e.d0+it.s-S.d,h=it.d;if(h.pick){if(Math.abs(g)<1&&Math.abs(S.x-it.x)<1.3&&S.y<2){it.gone=true;it.m.visible=false;S.pw[h.pick]=PU[h.pick][1];toast(PU[h.pick][0]);blip(660,.12,990)}continue}
      if(!h.hit||Math.abs(g)>h.half+.35||Math.abs(S.x-it.x)>h.wid/2+.28)continue;
      if(h.jump&&S.y>h.jump||h.slide&&S.slide>0&&S.y<.3)continue;
      if(h.hit==='trip'){trip(it);if(S.dead)return}
      else if(S.pw.shield){delete S.pw.shield;it.gone=true;it.m.visible=false;toast('Butter pot saved you');thud()}
      else return die(h.why,'Change lanes early: buses and autos take the whole lane.')}
    for(const s of A.seeds){if(s.got)continue;const g=e.d0+s.s-S.d;if(S.pw.magnet&&g<14&&g>-2&&!s.pull)s.pull=.001;
      if(s.pull){s.pull+=dt*4;if(s.pull<1)continue}else if(Math.abs(g)>.8||Math.abs(S.x-s.x)>.95||Math.abs(S.y+.8-s.y)>1.1)continue;
      s.got=true;S.seeds++;S.pts+=10*(S.pw.double?2:1);seedBlip()}}
  // landmarks
  const p=S.last;for(const l of LM)if(Math.hypot(p.x-l.rx,p.z-l.rz)<9){if(!S.passed.has(l.i)&&S.run>25){S.passed.add(l.i);S.reached.push(l.name);visited.add(l.i);store.set('visited',[...visited]);
      const hit=l.i===S.goal;S.pts+=hit?500:200;toast(l.name+(hit?'\n+500':'\n+200'));bell();if(hit)newTarget()}}
  else S.passed.delete(l.i);
}
function place(dt){
  const q=pose(S.tr,S.d);q.x+=S.fx;q.z+=S.fz;S.last=q;const px=q.x-q.dz*S.x,pz=q.z+q.dx*S.x,face=Math.atan2(q.dx,q.dz);
  hero.position.set(px,S.y,pz);hero.rotation.y=face;
  const c=S.d*1.05;if(S.dead){body.rotation.x=Math.max(-1.45,body.rotation.x-dt*6);body.position.set(0,.1,0)}
  else{const sl=S.slide>0;body.rotation.x+=((sl?-1.25:.1)-body.rotation.x)*Math.min(1,dt*16);body.position.y=sl?.18:Math.abs(Math.sin(c))*.08;const j=S.y>.05;lL.rotation.x=sl?-.3:j?-1:Math.sin(c)*1.05;lR.rotation.x=sl?.15:j?.7:-Math.sin(c)*1.05;aL.rotation.x=j?-2.2:-Math.sin(c)*.95;aR.rotation.x=j?-2.2:Math.sin(c)*.95}
  bubble.visible=!!S.pw.shield;
  const eg=S.dead?Math.max(1.9,S.gap-=dt*5):S.gap,eq=pose(S.tr,Math.max(S.tr.cum[0],S.d-eg));aana.visible=eg<19;aana.position.set(eq.x-eq.dz*S.x*.6,0,eq.z+eq.dx*S.x*.6);aana.rotation.y=Math.atan2(eq.dx,eq.dz);aana.pose(S.dead?S.dead*5:S.d*.8);
  // camera
  const t=Math.min(1,dt*7.5);S.cx+=(q.dx-S.cx)*t;S.cz+=(q.dz-S.cz)*t;const l=Math.hypot(S.cx,S.cz)||1,near=clamp((14-S.gap)/9,0,1),B=7.2+near*3.6,H=4.1+near*1.5;
  const X=q.x-S.cx/l*B-q.dz*S.x*.55,Z=q.z-S.cz/l*B+q.dx*S.x*.55,Y=H+S.y*.25+(calm?0:S.slow*Math.sin(S.t*50)*.1);
  if(snapCam){cam.position.set(X,Y,Z);snapCam=false}else{cam.position.x=X;cam.position.z=Z;cam.position.y+=(Y-cam.position.y)*Math.min(1,dt*5)}
  cam.lookAt(q.x+S.cx/l*7-q.dz*S.x*.4,1.35,q.z+S.cz/l*7+q.dx*S.x*.4);
  townAround(q.x,q.z);
  // seeds
  seedM.count=0;const sp=performance.now()/350;for(const A of active.values())for(const s of A.seeds){if(s.got||Math.abs(s.wx-px)+Math.abs(s.wz-pz)>190)continue;const u=s.pull||0;put(seedM,s.wx+(px-s.wx)*u,s.y+(S.y+1-s.y)*u,s.wz+(pz-s.wz)*u,sp+s.s,1.15,1.15,1.15,'#ffffff')}
  seedM.instanceMatrix.needsUpdate=true;seedM.instanceColor.needsUpdate=true;
}

/* ---------- HUD ---------- */
const nm=e=>e.name||(e.kind===3?'Temple walkway':'Local road'),fmt=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m',AR={L:'M27 32V20q0-7-7-7H7M14 6 7 13l7 7',S:'M17 32V5M9 13l8-8 8 8',R:'M7 32V20q0-7 7-7h13M20 6l7 7-7 7'};
let toastT=0,signK='';
function toast(t){const e=$('toast');e.textContent=t;e.style.whiteSpace='pre-line';e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),1500)}
function sign(){const L=S.tr.edges[S.tr.edges.length-1],left=L.d1-S.d,o=DE[L.k].opt,el=$('sign');
  if(mode!=='run'||left>95||(o.L===null&&o.R===null)){el.hidden=true;signK='';return}
  const on=left<zone(),b=bestExit(L.k),key=[L.k,on,b,S.want].join();if(key===signK)return;signK=key;el.hidden=false;el.className=on?'on':'';el.replaceChildren(...['L','S','R'].filter(x=>o[x]!==null).map(x=>{const d=document.createElement('div');d.className=(x===b?'best ':'')+(x===(S.want||(o.S!==null?'S':''))?'pick':'');d.innerHTML=`<svg viewBox="0 0 34 38"><path d="${AR[x]}"/></svg>`;d.append(nm(DE[o[x]]));return d}))}
const MX=$('mini').getContext('2d'),RC2=['#c4462a','#d9772f','#8c7b68','#7a5a9a'];
function drawRoads(g,k,box){for(const pass of[0,1])MAP.edges.forEach((e,i)=>{const p=DE[i*2].pts;if(box){const a=p[0],b=p[p.length-1],r=DE[i*2].len/2+box[2];if(Math.min(Math.hypot(a[0]-box[0],a[1]-box[1]),Math.hypot(b[0]-box[0],b[1]-box[1]))>r)return}
  if((e[2]===0)!==!!pass)return;g.strokeStyle=RC2[e[2]];g.lineWidth=(e[2]===0?2.6:e[2]===1?2.1:1.3)*k;g.beginPath();p.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()})}
const poly=(g,c)=>{g.beginPath();for(let i=0;i<c.length;i+=2)i?g.lineTo(c[i]/10,c[i+1]/10):g.moveTo(c[i]/10,c[i+1]/10);g.fill()};
function mini(){const g=MX,q=S.last,sc=296/420;g.setTransform(1,0,0,1,0,0);g.fillStyle='#d5e2b4';g.fillRect(0,0,296,296);g.translate(148,178);g.scale(sc,sc);g.rotate(-Math.atan2(q.dx,-q.dz));g.translate(-q.x,-q.z);g.lineCap=g.lineJoin='round';
  g.fillStyle='#4aa3b0';for(const c of MAP.water)if(Math.hypot(c[0]/10-q.x,c[1]/10-q.z)<600)poly(g,c);drawRoads(g,4,[q.x,q.z,330]);
  g.strokeStyle='#ffb81c';g.lineWidth=11;g.beginPath();g.moveTo(q.x,q.z);const c=curE(),e=DE[c.k];e.pts.forEach((p,i)=>{if(e.cum[i]>S.d-c.d0)g.lineTo(p[0],p[1])});let k=c.k,m=0;const l=LM[S.goal];while(m<500&&(k>>1)!==(l.k>>1)){const n=DE[k].opt[bestExit(k)];if(n==null)break;if((n>>1)===(l.k>>1)){g.lineTo(l.rx,l.rz);break}DE[n].pts.forEach(p=>g.lineTo(p[0],p[1]));m+=DE[n].len;k=n}g.stroke();
  for(const l of LM)if(Math.hypot(l.rx-q.x,l.rz-q.z)<330){g.fillStyle=l.i===S.goal?'#0b5d3b':'#fff6e0';g.strokeStyle='#34120b';g.lineWidth=3;g.beginPath();g.arc(l.rx,l.rz,14,0,7);g.fill();g.stroke()}
  g.setTransform(1,0,0,1,148,178);g.fillStyle='#34120b';g.beginPath();g.moveTo(0,-17);g.lineTo(12,13);g.lineTo(0,7);g.lineTo(-12,13);g.fill()}
let hudT=0;
function hud(dt){sign();$('score').textContent=Math.floor(S.pts).toLocaleString();if((hudT-=dt)>0)return;hudT=.1;
  $('seeds').textContent=S.seeds;$('dist').textContent=S.run<1000?Math.floor(S.run)+' m':(S.run/1000).toFixed(2)+' km';$('sname').textContent=nm(DE[curE().k]);$('goal').textContent='To '+LM[S.goal].name+', '+fmt(goalDist());
  $('pw').replaceChildren(...Object.keys(S.pw).map(k=>{const d=document.createElement('div'),b=document.createElement('b');d.textContent=PU[k][0].split(':')[0];b.style.width=S.pw[k]/PU[k][1]*100+'%';d.append(b);return d}));mini()}

/* ---------- full map ---------- */
const bigBase=document.createElement('canvas');bigBase.width=bigBase.height=1200;const BS=1200/6200;let sel=0;
function big(){const g=$('big').getContext('2d');if(!bigBase.done){bigBase.done=1;const b=bigBase.getContext('2d');b.fillStyle='#d5e2b4';b.fillRect(0,0,1200,1200);b.translate(600,600);b.scale(BS,BS);b.lineCap=b.lineJoin='round';b.fillStyle='#b9cf86';for(const[,c]of MAP.green)poly(b,c);
    b.fillStyle='#d9c7a2';for(const a of BG.values())for(const q of a)b.fillRect(q.x-q.w/2,q.z-q.w/2,q.w,q.w);b.fillStyle='#4aa3b0';for(const c of MAP.water)poly(b,c);b.strokeStyle='#5a4a44';b.setLineDash([30,20]);b.lineWidth=10;for(const c of MAP.rail){b.beginPath();xy(c).forEach((p,i)=>i?b.lineTo(...p):b.moveTo(...p));b.stroke()}b.setLineDash([]);drawRoads(b,8)}
  g.setTransform(1,0,0,1,0,0);g.drawImage(bigBase,0,0);g.font='700 30px "Baloo Chettan 2",sans-serif';g.textAlign='center';g.lineJoin='round';
  const dot=l=>{const x=600+l.rx*BS,y=600+l.rz*BS,s=l.i===sel;g.fillStyle=s?'#ffb81c':visited.has(l.i)?'#0b5d3b':'#fff6e0';g.strokeStyle='#34120b';g.lineWidth=4;g.beginPath();g.arc(x,y,s?18:11,0,7);g.fill();g.stroke();if(s){const w=g.measureText(l.name).width/2+14,X=clamp(x,w+90,1110-w),Y=y<140?y+52:y-32;g.lineWidth=9;g.strokeStyle='#fff6e0';g.strokeText(l.name,X,Y);g.fillStyle='#34120b';g.fillText(l.name,X,Y)}};
  LM.forEach(l=>l.i!==sel&&dot(l));dot(LM[sel]);
  $('list').replaceChildren(...LM.slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).map(l=>{const b=document.createElement('button'),s=document.createElement('span');b.textContent=l.name;s.textContent=visited.has(l.i)?'Visited':l.i?fmt(Math.hypot(l.x,l.z))+' away':'Centre';b.append(s);b.setAttribute('aria-pressed',l.i===sel);b.onclick=()=>{const t=$('list').scrollTop;sel=l.i;big();$('list').scrollTop=t};return b}))}
$('big').onclick=e=>{const r=$('big').getBoundingClientRect(),x=((e.clientX-r.left)/r.width*1200-600)/BS,z=((e.clientY-r.top)/r.height*1200-600)/BS;sel=LM.slice().sort((a,b)=>Math.hypot(a.rx-x,a.rz-z)-Math.hypot(b.rx-x,b.rz-z))[0].i;big()};

/* ---------- sound: a synthesised chenda beat ---------- */
let ac=null,out,nextB=0,beat=0;
function audio(){if(!ac){try{ac=new(self.AudioContext||self.webkitAudioContext);out=ac.createGain();out.connect(ac.destination);out.gain.value=drumOn?.5:0;const b=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/d.length*7);audio.n=b}catch{ac=null}}ac?.resume?.().catch?.(()=>{})}
function tone(f,l,v,f2,t=ac.currentTime,type='triangle'){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(out);o.start(t);o.stop(t+l)}
function hit(t,v,f){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=audio.n;b.type='bandpass';b.frequency.value=f;b.Q.value=1.2;g.gain.value=v;s.connect(b).connect(g).connect(out);s.start(t);tone(f*.32,.09,v*.6,f*.2,t)}
const blip=(f,l,f2)=>ac&&tone(f,l,.25,f2),thud=()=>ac&&(hit(ac.currentTime,1.6,260),tone(120,.3,.7,45)),bell=()=>ac&&[1,2.76,5.4].forEach((m,i)=>tone(620*m,1.4/(i+1),.2/(i+1),0,ac.currentTime,'sine'));
let sN=0,sT=0;function seedBlip(){const n=performance.now();sN=n-sT<500?Math.min(sN+1,9):0;sT=n;if(ac)tone(700*2**([0,2,4,7,9,12,14,16,19,21][sN]/12),.09,.13,0,ac.currentTime,'sine')}
function drums(){if(!ac||mode!=='run')return;const P=[1,0,.45,.6,.9,0,.5,.35,1,.4,.45,.6,.9,.5,.7,.8],st=60/(118+S.v*2.6)/2;if(nextB<ac.currentTime)nextB=ac.currentTime+.05;while(nextB<ac.currentTime+.2){const v=P[beat%16];if(v)hit(nextB,v*.55,beat%8===0?420:950);if(beat%8===4)hit(nextB,.2,5200);nextB+=st;beat++}}
function mute(){drumOn=!drumOn;store.set('mute',!drumOn);if(ac)out.gain.value=drumOn?.5:0;label2()}const label2=()=>$('mute').textContent=drumOn?'Sound on':'Sound off';label2();

/* ---------- screens ---------- */
function show(m){mode=m;$('home').hidden=m!=='home';$('map').hidden=m!=='map';$('stop').hidden=m!=='pause';$('over').hidden=m!=='over';$('hud').hidden=!['run','pause','dying'].includes(m);if(m==='map'){sel=startL.i;big()}if(m==='home'){$('from').textContent=startL.name;begin(startL)}}
function play(l){audio();begin(l);body.rotation.set(0,0,0);$('from').textContent=l.name;show('run');toast('Run to '+LM[S.goal].name);document.activeElement?.blur?.()}
function pause(){$('where').textContent='On '+nm(DE[curE().k])+', heading to '+LM[S.goal].name+'.';show('pause')}
function resume(){show('run')}
function over(){const best=store.get('best',0),p=Math.floor(S.pts);if(p>best)store.set('best',p);$('why').textContent=S.why;$('whysub').textContent=S.sub;$('oscore').textContent=p.toLocaleString();$('obest').textContent=Math.max(best,p).toLocaleString();$('odist').textContent=S.run<1000?Math.floor(S.run)+' m':(S.run/1000).toFixed(2)+' km';$('oseeds').textContent=S.seeds;
  const u=[...new Set(S.reached)];$('oplaces').textContent=(u.length?'You passed '+u.join(', ')+'. ':'')+`${visited.size} of ${LM.length} places visited so far.`;show('over')}
$('start').onclick=()=>play(startL);$('choose').onclick=()=>show('map');$('mapgo').onclick=()=>play(LM[sel]);$('pause').onclick=pause;$('resume').onclick=()=>{audio();resume()};$('quit').onclick=()=>{S.why='Run ended';S.sub='You stopped on '+nm(DE[curE().k])+'.';over()};$('again').onclick=()=>play(startL);$('other').onclick=()=>show('map');$('mute').onclick=()=>{audio();mute();$('mute').blur()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()});

/* ---------- loop ---------- */
let prev=0,slowN=0,tier=0;
function homeCam(t){const a=calm?.5:.5+Math.sin(t*.12)*.35,q=S.last,h=Math.atan2(q.dx,q.dz)+a,w=innerWidth<innerHeight;S.gap=4.2;place(0);const r=w?9.5:8;cam.position.set(q.x+Math.sin(h)*r,2.3,q.z+Math.cos(h)*r);const s=w?0:1.6;cam.lookAt(q.x-Math.cos(h)*-s,w?-.4:.5,q.z+Math.sin(h)*-s);
  lL.rotation.x=lR.rotation.x=0;aL.rotation.x=aR.rotation.x=0;body.rotation.x=0;body.position.y=0;aana.pose(calm?0:t*1.4)}
function frame(now){requestAnimationFrame(frame);const raw=(now-prev)/1000;prev=now;const dt=Math.min(.05,raw||0);if(!S)return;
  if(mode==='run'){const n=dt>.025?2:1;for(let i=0;i<n&&mode==='run';i++)step(dt/n);place(dt);hud(dt);drums();
    if(raw>.027&&raw<.3)slowN++;else slowN=Math.max(0,slowN-1);if(slowN>70&&tier<2){slowN=0;tier++;if(tier===1){ratio=Math.min(ratio,1.25);size()}else{sun.castShadow=false;ratio=1;size()}}}
  else if(mode==='dying'){S.dead+=dt;place(dt);if(S.dead>1.5)over()}
  else if(mode==='home')homeCam(now/1000);
  if(mode!=='map'&&mode!=='pause'&&mode!=='over')renderer.render(scene,cam)}
async function boot(){try{await Promise.race([Promise.all([document.fonts.load('700 40px "Baloo Chettan 2"'),document.fonts.ready]),new Promise(r=>setTimeout(r,2500))])}catch{}
  addSigns();show('home');$('start').disabled=false;$('start').textContent='Start running';requestAnimationFrame(frame)}
boot();
self.RUN={get S(){return S},get mode(){return mode},act,step,place,zone,bestExit,active,play:n=>play(LM[n]),curE,render:()=>{hud(1);renderer.render(scene,cam)},look:(x,y,z,a,b,c)=>{townAround(a,c,true);cam.position.set(x,y,z);cam.lookAt(a,b,c);renderer.render(scene,cam)}}; // for tests
}
