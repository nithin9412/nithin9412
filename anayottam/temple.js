// Guruvayur temple and the East Nada. Metres; x = east, z = south. Plan positions follow OpenStreetMap building outlines;
// forms, colours and proportions follow photographs of the temple (see README).
const C={roof:'#e07a48',roof2:'#b9532c',wood:'#6a2a18',wood2:'#96452a',board:'#94201f',white:'#fffaf0',orange:'#ea5630',orange2:'#c43e20',gold:'#ffc02e',brass:'#eaa52e',stone:'#a89c94',stone2:'#857a78',steel:'#5a93b4'};
const finialG=lathe([[0,0],[.34,0],[.36,.12],[.2,.2],[.34,.34],[.42,.56],[.34,.8],[.14,.92],[.3,1],[.3,1.06],[.12,1.12],[.24,1.24],[.28,1.4],[.2,1.56],[.09,1.64],[.2,1.7],[.2,1.75],[.08,1.8],[.15,1.92],[.15,2.02],[.05,2.14],[.02,2.6],[0,2.62]],16);
const pillarG=lathe([[.16,0],[.16,.1],[.09,.16],[.15,.3],[.09,.42],[.12,.5],[.12,.62],[.08,.68],[.14,.8],[.18,.9],[.18,1]],10);
const finial=(x,y,z,s=1)=>add(finialG,'gold',C.gold,[x,y,z],[0,0,0],s);
let BR=['#7a3820','#8f4a26']; // colours of the turned brackets under a gable
function gable(w,h,n=3){ // carved gable end in the xy plane facing +z: half-width w, height h, apex at origin
  face('paint','#2c0f0a',[-w*.92,-h,-.5],[w*.92,-h,-.5],[0,-.05,-.5]);
  const L=Math.hypot(w,h),a=Math.atan2(h,w);for(const s of[-1,1]){add(box(L+.3,.34,.12),'paint',C.board,[s*w/2,-h/2-.12,0],[0,0,-s*a]);add(box(L+.3,.07,.2),'paint','#9c342c',[s*w/2,-h/2+.05,.02],[0,0,-s*a]);
    const k=Math.max(3,Math.round(L/.42));for(let i=0;i<k;i++){const t=(i+.6)/k;add(sph(.13,8),'paint',C.board,[s*w*t,-h*t-.36,0],[0,0,0],[1,1,.4])}
    for(const t of[.22,.6,.93])add(sph(.13,10),'gold',C.gold,[s*w*t,-h*t-.1,.09],[0,0,0],[1,1,.5])}
  add(box(.09,.95,.09),'paint',C.board,[0,.45,0]);add(box(.34,.07,.07),'paint',C.board,[0,.62,0]);add(sph(.1,8),'paint',C.board,[0,.95,0]);
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w*1.0/n,q=(h-Math.abs(x)*h/w)*.62;add(pillarG,'wood',BR[i%2],[x,-h+.02,-.14],[0,0,0],[w*.55,q,w*.55])}
  add(box(w*1.7,.14,.6),'wood',C.wood,[0,-h,-.2])}
function hipGable(A,Z,y,H,o={}){ // Kerala roof: hipped below, carved gables above. Long side along x; A,Z = half sizes at the eaves
  const mt=o.mt||'roof',col=o.col||C.roof,f=o.f??.5,h1=H*f,z1=Z*(1-f),G=A-Z*f*(o.pitch||1),R=G+(o.over??.75),Y=y+h1,T0=y+H;
  for(const s of[1,-1])at(0,0,0,s>0?0:PI,()=>{face(mt,col,[-A,y,Z],[A,y,Z],[G,Y,z1],[-G,Y,z1]);face(mt,col,[-R,Y,z1],[R,Y,z1],[R,T0,0],[-R,T0,0]);
    face(mt,col,[A,y,Z],[A,y,-Z],[G,Y,-z1],[G,Y,z1]);at(R,T0,0,PI/2,()=>gable(z1,H-h1,o.n||3));
    add(box(A*2+.1,.2,.1),'paint',C.board,[0,y-.06,Z]);add(box(.1,.2,Z*2+.1),'paint',C.board,[A,y-.06,0]);face('wood','#3a160d',[-A,y-.05,Z],[-A+.9,y+.02,Z-.9],[A-.9,y+.02,Z-.9],[A,y-.05,Z])});
  add(cyl(.14,.14,R*2,8),mt==='roof'?'paint':mt,mt==='roof'?C.roof2:col,[0,T0+.02,0],[0,0,PI/2]);
  const k=o.fin??3;for(let i=0;i<k;i++)finial(k>1?(i/(k-1)-.5)*G*1.35:0,T0+.05,0,o.fs||.72)}
