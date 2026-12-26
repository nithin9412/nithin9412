// Game: runner, chaser, obstacles, junction choices, HUD, maps, sound.
{
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),LANE=2.25,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gvr.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gvr.'+k,JSON.stringify(v))}catch{}}};
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;const phone=matchMedia('(pointer:coarse)').matches;let ratio=Math.min(devicePixelRatio||1,phone?1.5:2);if(phone){sun.shadow.mapSize.set(1024,1024);VIEW=240;scene.fog.far=240}
const cam=new T.PerspectiveCamera(62,1,.3,450);
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:60;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

/* ---------- characters ---------- */
const hero=new T.Group,body=new T.Group;hero.add(body);scene.add(hero);let man,aana;const herd=[];const peds=[];
const bubble=new T.Mesh(new T.SphereGeometry(1.15,28,20),new T.MeshPhysicalMaterial({color:lin('#ffe9a8'),transparent:true,opacity:.2,roughness:.05,clearcoat:1,depthWrite:false}));bubble.position.y=1;hero.add(bubble);
function caparison(c){ // gold nettipattam and red cloth, draped on by projecting a grid onto the real head and back
  const skin=new T.Mesh(GC.elephant[c.meta.meshes.findIndex(m=>m.mat==='hide')],new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Raycaster,bone=n=>c.meta.bones.find(b=>b.name===n).pos;
  const drape=(nu,nv,from,dir,lift)=>{const P=[],I=[],ok=[];for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){const o=from(u/nu*2-1,v/nv);ray.set(o,dir);const h=ray.intersectObject(skin)[0];ok.push(!!h);const p=h?h.point:o;P.push(p.x-dir.x*lift,p.y-dir.y*lift,p.z-dir.z*lift)}
    const n=nu+1;for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const a=v*n+u,q=[a,a+n,a+1,a+1,a+n,a+n+1];if([a,a+1,a+n,a+n+1].every(k=>ok[k]))I.push(...q)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return{g,P,ok}};
  const add=(b,o)=>{const p=bone(b);o.position.set(-p[0],-p[1],-p[2]);o.castShadow=true;c.B[b].add(o)},gold=(e=0)=>std({color:lin(e?'#f3c65a':'#d9992e'),metalness:1,roughness:.28,envMapIntensity:1.1,side:T.DoubleSide});
  const box3=new T.Box3().setFromBufferAttribute(skin.geometry.attributes.position),top=box3.max.y,W=v=>.2*(1-.72*Math.pow(v,1.5));
  const f=drape(14,24,(u,v)=>new T.Vector3(u*W(v),top-.1-v*.62,box3.max.z+1),new T.Vector3(0,0,-1),.018);add('head',new T.Mesh(f.g,gold()));
  const B=[];for(let v=2;v<24;v+=3)for(let u=1;u<14;u+=v>15?4:v>9?3:2){const k=v*15+u;if(f.ok[k])B.push(k)}const st=new T.InstancedMesh(new T.SphereGeometry(.019,10,7),gold(1),B.length);B.forEach((k,i)=>{M4.makeTranslation(f.P[k*3],f.P[k*3+1],f.P[k*3+2]);st.setMatrixAt(i,M4)});add('head',st);
  const cl=drape(20,16,(u,v)=>new T.Vector3(u*.44,top+1,.32-v*.95),new T.Vector3(0,-1,0),.022);add('body',new T.Mesh(cl.g,std({color:lin('#a3121c'),roughness:.8,side:T.DoubleSide,map:TX.plaster})));
  for(const[a,b]of[[0,.05],[.95,1]]){const t=drape(20,1,(u,v)=>new T.Vector3(u*.44,top+1,.32-(a+(b-a)*v)*.95),new T.Vector3(0,-1,0),.028);add('body',new T.Mesh(t.g,gold()))}}