function dormer(Z,y,H,o={}){ // small gable breaking out of the front slope, facing +z
  const t=o.t||.8,yr=y+H*t,zf=Z*(1-t)+Z*(o.out||.52),w=o.w||1.7,h=o.h||1.5,zb=Z*(1-t)*.6;
  for(const s of[-1,1]){const a=[0,yr,zf],b=[s*w,yr-h,zf],c=[s*w,yr-h,zb-1],d=[0,yr,zb];s>0?face('roof',C.roof,a,b,c,d):face('roof',C.roof,b,a,d,c)}
  at(0,yr,zf,0,()=>gable(w,h,2))}
function porch(z0,y0,z1,y1,w=1.75,h=1.45){ // little gable with the Lord's picture, standing on the skirt roof above the entrance
  const yr=y1-.25,zf=z0+(z1-z0)*.2,zb=z1;for(const s of[-1,1]){const a=[0,yr,zf],b=[s*w,yr-h,zf],c=[s*w,yr-h,zb],d=[0,yr,zb];s>0?face('roof',C.roof,a,b,c,d):face('roof',C.roof,b,a,d,c)}at(0,yr,zf,0,()=>gable(w,h,4));add(box(.8,.85,.08),'paint','#3f86c8',[0,yr-h+.42,zf+.02]);add(sph(.17,8),'gold',C.gold,[0,yr-h+.5,zf+.06],[0,0,0],[1,1.4,.4]);add(box(.95,1,.05),'gold',C.gold,[0,yr-h+.42,zf-.01])}
function screen(a,b,y0,c,d,y1){ // slatted wooden gallery leaning outwards under the eaves
  frustum('slat',C.wood2,a,b,y0,c,d,y1);const dy=y1-y0;
  for(let q=0;q<2;q++)for(const s of[1,-1])at(0,0,0,(q?PI/2:0)+(s>0?0:PI),()=>{const A=q?b:a,Bz=q?a:b,Dz=q?c:d,W=q?d:c,n=Math.round(A*2/.75),o=Dz-Bz,L=Math.hypot(dy,o);for(let i=0;i<=n;i++){const u=i/n*2-1;add(box(.12,L,.16),'wood',C.wood,[u*(A+W)/2,(y0+y1)/2,(Bz+Dz)/2+.05],[Math.atan2(o,dy),0,-Math.atan2(u*(W-A),dy)])}
    add(box(W*2+.2,.16,.2),'wood',C.wood,[0,y1,Dz+.03]);add(box(A*2+.1,.14,.14),'wood',C.wood,[0,y0+.05,Bz+.04])})}
function skirt(a,b,y0,c,d,y1){frustum('roof',C.roof,c,d,y1,a,b,y0);for(const s of[-1,1]){add(box(c*2+.1,.18,.1),'paint',C.board,[0,y1-.05,s*d]);add(box(.1,.18,d*2+.1),'paint',C.board,[s*c,y1-.05,0])}
  frustum('wood','#3a160d',a,b,y1+.15,c,d,y1-.02);const n=Math.round(c*2/.8);for(const s of[-1,1]){for(let i=0;i<=n;i++)add(box(.09,.12,.5),'wood',C.wood2,[(i/n*2-1)*c*.98,y1-.12,s*(d-.2)]);const k=Math.round(d*2/.8);for(let i=0;i<=k;i++)add(box(.5,.12,.09),'wood',C.wood2,[s*(c-.2),y1-.12,(i/k*2-1)*d*.98])}}