function cast(){man=creature('hero',{outfit_male_casualsuit03:'#b3392c'});body.add(man);aana=creature('elephant');caparison(aana);scene.add(aana);
  const l=LM.find(l=>l.name.startsWith('Punnathur')),q=pose(DE[l.k],l.s);let n=0;for(let i=0;i<60&&n<3;i++){const a=i*2.4,r=9+i*.35,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r;if(free(x,z,2)){const e=creature('elephant');e.scale.setScalar(1.4);e.position.set(x,0,z);e.rotation.y=Math.atan2(q.x-x,q.z-z);walkBeast(e,i,{amp:0});scene.add(e);herd.push(e);n++}}
  FACE.slice(0,phone?4:8).forEach(([n,t],i)=>{const c=creature(n,t);c.visible=false;c.ph=i*1.7;c.walk=i%3!==0;scene.add(c);peds.push(c)})}
function crowd(dt,px,pz){ // people walking the road edge, reused as the runner moves on
  for(const c of peds){if(c.at){const dx=c.position.x-px,dz=c.position.z-pz;if(dx*S.last.dx+dz*S.last.dz<-9||Math.hypot(dx,dz)>120)c.at=null}
    if(!c.at){const L=S.tr.edges[S.tr.edges.length-1],pool=[...S.tr.edges.filter(e=>e.d1>S.d).map(e=>[e.k,Math.max(14,S.d-e.d0+(snapPeds?12:55))]),...DE[L.k].next.map(k=>[k,14])],[k,s0]=pool[Math.floor(Math.random()*pool.length)],e=DE[k],s=s0+Math.random()*50;c.visible=false;if(s>e.len-14)continue;const q=pose(e,s),sd=Math.random()<.5?1:-1,o=(HALF[e.kind]+.75)*sd,x=q.x-q.dz*o,z=q.z+q.dx*o;if(roadGap(x,z)<.45||hitsBuilding(x,z,.4)||peds.some(p=>p!==c&&p.at&&Math.hypot(p.position.x-x,p.position.z-z)<2.2))continue;c.at={k,s,o,dir:Math.random()<.6?-1:1};c.visible=true}
    const a=c.at,e=DE[a.k];if(c.walk){a.s+=a.dir*1.15*dt;if(a.s<12||a.s>e.len-12){a.dir*=-1;a.s=clamp(a.s,12,e.len-12)}c.ph+=dt*4.6}const q=pose(e,a.s);c.position.set(q.x-q.dz*a.o,.03,q.z+q.dx*a.o);c.rotation.y=c.walk?Math.atan2(q.dx*a.dir,q.dz*a.dir):Math.atan2(q.dz*Math.sign(a.o),-q.dx*Math.sign(a.o))+.5;gait(c,c.walk?c.ph:1.5,{run:0,amp:c.walk?1:.06})}snapPeds=false}
let snapPeds=true;
const PU={magnet:['Peacock feather',10],shield:['Butter pot shield',15],double:['Payasam: double score',12]};