function gopuram(o){ // long side along local x, street face +z
  const{A,Z}=o,U=o.U||A-1.75,y=o.y||[4,5.8,6.5,8,7.75,11.2],e=o.sk||1.9;
  if(o.gate){const g=o.gate,s=(A-g)/2;for(const q of[-1,1]){add(box(A-g,y[0]+.8,Z*2),'paint',C.white,[q*(g+s),(y[0]+.8)/2,0]);add(box(A-g+.2,.5,Z*2+.3),'slab',C.stone,[q*(g+s),.25,0]);
      for(const f of[-1,1]){add(box((A-g)*.86,2.5,.1),'gold','#c98f2a',[q*(g+s),2.05,f*(Z+.05)]);add(box((A-g)*.6,2,.14),'mural','#fff',[q*(g+s),2.05,f*(Z+.06)])}add(box(.18,4.1,Z*1.1),'wood',C.wood,[q*(g-.1),2.05,0]);for(let k=0;k<4;k++)for(let j=-3;j<4;j++)add(sph(.09,8),'gold',C.brass,[q*(g-.2),.7+k*.95,j*Z*.15]);
      for(const f of[-1,1]){add(lathe([[.42,0],[.42,.5],[.3,.6],[.3,2.6],[.4,2.75],[.34,2.95],[.5,3.25],[.5,3.5]],12),'slab',C.stone,[q*(g+.35),0,f*(Z+.75)]);add(lathe([[.42,0],[.42,.5],[.3,.6],[.3,2.6],[.4,2.75],[.34,2.95],[.5,3.25],[.5,3.5]],12),'slab',C.stone,[q*(A+.6),0,f*(Z+.75)])}}
    add(box(g*2,.25,Z*2),'wood',C.wood,[0,y[0]+.72,0]);for(const f of[-1,1]){add(box(A*2+1.9,.45,.6),'wood',C.wood,[0,y[0]-.25+.0,f*(Z+.75)]);add(box(g*2,.8,.2),'wood',C.wood2,[0,y[0]+.25,f*Z])}}
  else{add(box(A*2,y[0]+.8,Z*2),'paint',C.white,[0,(y[0]+.8)/2,0]);add(box(A*2+.2,1,Z*2+.2),'slab',C.stone,[0,.5,0]);const n=Math.round(A*2/2.2);for(const f of[-1,1])for(let i=0;i<n;i++){const x=(i+.5)/n*2*A-A;add(box(1.05,1.5,.1),'wood',C.wood,[x,2.3,f*(Z+.03)]);for(let k=-2;k<3;k++)add(box(.07,1.4,.12),'wood','#a3632f',[x+k*.19,2.3,f*(Z+.06)])}}
  skirt(U+.1,Z-.6,y[1],A+e,Z+e,y[0]);add(box(U*2,y[2]-y[1]+.5,(Z-.7)*2),'paint',C.white,[0,(y[1]+y[2])/2-.2,0]);add(box((U+.1)*2,.12,(Z-.6)*2),'paint','#e9dfc8',[0,y[2]-.06,0]);
  const f=(y[3]-y[2])*.72;screen(U,Z-.7,y[2],U+f*.8,Z-.7+f,y[3]);const a=U+f*.8+.75,z=Z+f+.25;hipGable(a,z,y[4],y[5]-y[4],{f:.45,n:3,fin:o.fin,pitch:.55});
  if(o.porch){porch(Z+e,y[0],Z-.6,y[1])}if(o.dormer!==0){dormer(z,y[4],y[5]-y[4],{});if(o.back)at(0,0,0,PI,()=>dormer(z,y[4],y[5]-y[4],{}))}}
/* ---- brass and gold ---- */
function lampTower(x,z,h,n){at(x,0,z,0,()=>{add(cyl(1.5,1.7,.45,8),'slab',C.stone,[0,.22,0]);add(cyl(1.15,1.3,.4,8),'slab',C.stone,[0,.62,0]);add(lathe([[.85,.8],[.9,1],[.5,1.15],[.3,1.3],[.2,1.45]],18),'gold','#8f6226');add(cyl(.11,.17,h-1,10),'gold','#8f6226',[0,h/2+.6,0]);
  for(let i=0;i<n;i++){const t=i/(n-1),y=1.75+(h-2.3)*t,r=1.02-.5*t;add(lathe([[.1,-.12],[r*.7,-.07],[r,.03],[r+.05,.1],[r*.9,.08],[.12,.05]],20),'gold',i%2?'#a8752c':'#8f6226',[0,y,0]);const k=Math.round(r*11);for(let j=0;j<k;j++){const a=j/k*2*PI;FL.push([x+Math.cos(a)*r,y+.17,z+Math.sin(a)*r])}}add(sph(.2,10),'gold','#a8752c',[0,h+.15,0],[0,0,0],[1,1.5,1]);add(sph(.12,8),'gold','#a8752c',[0,h+.52,0]);for(const s of[-1,1])add(box(.5,.3,.05),'gold','#a8752c',[s*.32,h+.25,0],[0,0,s*.45])})}
const FL=[]; // lamp flames
function flagstaff(x,z,h){at(x,0,z,0,()=>{add(box(3,.5,3),'slab',C.stone,[0,.25,0]);add(box(2.3,.5,2.3),'slab',C.stone2,[0,.75,0]);add(lathe([[1,1],[1,1.2],[.7,1.35],[.85,1.7],[.6,2],[.42,2.1]],20),'gold',C.gold);const p=[];for(let y=2.1;y<h-2.3;y+=.62){const r=.36-.13*(y/h);p.push([r,y],[r,y+.48],[r+.07,y+.5],[r+.07,y+.59],[r,y+.61])}add(lathe(p,16),'gold',C.gold);
  add(lathe([[.23,h-2.3],[.3,h-2],[.24,h-1.8],[.36,h-1.6],[.25,h-1.4],[.4,h-1.25],[.45,h-1.1]],14),'gold',C.gold);add(box(1.5,.16,1.5),'gold',C.brass,[0,h-1,0]);add(box(1.15,.14,1.15),'gold',C.gold,[0,h-.86,0]);for(const a of[-1,1])for(const b of[-1,1])add(cyl(.05,.11,.2,8),'gold',C.gold,[a*.68,h-1.2,b*.68]);
  add(box(.5,.34,.5),'gold',C.gold,[0,h-.62,0]);add(cyl(.13,.17,.36,10),'gold',C.gold,[0,h-.28,0]);add(sph(.13,10),'gold',C.gold,[0,h,0]);for(const s of[-1,1])add(box(.34,.26,.05),'gold',C.gold,[s*.22,h-.22,-.04],[0,0,s*.5]);add(new T.ConeGeometry(.08,.22,8),'gold',C.gold,[0,h+.18,0]);add(cyl(.04,.04,2.2,6),'gold',C.brass,[0,h-3.4,.8],[.95,0,0])})}