/* ---------- state ---------- */
let mode='home',S=null,startL=LM[0],drumOn=!store.get('mute',false);const visited=new Set(store.get('visited',[]));
const active=new Map();let rs=1;const rnd=()=>{rs=(Math.imul(rs,1664525)+1013904223)|0;return(rs>>>0)/4294967296};
function populate(k){
  const e=DE[k],items=[],seeds=[];let before=0;const A={items,seeds};active.set(k,A);
  const add=(t,s,l,o={})=>{const d=KIND[t],q=pose(e,s),x=l*LANE,m=prop(t);m.position.set(q.x-q.dz*x,o.y||0,q.z+q.dx*x);m.rotation.y=Math.atan2(q.dx,q.dz)+(o.r||0);scene.add(m);items.push({t,d,s,x,m,min:before+13+d.half,y:o.y||0,...o})};
  if(e.opt.S===null)add('board',e.len+HALF[e.kind]+2.2,0);
  if(S.d<1)A.first=true;
  let s=A.first?48:22,end=e.len-46;const hard=clamp(S.t/110,0,1);let lane=Math.floor(rnd()*3)-1;
  while(s<end){const r=rnd(),nada=e.kind===3;let row=0,tail=0;
    if(LM.some(l=>(l.k>>1)===(k>>1)&&Math.abs((l.k===k?l.s:e.len-l.s)-s)<9)){s+=10;continue}
    if(r<.17)add('rope',s,0),row=2;
    else if(r<.32){for(const l of[-1,0,1])add('bar',s,l);row=1}
    else{const two=rnd()<.3+hard*.4,f=Math.floor(rnd()*3)-1;for(const l of[-1,0,1]){if(l===f||(!two&&l!==(f+2)%3-1))continue;const q=rnd();
        if(nada)add(q<.3?'cow':q<.65?'bar':'nuts',s,l,{r:0});
        else if(q<.13&&e.kind<2&&s>30&&end-s>10){add('bus',s+5,l,{go:e.len>160&&rnd()<.5});tail=9.6}
        else add(q<.55?'auto':q<.65?'cow':q<.83?'bar':'nuts',s,l,{go:q<.25&&e.len>140})}
      lane=f}
    const gap=(36-hard*9)*(.9+rnd()*.35);
    if(rnd()<.8){const n=6+Math.floor(rnd()*4);for(let i=0;i<n;i++){const ss=s-6+i*2.1;if(ss>e.len-8)break;const y=row===1?.8+Math.max(0,1-((ss-s)/5)**2)*1.35:row===2&&Math.abs(ss-s)<3?.45:.8,q=pose(e,ss);seeds.push({s:ss,x:lane*LANE,y,wx:q.x-q.dz*lane*LANE,wz:q.z+q.dx*lane*LANE})}}
    S.pow-=gap;if(S.pow<0&&s+gap/2<end){S.pow=330+rnd()*200;const l=Math.floor(rnd()*3)-1;add(['feather','pot','payasam'][Math.floor(rnd()*3)],s+gap/2,l,{y:1.1,spin:1})}
    before=s+tail;s+=gap+tail*.7}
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
  S.last=pose(S.tr,s);S.cx=S.last.dx;S.cz=S.last.dz;snapPeds=true;peds.forEach(c=>c.at=null);townAround(S.last.x,S.last.z,true);place(0);snapCam=true;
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
      if(it.spin)it.m.rotation.y+=dt*2.4;if(it.m.beast)walkBeast(it.m.beast,S.t*2+it.s,{amp:0});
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
  const c=S.d*.92,sl=S.slide>0,j=S.y>.05;if(S.dead){body.rotation.x=Math.max(-1.45,body.rotation.x-dt*6);body.position.set(0,.12,0);gait(man,1.2,{run:1,amp:.4})}
  else{body.rotation.x+=((sl?-1.02:0)-body.rotation.x)*Math.min(1,dt*16);body.position.y=sl?.02:j?0:Math.abs(Math.cos(c))*.07;body.position.z=sl?.5:0;gait(man,c,{run:1,air:j,slide:sl})}
  bubble.visible=!!S.pw.shield;
  const eg=S.dead?Math.max(1.9,S.gap-=dt*5):S.gap,eq=pose(S.tr,Math.max(S.tr.cum[0],S.d-eg)),ex=S.dead?S.x-1.1:S.x*.4;aana.visible=eg<19;aana.position.set(eq.x-eq.dz*ex,0,eq.z+eq.dx*ex);aana.rotation.y=Math.atan2(eq.dx,eq.dz);walkBeast(aana,S.dead?2:S.d*1.05,{reach:S.dead?1:.4,amp:S.dead?.1:1});
  crowd(dt,px,pz);for(const e of herd)e.visible=Math.hypot(e.position.x-q.x,e.position.z-q.z)<160;dome.position.set(q.x,-6,q.z);TX.waterN.offset.x=performance.now()/90000;
  const E=S.tr.edges[S.tr.edges.length-1],left=E.d1-S.d,ot=DE[E.k].opt;arrow.visible=!S.dead&&mode==='run'&&left<85&&left>4&&(ot.L!==null||ot.R!==null);
  if(arrow.visible){const b=bestExit(E.k),n=DE[ot[b]??E.k],a=pose(DE[E.k],DE[E.k].len-1),w=pose(n,8),k=.8+Math.min(1,left/60)*.9;arrow.position.set(a.x,3.5+(calm?0:Math.sin(performance.now()/300)*.12),a.z);arrow.rotation.set(0,b==='S'?Math.atan2(a.dx,a.dz):Math.atan2(w.dx,w.dz),0);arrow.rotateX(-.32);arrow.scale.setScalar(k)}
  // camera
  const t=Math.min(1,dt*7.5);S.cx+=(q.dx-S.cx)*t;S.cz+=(q.dz-S.cz)*t;const l=Math.hypot(S.cx,S.cz)||1,near=clamp((14-S.gap)/9,0,1),B=5.7+near*3.4,H=2.95+near*1.15;
  const X=q.x-S.cx/l*B-q.dz*S.x*.55,Z=q.z-S.cz/l*B+q.dx*S.x*.55,Y=H+S.y*.25+(calm?0:S.slow*Math.sin(S.t*50)*.1);
  if(snapCam){cam.position.set(X,Y,Z);snapCam=false}else{cam.position.x=X;cam.position.z=Z;cam.position.y+=(Y-cam.position.y)*Math.min(1,dt*5)}
  cam.lookAt(q.x+S.cx/l*7-q.dz*S.x*.4,1.2,q.z+S.cz/l*7+q.dx*S.x*.4);
  townAround(q.x,q.z);
  // seeds
  seedM.count=0;const sp=performance.now()/350;for(const A of active.values())for(const s of A.seeds){if(s.got||Math.abs(s.wx-px)+Math.abs(s.wz-pz)>190)continue;const u=s.pull||0;put(seedM,s.wx+(px-s.wx)*u,s.y+(S.y+1-s.y)*u,s.wz+(pz-s.wz)*u,sp+s.s,1,1,1,null)}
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
function homeCam(t,dt){const w=innerWidth<innerHeight,q=S.last,h=Math.atan2(q.dx,q.dz)+(calm?.5:.45+Math.sin(t*.12)*.25);S.gap=3.4;S.x=0;place(dt);arrow.visible=false;gait(man,1.5,{run:0,amp:.05});man.B.neck01.rotation.y=.25;body.position.y=0;walkBeast(aana,calm?0:t*1.6,{amp:0});const r=w?6.6:5.2;cam.position.set(q.x+Math.sin(h)*r,1.75,q.z+Math.cos(h)*r);const s=w?0:1.3;cam.lookAt(q.x+Math.cos(h)*s,w?-.2:.2,q.z-Math.sin(h)*s)}
function frame(now){requestAnimationFrame(frame);const raw=(now-prev)/1000;prev=now;const dt=Math.min(.05,raw||0);if(!S)return;
  if(mode==='run'){const n=dt>.025?2:1;for(let i=0;i<n&&mode==='run';i++)step(dt/n);place(dt);hud(dt);drums();
    if(raw>.027&&raw<.3)slowN++;else slowN=Math.max(0,slowN-1);if(slowN>70&&tier<2){slowN=0;tier++;if(tier===1){ratio=Math.min(ratio,1.25);size()}else{ratio=1;VIEW=190;scene.fog.far=200;scene.fog.near=40;peds.splice(3).forEach(c=>scene.remove(c));townAround(lastX,lastZ,true);size()}}}
  else if(mode==='dying'){S.dead+=dt;place(dt);if(S.dead>1.5)over()}
  else if(mode==='home')homeCam(now/1000,dt);
  if(mode!=='map'&&mode!=='pause'&&mode!=='over')renderer.render(scene,cam)}
async function boot(){const b=$('start');LOAD.on=f=>b.textContent='Loading '+Math.round(f*100)+'%';
  await Promise.all(waits);if(!MODELS){b.textContent='Could not load. Refresh to retry';return}
  try{await Promise.race([Promise.all([document.fonts.load('700 40px "Baloo Chettan 2"','ഗa'),document.fonts.ready]),new Promise(r=>setTimeout(r,2500))])}catch{}
  lightFromSky(renderer);cast();addSigns();show('home');b.disabled=false;b.textContent='Start running';requestAnimationFrame(frame)}
boot();
self.RUN={get S(){return S},get mode(){return mode},act,step,place,zone,bestExit,active,play:n=>play(LM[n]),curE,info:()=>renderer.info,render:()=>{hud(1);renderer.render(scene,cam)},look:(x,y,z,a,b,c)=>{townAround(a,c,true);dome.position.set(x,-6,z);cam.position.set(x,y,z);cam.lookAt(a,b,c);renderer.render(scene,cam)}}; // for tests
}