const banner=(()=>{const n=26,P=[],K=[],I=[],Q=['#1f7a4a','#2f47b0','#b56ad0','#e85a2a','#f2b632','#d8d0d8','#a3202a'];for(let i=0;i<n;i++)for(const s of[-1,1]){P.push(i*.28,0,s*(i>n-4?.12:.42));const c=lin(Q[(i>>1)%7]);K.push(c.r,c.g,c.b)}for(let i=0;i<n-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.castShadow=true;scene.add(m);m.wave=t=>{const p=g.attributes.position;for(let i=0;i<n;i++)for(let k=0;k<2;k++){const q=i/n;p.setXYZ(i*2+k,i*.24+Math.sin(t*2-i*.4)*.05,-i*.17+Math.sin(t*2.4-i*.5)*.28*q,(k?1:-1)*(i>n-4?.14:.42)+Math.sin(t*1.7-i*.35)*.5*q)}p.needsUpdate=true};return m})();

/* ================= plan ================= */
const NL={x0:-27.3,x1:9.3,z0:-10,z1:26},CZ=7.5; // inner block; CZ = the temple's east-west axis
const FLAG=[14.2,CZ],LAMP=[51,CZ];
function buildTemple(){
  // east gopuram and its two neighbours, plus the north-east block
  at(33,0,CZ,PI/2,()=>{BR=['#d2a860','#b98a48'];gopuram({A:6.5,Z:4.3,gate:4,back:1,porch:1,y:[3.7,6.5,7.15,8.75,8.45,12.1],sk:2});BR=['#7a3820','#8f4a26']});
  at(32,0,-7.6,PI/2,()=>gopuram({A:5.7,Z:4.3,y:[3.5,4.7,5.6,7.4,7.1,10.7],sk:1.1,back:1}));
  at(31.5,0,22.6,PI/2,()=>gopuram({A:5.7,Z:4.4,y:[3.5,4.7,5.6,7.4,7.1,10.7],sk:1.1,back:1}));
  // Koothambalam, the temple theatre: one huge steep roof with low eaves behind the south wall
  at(11,0,53,0,()=>{const A=10,Z=7;add(box(A*2-3,1.1,Z*2-3),'slab',C.stone,[0,.55,0]);add(box(A*2-4.4,2.9,Z*2-4.4),'lattice','#ffffff',[0,2.5,0]);for(let i=0;i<9;i++)for(const s of[-1,1])add(cyl(.16,.2,2.6,10),'slab',C.stone,[(i/4-1)*(A-1.8),2.3,s*(Z-1.8)]);frustum('wood','#3a160d',A-2.2,Z-2.2,4,A,Z,3.4);BR=['#e0bd74','#c99c54'];hipGable(A,Z,3.45,8.6,{f:.7,pitch:.95,n:4,fin:3,over:.9});BR=['#7a3820','#8f4a26']});
  at(30,0,-26.2,0,()=>gopuram({A:7.2,Z:3.4,y:[3.4,4.6,5.4,7,6.7,10.4],sk:1,fin:2}));
  // west gopuram
  at(-54,0,CZ+1,-PI/2,()=>gopuram({A:5.2,Z:3.4,gate:2.4,y:[3.6,5.1,5.7,7,6.8,9.8],sk:1.5,fin:3,back:1}));
  // bell tower between the north blocks
  at(35.4,0,-17.4,0,()=>{for(const a of[-1,1])for(const b of[-1,1])add(box(.42,8,.42),'paint',C.white,[a*.95,4,b*.95]);for(const y of[7.9]){for(const s of[-1,1]){add(box(2.3,.45,.42),'paint',C.white,[0,y,s*.95]);add(box(.42,.45,2.3),'paint',C.white,[s*.95,y,0])}}for(const a of[-1,1])add(box(.14,1.5,.14),'paint',C.white,[a*.6,7.3,.95],[0,0,-a*.7]);
    frustum('roof',C.roof,1.9,1.9,8.05,.06,.06,9.9);frustum('wood',C.wood,1.3,1.3,8.1,1.9,1.9,8);finial(0,9.8,0,.6);add(lathe([[0,.62],[.16,.6],[.26,.4],[.3,.1],[.44,-.12],[.46,-.2]],16),'gold','#8a6a3a',[0,6.6,0],[0,0,0],1.15);add(cyl(.04,.04,.7,6),'wood',C.wood,[0,7.5,0])});
  // orange boundary wall with white sloping coping
  const W=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0);at((x0+x1)/2,0,(z0+z1)/2,a,()=>{add(box(L,2.35,.7),'paint',C.orange,[0,1.17,0]);add(box(L,.5,.8),'paint','#8f2f1a',[0,.25,0]);for(const y of[2.25,2.5])add(box(L,.13,.95),'paint',C.orange2,[0,y,0]);for(const s of[1,-1])at(0,0,0,s>0?0:PI,()=>face('paint',C.white,[-L/2,2.56,.62],[L/2,2.56,.62],[L/2,3.45,.08],[-L/2,3.45,.08]));add(box(L,.1,.26),'paint','#d9d2c2',[0,3.45,0])})};
  W(36.8,-34,36.8,1.2);W(36.8,13.8,36.8,62);W(36.8,62,-54,62);W(-54,62,-54,13.8);W(-54,3.2,-54,-34);W(-54,-34,36.8,-34);ao(-53.6,-33.6,36.4,61.6,2.2,1);ao(-54.4,-34.4,37.2,62.4,2);ao(28.7,-13.4,36.4,-1.8);ao(28.2,16.8,36.4,28.4);ao(22.8,-29.6,36.4,-22.8);
  // nalambalam with the vilakkumadam lamp walls
  const{x0,x1,z0,z1}=NL,cx=(x0+x1)/2,cz=(z0+z1)/2,hx=15.25,hz=15;ao(x0-.6,z0-.6,x1+.6,z1+.6,2.4);
  at(cx,0,cz,0,()=>{add(box(hx*2+1,.5,hz*2+1),'slab',C.stone2,[0,.25,0]);frustum('slab',C.stone,hx+.25,hz+.25,.5,hx+.1,hz+.1,1.05);frustum('lattice','#ffffff',hx,hz,1.05,hx,hz,4.5);
    for(let q=0;q<4;q++)at(0,0,0,q*PI/2,()=>{const A=q%2?hz:hx,D=q%2?hx:hz,n=Math.round(A*2/2.5);for(let i=0;i<=n;i++)add(box(.2,3.6,.22),'wood',C.wood,[(i/n*2-1)*A,2.8,D+.05]);
      const door=q===1?0:q===3?0:null;for(let r=0;r<7;r++){add(box(A*2,.05,.2),'gold',C.brass,[0,1.32+r*.45,D+.1]);const k=Math.round(A*2/.55);for(let i=0;i<k;i++){const x=((i+.5)/k*2-1)*A;if(door!==null&&Math.abs(x-door)<1.9)continue;LP.push(wp(x,1.4+r*.45,D+.24))}}
      if(door!==null){add(box(3.6,3.7,.5),'paint',C.white,[door,2.35,D]);add(box(2.4,3.1,.62),'gold',C.gold,[door,2.1,D]);add(box(.08,3,.7),'gold','#a8741e',[door,2.1,D]);for(let a=0;a<4;a++)for(let b=0;b<2;b++)add(sph(.12,8),'gold',C.gold,[door+(b?.6:-.6),.95+a*.72,D+.33]);for(const s of[-1,1])add(cyl(.2,.24,3.4,10),'gold',C.brass,[door+s*1.9,2,D+1.5]);add(box(5,.5,2.6),'slab',C.stone,[door,.25,D+1]);
        for(const s of[-1,1]){const a=[door,6.2,D+2.3],b=[door+s*2.8,3.75,D+2.3],c2=[door+s*2.8,3.75,D-1],d=[door,6.2,D-1];s>0?face('roof',C.roof,a,b,c2,d):face('roof',C.roof,b,a,d,c2)}at(door,6.2,D+2.3,0,()=>gable(2.8,2.45,3));finial(door,6.15,D+1,.6)}});
    // ring roof
    const o=1.3,w=5.2,yE=4.35,yR=7.1,R=(a,b,y)=>[[-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b]],E=R(hx+o,hz+o,yE),K=R(hx-w/2,hz-w/2,yR),I=R(hx-w,hz-w,yE+.4);for(let i=0;i<4;i++){const j=(i+1)%4;face('roof',C.roof,E[i],E[j],K[j],K[i]);face('roof',C.roof,K[i],K[j],I[j],I[i])}
    for(const s of[-1,1]){add(box((hx+o)*2,.2,.12),'paint',C.board,[0,yE-.05,s*(hz+o)]);add(box(.12,.2,(hz+o)*2),'paint',C.board,[s*(hx+o),yE-.05,0]);add(cyl(.13,.13,(hx-w/2)*2,8),'paint',C.roof2,[0,yR,s*(hz-w/2)],[0,0,PI/2]);add(cyl(.13,.13,(hz-w/2)*2,8),'paint',C.roof2,[s*(hx-w/2),yR,0],[PI/2,0,0])}
    frustum('wood','#3a160d',hx,hz,yE+.25,hx+o,hz+o,yE-.04);for(const s of[-1,1])for(const t of[-1,1])finial(s*(hx-w/2),yR,t*(hz-w/2),.55);add(box((hx-w)*2,.1,(hz-w)*2),'slab','#cfc8ba',[0,.55,0])},1.2);
  // sreekovil: two storeys, gold-plated roofs
  at(-13.5,0,7.4,0,()=>{add(box(10,1.3,10),'slab',C.stone,[0,.65,0]);add(box(8.4,3.4,8.4),'mural','#ffffff',[0,3,0]);frustum('goldroof','#f4bd3c',5.9,5.9,4.5,3.5,3.5,6.9);frustum('wood',C.wood,4.2,4.2,4.8,5.9,5.9,4.45);
    add(box(6.6,1.2,6.6),'mural','#ffffff',[0,7.3,0]);screen(3.3,3.3,7.7,3.9,3.9,8.6);frustum('goldroof','#f9c645',4.7,4.7,8.4,.1,.1,13);for(const s of[-1,1]){add(box(9.5,.18,.12),'gold',C.gold,[0,8.36,s*4.7]);add(box(.12,.18,9.5),'gold',C.gold,[s*4.7,8.36,0]);add(box(11.9,.18,.12),'gold',C.gold,[0,4.45,s*5.9]);add(box(.12,.18,11.9),'gold',C.gold,[s*5.9,4.45,0])}
    for(let q=0;q<4;q++)at(0,0,0,q*PI/2,()=>{for(const s of[-1,1]){const a=[0,11.1,3.6],b=[s*1.2,9.9,3.6],c=[s*1.2,9.9,1.5],d=[0,11.1,1.5];s>0?face('goldroof','#f9c645',a,b,c,d):face('goldroof','#f9c645',b,a,d,c)}face('gold','#a8741e',[-1.1,9.9,3.4],[1.1,9.9,3.4],[0,11,3.4])});finial(0,12.8,0,1.15)},1.2);
  // Ganapathi shrine (south-west, inside) and Ayyappa shrine (south-east, outer court)
  const shrine=(x,z,r,h,ry,mt='roof')=>at(x,0,z,ry,()=>{add(box(r*2+.9,.9,r*2+.9),'slab',C.stone,[0,.45,0]);add(box(r*2,2.6,r*2),'paint',C.white,[0,2.1,0]);add(box(1.2,2,.1),'gold',C.brass,[0,1.9,r+.03]);frustum(mt,mt==='roof'?C.roof:'#f4bd3c',r+1.2,r+1.2,3.3,.06,.06,h);frustum('wood',C.wood,r,r,3.5,r+1.2,r+1.2,3.25);for(const s of[-1,1]){add(box(r*2+2.4,.16,.1),'paint',C.board,[0,3.25,s*(r+1.2)]);add(box(.1,.16,r*2+2.4),'paint',C.board,[s*(r+1.2),3.25,0])}finial(0,h-.1,0,.6);for(const s of[-1,1])FL.push([x+s*(r+.6)*Math.cos(ry),1.2,z-s*(r+.6)*Math.sin(ry)])});
  shrine(-21.3,20,1.5,7.2,0);shrine(31.8,34.6,1.9,7,-PI/2);
  // Edathedathu Kavu: the open, roofless Bhagavathi shrine on the north side
  at(-9,0,-30,0,()=>{add(box(7,.7,3.6),'slab',C.stone,[0,.35,0]);for(const s of[-1,1]){add(box(.3,1.8,3.4),'lattice','#fff',[s*3.3,1.6,0]);for(let i=0;i<5;i++)for(let r=0;r<3;r++)FL.push(wp(s*3.1,1.1+r*.5,-1.3+i*.65))}add(box(6.8,1.8,.3),'lattice','#fff',[0,1.6,-1.6]);add(box(1.4,1.2,1),'slab',C.stone2,[0,1.3,-.8]);add(sph(.4,12),'gold',C.gold,[0,2.1,-.7],[0,0,0],[1,1.2,.6])});
  // balikkal stones around the inner temple, and the great balikkal on the axis
  for(let i=0;i<7;i++){const t=i/6;for(const z of[z0-1.7,z1+1.7])add(lathe([[.32,0],[.32,.15],[.2,.25],[.26,.45],[.1,.55],[0,.56]],8),'slab',C.stone2,[x0+(x1-x0)*t,0,z]);add(lathe([[.32,0],[.32,.15],[.2,.25],[.26,.45],[.1,.55],[0,.56]],8),'slab',C.stone2,[x0-1.7,0,z0+(z1-z0)*t])}
  flagstaff(...FLAG,22);lampTower(...LAMP,8,11);for(const s of[-1,1])at(LAMP[0],0,CZ+s*2.2,0,()=>{add(box(.2,7.4,.24),'wood','#5a3a22',[0,3.7,0],[s*.03,0,0])});
  flush();
  // sheet-tiled roofs over the walking path. They fill the gaps between the towers from outside, and lift away once you are inside
  for(const[x,z,A]of[[21.4,7.5,16.5]])at(x,0,z,PI/2,()=>{for(const s of[-1,1])at(0,0,0,s>0?0:PI,()=>{face('roof','#d9875a',[-A,5,6],[A,5,6],[A-2,9.3,0],[-A+2,9.3,0]);face('roof','#d9875a',[A,5,6],[A,5,-6],[A-2,9.3,0])});add(cyl(.13,.13,A*2-4,8),'paint',C.roof2,[0,9.32,0],[0,0,PI/2])});cover=flush({cast:false});
  banner.position.set(FLAG[0],17,FLAG[1]+1.6);
  const s=sign('ഓം നമോ നാരായണായ',4.4,.72,'#d9d3c4','#8f1414');s.position.set(40.35,8.0,CZ);s.rotation.y=PI/2;scene.add(s);
  // brass lamps on the vilakkumadam, all lit
  const inst=(g,m,A,s)=>{const k=new T.InstancedMesh(g,m,A.length);A.forEach((p,i)=>{_m.makeScale(s,s,s);_m.setPosition(...p);k.setMatrixAt(i,_m)});k.frustumCulled=false;scene.add(k);return k};
  inst(lathe([[0,-.06],[.13,.03],[.04,.02]],6),new T.MeshStandardMaterial({color:lin(C.gold),emissive:lin('#4a2600'),metalness:.5,roughness:.3}),LP,1);const fg=new T.OctahedronGeometry(.066,0);fg.scale(1,1.9,1);inst(fg,new T.MeshBasicMaterial({color:'#ffd75e'}),[...LP.map(p=>[p[0],p[1]+.1,p[2]]),...FL],1);
}
const LP=[];let cover;
