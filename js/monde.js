// La ville : terrain, rues, maisons, quais, fort, végétation, navires, collisions.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const QUAI=1.6;
export function alea(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=alea(1668),entre=(a,b)=>a+(b-a)*R(),choix=a=>a[Math.floor(R()*a.length)];
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const h2=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
export function bruit(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v}

// ---------- relief ----------
const FORT={x:108,z:-14,h:10};
function rampe(z){ // profil nord-sud de la ville
  const p=[[0,QUAI],[-17,QUAI],[-44,4.4],[-66,4.4],[-82,6.8],[-90,7.2],[-104,9]];
  if(z>=0)return QUAI;
  for(let i=1;i<p.length;i++)if(z>=p[i][0]){const a=p[i-1],b=p[i];return a[1]+(b[1]-a[1])*(a[0]-z)/(a[0]-b[0])}
  const d=-104-z;return 9+d*.28+ss(0,120,d)*38+bruit(z*.02+7,3)*10*ss(0,60,d);
}
export function relief(x,z){
  let h=rampe(z);
  const n=(bruit(x*.035+9,z*.035)-.5)*10*ss(-100,-150,z)+(bruit(x*.012,z*.012+4)-.5)*50*ss(-120,-260,z);
  h+=n;
  // plage à l'ouest
  const w=ss(-74,-96,x);if(w>0){const p=-3.2*ss(-6,34,z)+ss(4,-40,z)*3.4-.1+1.0*ss(10,-30,z)+(bruit(x*.09,z*.09)-.5)*.5;h=h*(1-w)+Math.max(p,z<-60?h*.8:-9)*w}
  // promontoire du fort à l'est
  const d=Math.hypot((x-FORT.x)*.92,z-FORT.z);const f=ss(52,24,d);
  const e=ss(74,86,x);if(e>0){const sea=z>4?-3.5:h;h=h*(1-e)+(z>4?sea:h)*e}
  if(f>0)h=h*(1-f)+Math.max(h,FORT.h)*f+(f<.98?(bruit(x*.2,z*.2)-.5)*2.2*f*(1-f)*4:0);
  // mer
  if(z>0&&x>-74&&x<86&&f<=0)h=-4;
  if(z>0&&x>=86&&f<.02)h=Math.min(h,-3);
  if(z>40)h=Math.min(h,-4);
  if(x>150)h=Math.min(h,h*(1-ss(150,175,x))-5*ss(150,175,x));
  if(x<-150)h=h*(1-ss(-150,-190,x))-5*ss(-150,-190,x);
  return h;
}

// ---------- rues ----------
export const RUES=[[-74,76,-16.5,0],[-4.2,4.2,-45,-16],[-17,17,-66,-44],[3,10.4,-103,-66],[-74,-17,-56.4,-50],[17,74,-56.4,-50],[-62,62,-88.4,-82],[-42.2,-38,-50,-16],[38,42.2,-50,-16],[-34.4,-31,-82,-56],[35.8,39.2,-82,-56],[72,92,-15,-9]];
const TAV={x:-24.3,z:-61.3,w:9.6,d:13.2}; // taverne : front tourné vers la place (+x)

// ---------- collisions ----------
export const murs=[];const grille=new Map();
export const plateformes=[];
export function mur(cx,cz,hw,hd,yaw=0,y0=-99,y1=99){const o={cx,cz,hw,hd,c:Math.cos(yaw),s:Math.sin(yaw),y0,y1};murs.push(o);const r=Math.hypot(hw,hd)+.6;for(let i=Math.floor((cx-r)/8);i<=Math.floor((cx+r)/8);i++)for(let j=Math.floor((cz-r)/8);j<=Math.floor((cz+r)/8);j++){const k=i+','+j;grille.has(k)||grille.set(k,[]);grille.get(k).push(o)}return o}
export function plateforme(cx,cz,hw,hd,ya,yb=ya,yaw=0){plateformes.push({cx,cz,hw,hd,ya,yb,c:Math.cos(yaw),s:Math.sin(yaw),r:Math.hypot(hw,hd)})}
export const pont={x:11.2,z:25,g:null};
export function pontH(x,z){const g=pont.g;if(!g)return-9;const i=Math.floor((x-pont.x-g.x0)/g.c),j=Math.floor((z-pont.z-g.z0)/g.c);if(i<0||j<0||i>=g.w||j>=g.h)return-9;return g.d[j*g.w+i]/20}
export function sol(x,z,y,pas=.62){
  let h=relief(x,z),b=h<=y+pas?h:-99;
  for(const p of plateformes){const dx=x-p.cx,dz=z-p.cz;if(dx*dx+dz*dz>p.r*p.r)continue;const u=dx*p.c-dz*p.s,v=dx*p.s+dz*p.c;if(Math.abs(u)>p.hw||Math.abs(v)>p.hd)continue;const q=p.ya+(p.yb-p.ya)*(v+p.hd)/(2*p.hd);if(q<=y+pas&&q>b){b=q}}
  const d=pontH(x,z);if(d>0&&d<=y+pas&&d>b)b=d;
  return b<-50?h:b;
}
export function pousse(p,r,y){ // éloigne un disque des murs
  for(let k=0;k<3;k++){const l=grille.get(Math.floor(p.x/8)+','+Math.floor(p.z/8));if(!l)return;let t=false;
    for(const o of l){if(y+1.6<o.y0||y+.45>o.y1)continue;const dx=p.x-o.cx,dz=p.z-o.cz,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c;const qx=Math.max(-o.hw,Math.min(o.hw,u)),qz=Math.max(-o.hd,Math.min(o.hd,v));let ex=u-qx,ez=v-qz;const d=ex*ex+ez*ez;if(d>=r*r)continue;let nu,nv;
      if(d>1e-8){const m=Math.sqrt(d);nu=qx+ex/m*r;nv=qz+ez/m*r}else{const a=o.hw-Math.abs(u),b=o.hd-Math.abs(v);if(a<b){nu=Math.sign(u||1)*(o.hw+r);nv=v}else{nu=u;nv=Math.sign(v||1)*(o.hd+r)}}
      p.x=o.cx+nu*o.c+nv*o.s;p.z=o.cz-nu*o.s+nv*o.c;t=true}
    if(!t)return}
}

// ---------- matières ----------
export const M={};export const U={nuit:{value:0},t:{value:0},vent:{value:1}};
const ECH={platre:['damaged_plaster',3],enduit:['painted_plaster_wall',2.6],pierre:['medieval_blocks_05',2.4],corail:['coral_stone_wall',2.2],planche:['brown_planks_05',2.2],vieux:['old_planks_02',1.9],poutre:['dark_wooden_planks',1.7],tuile:['clay_roof_tiles_02',1.8],ardoise:['roof_07',2.3],chaume:['reed_roof_03',2.6],tablier:['brown_planks_03',2.2],ecorce:['palm_bark',1]};
const BR=`float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`;
export function patine(m,plus){m.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvMo=(modelMatrix*q).xyz;}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;\n'+BR).replace('#include <map_fragment>',`#include <map_fragment>
  {float a=nn(vMo.xz*.55+vMo.y*.7),b=nn(vec2(vMo.x+vMo.z,vMo.y*.35)*1.7+4.);diffuseColor.rgb*=mix(.74,1.16,a*.6+b*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.93,.8),smoothstep(.62,.9,nn(vMo.xz*.21+9.)));}`);plus&&plus(s)};return m}
export function matieres(tex){
  for(const k in ECH){const n=ECH[k][0];M[k]=patine(new T.MeshStandardMaterial({map:tex(n+'_d',1),normalMap:tex(n+'_n'),roughnessMap:tex(n+'_r'),aoMap:null,vertexColors:true,roughness:1,metalness:0,envMapIntensity:.75}));M[k].name=k}
  M.fer=new T.MeshStandardMaterial({color:0x26221e,roughness:.55,metalness:.7,vertexColors:true});
  M.laiton=new T.MeshStandardMaterial({color:0xc58f3a,roughness:.3,metalness:.95,vertexColors:true});
  M.toile=patine(new T.MeshStandardMaterial({color:0xffffff,roughness:.95,vertexColors:true,side:T.DoubleSide}));
  M.verre=new T.MeshStandardMaterial({color:0x141a1c,roughness:.12,metalness:.1,vertexColors:true,emissive:0xffa858,emissiveIntensity:0});
  M.verre.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','').replace('#include <emissivemap_fragment>','{float a=nn2(vMo2*3.);totalEmissiveRadiance*=vColor.rgb*vColor.rgb*(.35+.9*a);}').replace('#include <common>','#include <common>\nvarying vec3 vMo2;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float nn2(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}');s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMo2;').replace('#include <project_vertex>','#include <project_vertex>\nvMo2=(modelMatrix*vec4(transformed,1.)).xyz;')};
  M.flamme=new T.MeshBasicMaterial({color:0xffc070,vertexColors:true});M.flamme.toneMapped=false;
}

// ---------- constructeur de géométrie, fusionnée par matière et par secteur ----------
const lots=new Map();const V=(x,y,z)=>new T.Vector3(x,y,z);
let secteur='';
function lot(m){const k=m+'|'+secteur;let l=lots.get(k);if(!l)lots.set(k,l={m,p:[],n:[],u:[],c:[],i:[]});return l}
const C=c=>new T.Color(c);const BL=C('#ffffff');
const e1=V(),e2=V(),nm=V();
// quadrilatère a,b,c,d (sens direct) avec UV en mètres
function quad(m,a,b,c,d,col=BL,o={}){const l=lot(m),s=ECH[m]?ECH[m][1]:1,k=l.p.length/3;e1.subVectors(b,a);e2.subVectors(d,a);nm.crossVectors(e1,e2).normalize();
  const cs=o.cols||[col,col,col,col];const ux=e1.clone().normalize(),vy=V().crossVectors(nm,ux);const du=o.du||0,dv=o.dv||0;
  [a,b,c,d].forEach((q,j)=>{l.p.push(q.x,q.y,q.z);l.n.push(nm.x,nm.y,nm.z);e2.subVectors(q,a);let u=e2.dot(ux)+du,v=e2.dot(vy)+dv;if(o.rot)[u,v]=[v,-u];l.u.push(u/s,v/s);const g=cs[j];l.c.push(g.r,g.g,g.b)});l.i.push(k,k+1,k+2,k,k+2,k+3)}
const X=new T.Matrix4();
function boite(m,x,y,z,w,h,d,mat,col=BL,o={}){ // centre bas
  const P=[[-1,0,1],[1,0,1],[1,1,1],[-1,1,1],[-1,0,-1],[1,0,-1],[1,1,-1],[-1,1,-1]].map(q=>{const v=V(x+q[0]*w/2,y+q[1]*h,z+q[2]*d/2);if(o.rz||o.rx||o.ry){v.sub(V(x,y,z));o.rz&&v.applyAxisAngle(V(0,0,1),o.rz);o.rx&&v.applyAxisAngle(V(1,0,0),o.rx);o.ry&&v.applyAxisAngle(V(0,1,0),o.ry);v.add(V(x,y,z))}return mat?v.applyMatrix4(mat):v});
  const b=o.bas?col.clone().multiplyScalar(o.bas):col,r=R()*3;const F=(i,j,k,l,rot,cs)=>quad(m,P[i],P[j],P[k],P[l],col,{rot,du:r,dv:r,cols:cs});
  const haut=h>=w&&h>=d; // bois dans le sens de la longueur
  const cs=[b,b,col,col];const rl=o.bois?haut:false;
  F(0,1,2,3,rl,cs);F(1,5,6,2,rl||(o.bois&&!haut&&w>d&&false),cs);F(5,4,7,6,rl,cs);F(4,0,3,7,rl,cs);F(3,2,6,7,o.bois&&d>w);F(4,5,1,0,o.bois&&d>w)}
function cyl(m,x,y,z,r0,r1,h,n,mat,col=BL,o={}){const l=lot(m),s=ECH[m]?ECH[m][1]:1;const k=l.p.length/3;const q=V(),e=V();const nmat=mat?new T.Matrix3().getNormalMatrix(mat):null;const st=o.st||1;
  for(let j=0;j<=st;j++)for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,f=j/st,r=r0+(r1-r0)*f;q.set(x+Math.cos(a)*r,y+h*f,z+Math.sin(a)*r);e.set(Math.cos(a),(r0-r1)/h,Math.sin(a)).normalize();if(mat){q.applyMatrix4(mat);e.applyMatrix3(nmat).normalize()}l.p.push(q.x,q.y,q.z);l.n.push(e.x,e.y,e.z);l.u.push(i/n*Math.max(1,Math.round(6.28*r0/s)),h*f/s);const g=col;l.c.push(g.r,g.g,g.b);if(i<n&&j<st){const t=k+j*(n+1)+i;l.i.push(t,t+n+1,t+1,t+1,t+n+1,t+n+2)}}
  if(!o.creux){const c=l.p.length/3;q.set(x,y+h,z);e.set(0,1,0);if(mat){q.applyMatrix4(mat);e.applyMatrix3(nmat)}l.p.push(q.x,q.y,q.z);l.n.push(e.x,e.y,e.z);l.u.push(.5,.5);l.c.push(col.r,col.g,col.b);for(let i=0;i<=n;i++){const a=i/n*6.2832;q.set(x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1);if(mat)q.applyMatrix4(mat);l.p.push(q.x,q.y,q.z);l.n.push(e.x,e.y,e.z);l.u.push(.5+Math.cos(a)*r1/s,.5+Math.sin(a)*r1/s);l.c.push(col.r,col.g,col.b);if(i<n)l.i.push(c,c+i+2,c+i+1)}}}
function corde(a,b,r=.022,mou=.3,col=C('#6e5a3d'),n=9){for(let i=0;i<n;i++){const f=t=>V().lerpVectors(a,b,t).add(V(0,-mou*4*t*(1-t),0));const p=f(i/n),q=f((i+1)/n),d=q.clone().sub(p),L=d.length();const m=new T.Matrix4().compose(p,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1));cyl('toile',0,0,0,r,r,L,5,m,col,{creux:1})}}

// ---------- maisons ----------
const TEINTES=['#e8d9b4','#d9a95f','#cf8b63','#e7e0d0','#9fb8ae','#c7b08a','#d8b9a0','#a8bccb','#dbc67e','#c99b86'].map(C);
const VOLETS=['#2f5a57','#5b2f22','#33506b','#4d5a34','#6b4a2a','#7a2e24'].map(C);
const SOMBRE=C('#9c8670');
export const lanternes=[];export const maisons=[];export const fumees=[];
export const enseignes=['Le Kraken Ivre','Forge','Mama Loa','Au Sabre d’Or','Voilerie','Cartes & Compas','La Sirène Borgne','Barbier','Prêteur','Gréements','L’Ancre Rouillée','Poudre & Plomb'];
let nEns=0;export const plaques=[];
function lanterne(p,f=1){lanternes.push({p:p.clone(),f,s:R()*9})}
function mursPan(m,a,b,h,col,mat){ // pan de mur avec salissures en bas et ombre sous le toit
  const ys=[0,.7,Math.max(1,h-.55),h],k=[.52,.98,1,.66];for(let i=0;i<3;i++){const g=[k[i],k[i],k[i+1],k[i+1]].map(q=>col.clone().multiplyScalar(q));quad(m,V(a.x,a.y+ys[i],a.z).applyMatrix4(mat),V(b.x,b.y+ys[i],b.z).applyMatrix4(mat),V(b.x,b.y+ys[i+1],b.z).applyMatrix4(mat),V(a.x,a.y+ys[i+1],a.z).applyMatrix4(mat),col,{cols:g,dv:ys[i]})}}
function fenetre(mat,x,y,z,w,h,volet,allume,ang=0,barreaux=1){const L=new T.Matrix4().makeRotationY(ang).setPosition(x,y,z).premultiply(mat);const f=C('#6b4f36');
  quad('verre',V(-w/2,0,.015).applyMatrix4(L),V(w/2,0,.015).applyMatrix4(L),V(w/2,h,.015).applyMatrix4(L),V(-w/2,h,.015).applyMatrix4(L),allume?C(choix(['#ffffff','#fff0d8','#ffdcb0'])).multiplyScalar(entre(.5,1)):C('#050505'));
  boite('poutre',-w/2-.04,-.05,.05,.09,h+.1,.12,L,f,{bois:1});boite('poutre',w/2+.04,-.05,.05,.09,h+.1,.12,L,f,{bois:1});boite('poutre',0,h,.06,w+.3,.12,.16,L,f,{bois:1});boite('pierre',0,-.13,.09,w+.34,.1,.24,L);
  if(barreaux){boite('poutre',0,0,.03,.045,h,.05,L,f);boite('poutre',0,h*.5,.03,w,.045,.05,L,f)}
  if(volet)for(const s of[-1,1]){const o=entre(.05,.5);const S=new T.Matrix4().makeRotationY(-s*o).setPosition(s*(w/2+.07),0,.08).premultiply(L);boite('vieux',s*w*.25,-.02,.03,w*.5,h+.04,.045,S,volet,{bois:1});boite('poutre',s*w*.25,h*.2,.06,w*.46,.08,.03,S,volet);boite('poutre',s*w*.25,h*.74,.06,w*.46,.08,.03,S,volet)}}
function porte(mat,x,y,z,ang=0,col=C('#6d4527'),w=1.05,h=2.15){const L=new T.Matrix4().makeRotationY(ang).setPosition(x,y,z).premultiply(mat);boite('vieux',0,0,.02,w,h,.07,L,col,{bois:1});for(const q of[.3,1.05,1.8])boite('fer',0,q,.07,w*.86,.07,.02,L);boite('fer',w*.34,1.0,.09,.06,.14,.05,L);boite('poutre',-w/2-.09,0,.05,.16,h+.12,.18,L,SOMBRE,{bois:1});boite('poutre',w/2+.09,0,.05,.16,h+.12,.18,L,SOMBRE,{bois:1});boite('poutre',0,h+.02,.06,w+.5,.2,.22,L,SOMBRE,{bois:1});boite('pierre',0,-.32,.3,w+.6,.34,.7,L)}
function toit(mat,w,d,y,m,pente,axeX,col,mur_,murC,deb=.45){ // axeX : faîtage parallèle à la façade
  const L=axeX?mat:mat.clone().multiply(new T.Matrix4().makeRotationY(Math.PI/2));const a=axeX?w:d,b=axeX?d:w;const H=b/2*pente,A=a/2+deb*.7,B=b/2+deb,yb=y-deb*pente,e=.14;const c2=col.clone().multiplyScalar(.75);
  for(const s of[1,-1]){const p=[V(-A*s,yb,B*s),V(A*s,yb,B*s),V(A*s,y+H,0),V(-A*s,y+H,0)].map(q=>q.applyMatrix4(L)),h=V(0,e,0);
    quad(m,...p.map(q=>q.clone().add(h)),col,{cols:[c2,c2,col,col]});quad('vieux',p[1],p[0],p[3],p[2],C('#5c4a3a'));quad('poutre',p[0],p[1],p[1].clone().add(h),p[0].clone().add(h),SOMBRE);quad('poutre',p[1],p[2],p[2].clone().add(h),p[1].clone().add(h),SOMBRE);quad('poutre',p[3],p[0],p[0].clone().add(h),p[3].clone().add(h),SOMBRE);
    // pignons
    const g=[V(s*a/2,y,s*b/2),V(s*a/2,y,-s*b/2),V(s*a/2,y+H,0)].map(q=>q.applyMatrix4(L));quad(mur_,g[0],g[1],g[2],g[2],murC)}
  boite(m,0,y+H+.06,0,a+deb*1.4,.14,.26,L,c2);
  for(let i=0;i<a/.8;i++)for(const s of[1,-1])boite('poutre',-a/2+.4+i*.8,yb-.05,s*(B-.32),.1,.1,.6,L,SOMBRE,{rx:s*Math.atan(pente)});
  return y+H}
function poseEnseigne(mat,x,y,z,nom,ang=0){const L=new T.Matrix4().makeRotationY(ang).setPosition(x,y,z).premultiply(mat);boite('fer',0,.52,.55,.05,.05,1.1,L);plaques.push({m:L.clone().multiply(new T.Matrix4().makeRotationY(Math.PI/2).setPosition(0,.12,.62)),nom})}

function maison(cx,cz,w,d,yaw,o={}){secteur=Math.floor((cx+300)/75)+'_'+Math.floor((cz+300)/60);
  const c=Math.cos(yaw),s=Math.sin(yaw);const fx=cx+s*d/2,fz=cz+c*d/2;let y=relief(fx+s*.4,fz+c*.4),mn=y,mx=y;for(const a of[-1,1])for(const b of[-1,1]){const h=relief(cx+a*w/2*c+b*d/2*s,cz-a*w/2*s+b*d/2*c);mn=Math.min(mn,h);mx=Math.max(mx,h)}
  y=Math.max(y,mx-1.4)+.22;const mat=new T.Matrix4().makeRotationY(yaw).setPosition(cx,y,cz);
  const st=o.style||choix(['platre','platre','enduit','enduit','enduit','pierre','planche','vieux']);const bois=st==='planche'||st==='vieux';const col=o.col||(bois?C(choix(['#c9b79c','#a68a6a','#8fa39b','#b58e72'])):st==='pierre'?C('#e9dcc4'):choix(TEINTES).clone().offsetHSL(0,0,entre(-.04,.03)));
  const n=o.etages||(bois?choix([1,2,2]):choix([2,2,2,3])),H=2.85,jet=!o.droit&&st!=='pierre'&&R()<.45?.42:0;const vol=R()<.85?choix(VOLETS):null;
  boite('corail',0,mn-y-.6,0,w+.16,y-mn+.62,d+.16,mat,C('#cfc4b2'),{bas:.6});
  let pr=d/2,ww=w;
  for(let i=0;i<n;i++){const yb=i*H,z1=d/2+jet*i,z0=-d/2;pr=z1;const m2=(i===0&&!bois&&st!=='pierre'&&R()<.25)?'corail':st,cc=m2==='corail'?C('#d8cdb9'):col;
    mursPan(m2,V(-w/2,yb,z1),V(w/2,yb,z1),H,cc,mat);mursPan(m2,V(w/2,yb,z1),V(w/2,yb,z0),H,cc,mat);mursPan(m2,V(w/2,yb,z0),V(-w/2,yb,z0),H,cc,mat);mursPan(m2,V(-w/2,yb,z0),V(-w/2,yb,z1),H,cc,mat);
    if(i&&jet){quad('vieux',V(-w/2,yb,z1).applyMatrix4(mat),V(-w/2,yb,z1-jet-.05).applyMatrix4(mat),V(w/2,yb,z1-jet-.05).applyMatrix4(mat),V(w/2,yb,z1).applyMatrix4(mat),C('#4b3b2e'));for(let x=-w/2+.25;x<w/2;x+=.75)boite('poutre',x,yb-.2,z1-.3,.14,.18,.85,mat,SOMBRE,{bois:1})}
    if(st!=='pierre'){for(const a of[-1,1])for(const z of[z0+.02,z1-.02])boite('poutre',a*(w/2-.05),yb,z,.2,H,.2,mat,SOMBRE,{bois:1});boite('poutre',0,yb+H-.14,z1+.0,w+.1,.2,.16,mat,SOMBRE,{bois:1});for(const a of[-1,1])boite('poutre',a*w/2,yb+H-.14,(z0+z1)/2,.14,.2,z1-z0,mat,SOMBRE,{bois:1})}
    if((st==='enduit'||st==='platre')&&i&&(o.colombage??(h2(cx,cz)<.45))){for(let x=-w/2+1.05;x<w/2-.5;x+=1.05)boite('poutre',x,yb,z1+.01,.13,H,.1,mat,SOMBRE,{bois:1});for(const a of[-1,1])boite('poutre',a*(w/2-.55),yb+.1,z1+.015,.12,H*.96,.09,mat,SOMBRE,{bois:1,rz:a*.32})}
    // ouvertures de façade
    const k=Math.max(2,Math.floor(w/2.15)),pas=w/k,ip=i?-1:(o.porte??Math.floor(R()*k));const bal=i&&!jet&&(o.balcon??R()<.5);
    for(let q=0;q<k;q++){const x=-w/2+pas*(q+.5);if(q===ip){porte(mat,x,0,z1,0,choix(VOLETS).clone().lerp(C('#8a6038'),.5));if(R()<.6){boite('fer',x+.95,2.25,z1+.16,.04,.04,.36,mat);lanterne(V(x+.95,1.78,z1+.34).applyMatrix4(mat))}}
      else if(bal&&q===Math.floor(k/2))porte(mat,x,yb+.12,z1,0,vol||C('#6d4527'),1.0,2.05);
      else if(R()<.93)fenetre(mat,x,yb+.85,z1,.92,i?1.25:1.2,vol,R()<.62)}
    if(bal){const p=1.15;boite('tablier',0,yb-.02,z1+p/2,w*.94,.12,p,mat,C('#c2ae92'),{bois:1});for(let x=-w*.42;x<=w*.43;x+=w*.21)boite('poutre',x,yb-.62,z1+.45,.12,1.0,.12,mat,SOMBRE,{rx:.85,bois:1});boite('poutre',0,yb+1.0,z1+p-.05,w*.94,.09,.1,mat,SOMBRE,{bois:1});for(const a of[-1,1])boite('poutre',a*w*.465,yb+1.0,z1+p/2,.09,.09,p,mat,SOMBRE,{bois:1});for(let x=-w*.46;x<=w*.465;x+=.21)boite('poutre',x,yb+.1,z1+p-.05,.055,.92,.055,mat,vol||SOMBRE);for(const a of[-1,1])for(let z=.2;z<p;z+=.21)boite('poutre',a*w*.465,yb+.1,z1+z,.055,.92,.055,mat,vol||SOMBRE);
      if(R()<.5)for(let t=0;t<3;t++){const x=entre(-w*.4,w*.25),W=entre(.5,1);const a=V(x,yb+1.09,z1+p+.02).applyMatrix4(mat),b=V(x+W,yb+1.09,z1+p+.02).applyMatrix4(mat),e=V(x+W,yb+.3,z1+p+.06).applyMatrix4(mat),f=V(x,yb+.25,z1+p+.05).applyMatrix4(mat);quad('toile',f,e,b,a,C(choix(['#b9ac93','#8c3b30','#47606b','#d6cdb8','#a88243'])))}}
    for(const a of[-1,1])for(let z=-d/4;z<=d/4+.01;z+=d/2)if(R()<.5)fenetre(mat,a*w/2,yb+.95,z,.8,1.05,R()<.5?vol:null,R()<.4,a*Math.PI/2);
    for(let q=0;q<2;q++)if(R()<.6)fenetre(mat,-w/4+q*w/2,yb+.95,z0,.8,1.05,R()<.5?vol:null,R()<.4,Math.PI)}
  // toiture
  const dd=pr+d/2;const LT=mat.clone().multiply(new T.Matrix4().setPosition(0,0,(pr-d/2)/2));const tm=o.toit||(bois?choix(['chaume','ardoise','vieux']):choix(['tuile','tuile','ardoise']));const tc=tm==='tuile'?C(choix(['#a8a294','#96908a','#b5a898'])):tm==='chaume'?C('#d9c49a'):tm==='vieux'?C('#8f8374'):C('#b9a898');
  const ht=toit(LT,w,dd,n*H,tm,tm==='chaume'?1:entre(.6,.85),o.axeX??R()<.65,tc,bois?st:st==='pierre'?'pierre':st,col);
  if(R()<.6){const x=entre(-w*.3,w*.3);boite('corail',x,n*H,-d*.18,.75,ht-n*H+.9,.65,mat,C('#b7a68f'));boite('pierre',x,ht+.9,-d*.18,.9,.16,.8,mat);if(R()<.6)fumees.push(V(x,ht+1.1,-d*.18).applyMatrix4(mat))}
  if(o.nom||R()<.3){poseEnseigne(mat,(R()<.5?-1:1)*w*.36,2.1,d/2+.02,o.nom||enseignes[1+(nEns++%(enseignes.length-1))])}
  if(o.auvent||(R()<.28&&!jet)){const p=1.5,a=choix([['#9c3f30','#d8ccb2'],['#3f6470','#d8ccb2'],['#a67c35','#d3c5a4']]).map(C),N=Math.round(w*.8/.4);for(let i=0;i<N;i++){const x=-w*.4+i*w*.8/N,x2=x+w*.8/N;quad('toile',V(x,2.05,d/2+p).applyMatrix4(mat),V(x2,2.05,d/2+p).applyMatrix4(mat),V(x2,2.62,d/2+.05).applyMatrix4(mat),V(x,2.62,d/2+.05).applyMatrix4(mat),a[i%2]);quad('toile',V(x,1.85,d/2+p+.01).applyMatrix4(mat),V(x2,1.85,d/2+p+.01).applyMatrix4(mat),V(x2,2.05,d/2+p).applyMatrix4(mat),V(x,2.05,d/2+p).applyMatrix4(mat),a[i%2])}for(const e of[-1,1]){boite('poutre',e*w*.39,-.4,d/2+p-.05,.09,2.45,.09,mat,SOMBRE,{bois:1});const q=V(e*w*.39,0,d/2+p-.05).applyMatrix4(mat);mur(q.x,q.z,.08,.08)}}
  mur(cx,cz,w/2+.1,d/2+.1,yaw);maisons.push({cx,cz,w,d,yaw,y,h:n*H,mat});return{mat,y}}
const chev=(a,b,m=.25)=>a[0]<b[1]+m&&a[1]>b[0]-m&&a[2]<b[3]+m&&a[3]>b[2]-m;const occ=[];
function essai(cx,cz,w,d,yaw,o){const t=Math.abs(Math.sin(yaw))>.5,a=(t?d:w)/2,b=(t?w:d)/2,r=[cx-a,cx+a,cz-b,cz+b];if(RUES.some(q=>chev(r,q,.05))||occ.some(q=>chev(r,q,.12)))return false;occ.push(r);maison(cx,cz,w-.1,d,yaw+entre(-.012,.012),o);return true}
function rangee(x0,x1,z,dir,prof=[7,9.5],o){let x=x0;while(x<x1-4.4){let w=Math.min(entre(5.6,9.2),x1-x);if(x1-x-w<4.6)w=x1-x;let ok=false;if(w<11)for(const p of[entre(...prof),6,4.6]){if(ok=essai(x+w/2,z-dir*p/2-entre(0,.35)*dir,w,p,dir>0?0:Math.PI,o&&o()))break}x+=ok?w:.8}}
function colonne(z0,z1,x,dir,prof=[6.5,9]){let z=z0;while(z<z1-4.4){let w=Math.min(entre(5.4,8.4),z1-z);if(z1-z-w<4.6)w=z1-z;let ok=false;if(w<10.5)for(const p of[entre(...prof),5.6,4.2]){if(ok=essai(x-dir*p/2-entre(0,.3)*dir,z+w/2,w,p,dir>0?Math.PI/2:-Math.PI/2))break}z+=ok?w:.8}}

// ---------- taverne visitable ----------
export const taverne={x:TAV.x,z:TAV.z,y:0,tables:[],bar:null,feu:null};
function murPerce(m,a,b,h,ouv,col,mat,e=.3){ // mur épais le long de x local, ouvertures [x,y,w,h]
  const L=b-a;const xs=[a,b];ouv.forEach(o=>xs.push(o[0]-o[2]/2,o[0]+o[2]/2));xs.sort((p,q)=>p-q);
  for(let i=0;i<xs.length-1;i++){const x0=xs[i],x1=xs[i+1];if(x1-x0<.01)continue;const xm=(x0+x1)/2;const o=ouv.find(o=>Math.abs(xm-o[0])<o[2]/2);if(!o)boite(m,xm,0,0,x1-x0,h,e,mat,col,{bas:.7});else{if(o[1]>.02)boite(m,xm,0,0,x1-x0,o[1],e,mat,col,{bas:.7});if(o[1]+o[3]<h)boite(m,xm,o[1]+o[3],0,x1-x0,h-o[1]-o[3],e,mat,col)}}}
function batTaverne(pose){secteur='tav';const{x,z}=TAV,w=TAV.w*1.4,d=13.4;const y=relief(-16,z)+.24;taverne.y=y;const mat=new T.Matrix4().makeRotationY(Math.PI/2).setPosition(x,y,z);// local x = -z monde, local z = +x monde
  const W=9.4,D=13;const H=3.3;occ.push([x-D/2,x+D/2,z-W/2,z+W/2]);const col=C('#d6b98a');
  boite('corail',0,-1.4,0,W+.4,1.38,D+.4,mat,C('#bdb09c'));boite('tablier',0,-.03,0,W,.05,D,mat,C('#8d745c'),{bois:1});plateforme(x,z,D/2+.2,W/2+.2,y+.02);
  const off=(px,pz,r)=>mat.clone().multiply(new T.Matrix4().makeRotationY(r).setPosition(px,0,pz));
  murPerce('platre',-W/2,W/2,H,[[0,0,1.9,2.5],[-3.1,.9,1.5,1.3],[3.1,.9,1.5,1.3]],col,off(0,D/2,0));murPerce('platre',-W/2,W/2,H,[[2.6,1.0,1.1,1.1]],col,off(0,-D/2,0));murPerce('platre',-D/2,D/2,H,[[-3,.95,1.3,1.2],[1,.95,1.3,1.2]],col,off(-W/2,0,Math.PI/2));murPerce('platre',-D/2,D/2,H,[[-2,.95,1.3,1.2],[2.4,.95,1.3,1.2]],col,off(W/2,0,Math.PI/2));
  const mm=(lx,lz,hw,hd,a=-99,b=99)=>{const p=V(lx,0,lz).applyMatrix4(mat);return mur(p.x,p.z,hd,hw,0,a,b)};mm(-2.85,D/2,1.9,.18);mm(2.85,D/2,1.9,.18);mm(0,-D/2,W/2,.18);mm(-W/2,0,.18,D/2);mm(W/2,0,.18,D/2);
  // plafond, poutres, étage aveugle
  boite('vieux',0,H,0,W,.12,D,mat,C('#6f5a46'),{bois:1});for(let q=-D/2+1;q<D/2;q+=1.45)boite('poutre',0,H-.24,q,W,.24,.2,mat,C('#5d4a3a'),{bois:1});for(const a of[-1,1])for(const b of[-2.8,1.8]){boite('poutre',a*2.35,0,b,.24,H,.24,mat,C('#6a5442'),{bois:1});mm(a*2.35,b,.14,.14)}
  const E=mat.clone().multiply(new T.Matrix4().setPosition(0,H+.1,0));const j=.45;for(const[a,b]of[[V(-W/2,0,D/2+j),V(W/2,0,D/2+j)],[V(W/2,0,D/2+j),V(W/2,0,-D/2)],[V(W/2,0,-D/2),V(-W/2,0,-D/2)],[V(-W/2,0,-D/2),V(-W/2,0,D/2+j)]])mursPan('enduit',a,b,2.7,C('#e0c89a'),E);
  quad('vieux',V(-W/2,0,D/2+j).applyMatrix4(E),V(-W/2,0,D/2-.2).applyMatrix4(E),V(W/2,0,D/2-.2).applyMatrix4(E),V(W/2,0,D/2+j).applyMatrix4(E),SOMBRE);
  for(let q=-W/2+.9;q<W/2;q+=1.55)boite('poutre',q,0,D/2+j+.01,.15,2.7,.1,E,SOMBRE,{bois:1});boite('poutre',0,-.12,D/2+j,W+.2,.24,.2,E,SOMBRE,{bois:1});boite('poutre',0,2.55,D/2+j,W+.2,.2,.2,E,SOMBRE,{bois:1});for(const q of[-3.1,0,3.1])fenetre(E,q,.75,D/2+j,1.1,1.25,C('#5b2f22'),true);for(const q of[-3,2])for(const a of[-1,1])fenetre(E,a*W/2,.8,q,.9,1.1,C('#5b2f22'),true,a*Math.PI/2);
  toit(mat.clone().multiply(new T.Matrix4().setPosition(0,0,j/2)),W,D+j,H+2.8,'tuile',.78,false,C('#a39a8c'),'enduit',C('#e0c89a'),.6);
  poseEnseigne(mat,1.7,2.4,D/2+.5,enseignes[0]);for(const a of[-1.25,1.25])lanterne(V(a,2.05,D/2+.42).applyMatrix4(mat),1.3);
  // encadrements
  for(const a of[-1.02,1.02])boite('poutre',a,0,D/2+.05,.18,2.6,.42,mat,SOMBRE,{bois:1});boite('poutre',0,2.5,D/2+.05,2.4,.2,.42,mat,SOMBRE,{bois:1});for(const q of[-3.1,3.1]){boite('poutre',q,.84,D/2+.02,1.7,.1,.44,mat,SOMBRE);boite('poutre',q,2.18,D/2+.02,1.7,.1,.4,mat,SOMBRE);boite('poutre',q,.9,D/2,.06,1.3,.06,mat,SOMBRE)}
  // bar au fond, étagères, tonneaux
  boite('poutre',.6,0,-D/2+2.3,5.2,1.02,.55,mat,C('#9a7450'),{bois:1});boite('tablier',.6,1.02,-D/2+2.3,5.5,.08,.8,mat,C('#b08a62'),{bois:1});mm(.6,-D/2+2.3,2.75,.4);
  for(const h of[1.25,1.75,2.25])boite('vieux',1.4,h,-D/2+.35,3.6,.05,.32,mat,C('#8a6a4a'),{bois:1});
  for(const h of[1.3,1.8,2.3])for(let q=-.2;q<3.1;q+=entre(.12,.24)){const c=C(choix(['#2f4a2a','#4b2f18','#27343a','#6b4a1e']));cyl('laque',q,h,-D/2+.35,.042,.042,.17,8,mat,c);cyl('laque',q,h+.17,-D/2+.35,.04,.014,.05,8,mat,c);cyl('laque',q,h+.22,-D/2+.35,.014,.014,.07,6,mat,c)}
  const P=(n,lx,ly,lz,r=0,s=1,o)=>{const q=V(lx,ly,lz).applyMatrix4(mat);pose(n,q.x,q.y,q.z,r,s,o)};for(let i=0;i<4;i++)P('wine_barrel_01',-3.9,.0+(i>2?.88:0),-D/2+.75+(i>2?.5:i*.82),R()*6);mm(-3.9,-D/2+1.5,.45,1.3);P('wine_barrel_01',3.9,0,-D/2+1.1,1);mm(3.9,-D/2+1.1,.4,.4);
  // cheminée
  boite('corail',-W/2+.45,0,-.6,.7,H,2.1,mat,C('#b5a792'),{bas:.6});boite('poutre',-W/2+.72,1.3,-.6,.5,.2,2.3,mat,SOMBRE,{bois:1});const f=V(-W/2+.86,.12,-.6).applyMatrix4(mat);boite('fer',-W/2+.82,.03,-.6,.12,1.1,1.25,mat,C('#111111'));for(let i=0;i<5;i++)boite('ecorce',-W/2+1.0,.05+i%2*.1,-.95+i*.17,.13,.13,.8,mat,C('#4a3a30'),{rx:0,ry:1.2+i*.2});taverne.feu=f;mm(-W/2+.45,-.6,.55,1.1);
  for(const[a,b]of[[-2.3,3.6],[2.3,3.9],[2.5,-.3],[-1.6,.9]]){P('round_wooden_table_01',a,0,b,R()*6,.86);const p=V(a,0,b).applyMatrix4(mat);mur(p.x,p.z,.45,.45);taverne.tables.push(p);const n=3+(R()<.5?1:0),r0=R()*6;p.sieges=[];for(let i=0;i<n;i++){const t=r0+i/n*6.283,q=V(p.x+Math.cos(t)*.98,y,p.z+Math.sin(t)*.98);pose('wooden_stool_01',q.x,y,q.z,R()*6);p.sieges.push([q.x,q.z,Math.atan2(p.x-q.x,p.z-q.z)])}lanterne(V(a,1.02,b).applyMatrix4(mat),.8)}
  lanterne(V(0,2.55,1).applyMatrix4(mat),1.5);lanterne(V(.8,2.5,-D/2+3).applyMatrix4(mat),1.2);
  taverne.bar=V(.6,0,-D/2+1.45).applyMatrix4(mat);taverne.client=V(.6,0,-D/2+3.1).applyMatrix4(mat);taverne.entree=V(0,0,D/2+1.5).applyMatrix4(mat);taverne.W=W;taverne.D=D;
}

// ---------- terrain dessiné ----------
function carteSols(){const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),S=N/320,px=x=>(x+160)*S,pz=z=>(z+150)*S;g.fillStyle='#000';g.fillRect(0,0,N,N);g.filter='blur(2.5px)';g.fillStyle='#f00';for(const r of RUES)g.fillRect(px(r[0]),pz(r[2]),(r[1]-r[0])*S,(r[3]-r[2])*S);g.fillRect(px(92),pz(-28),34*S,28*S);
  const im=g.getImageData(0,0,N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/S-160,z=j/S-150,k=(j*N+i)*4;const b=bruit(x*.4,z*.4)*.6+bruit(x*1.3,z*1.3)*.4;let ru=d[k]/255;ru=ss(.25,.75,ru+(b-.5)*.7)*(z<-100?.4:1);const h=relief(x,z);const sa=Math.max(ss(-70,-84,x+(b-.5)*14)*ss(-52,-30,z+(b-.5)*16),h<.9?1:0);const he=Math.max(ss(-88,-104,z+(b-.5)*20),ss(66,78,Math.abs(x)+(b-.5)*12)*(1-sa))*(1-ru);d[k]=ru*(1-sa)*255;d[k+1]=sa*255;d[k+2]=Math.min(1,he+(b>.68?.35:0)*(1-ru)*(1-sa))*255;d[k+3]=255}g.filter='none';g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t}
function terrain(tex){const zs=[],xs=[];for(let x=-420;x<-165;x+=17)xs.push(x);for(let x=-165;x<=165;x+=1.5)xs.push(x);for(let x=182;x<=420;x+=17)xs.push(x);for(let z=-460;z<-140;z+=11)zs.push(z);for(let z=-140;z<-.1;z+=1.4)zs.push(z);zs.push(-.02,0);for(let z=1.4;z<46;z+=1.5)zs.push(z);
  const p=[],u=[],idx=[];for(const z of zs)for(const x of xs){p.push(x,relief(x,z),z);u.push(x,z)}const W=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<W-1;i++){const k=j*W+i;idx.push(k,k+W,k+1,k+1,k+W,k+W+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({map:tex('cobblestone_floor_04_d',1),normalMap:tex('cobblestone_floor_04_n'),roughness:.95,envMapIntensity:.7});const q={cS:{value:carteSols()},t1:{value:tex('cobblestone_large_01_d',1)},t2:{value:tex('coast_sand_01_d',1)},t3:{value:tex('forrest_ground_01_d',1)},n2:{value:tex('coast_sand_01_n')},n1:{value:tex('cobblestone_large_01_n')}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,q);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;').replace('#include <project_vertex>','#include <project_vertex>\nvMo=transformed;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;uniform sampler2D cS,t1,t2,t3,n1,n2;vec4 pS;float fl;\n'+BR).replace('#include <map_fragment>',`
    {vec2 w=vMo.xz;pS=vec4(0.);vec3 s=texture2D(cS,(w+vec2(160.,150.))/320.).rgb;if(abs(w.x)>158.||w.y<-148.)s=vec3(0.,0.,1.);
    float far=smoothstep(25.,110.,length(vMo-cameraPosition));
    vec3 a=texture2D(map,w/2.7).rgb,b=texture2D(t1,w/4.1).rgb,c=texture2D(t2,w/3.6).rgb,d=texture2D(t3,w/5.).rgb;
    d*=mix(vec3(.26,.36,.17),vec3(.42,.48,.28),nn(w*.12));b*=vec3(.86,.78,.68);
    float la=dot(a,vec3(.4)),r=clamp(1.-s.r-s.g-s.b,0.,1.);
    float wa=smoothstep(.25,.6,s.r+(la-.35)*.6);vec3 k=b;k=mix(k,d,smoothstep(.3,.7,s.b+(dot(b,vec3(.33))-.4)*.5));k=mix(k,a,wa);k=mix(k,c,smoothstep(.35,.65,s.g));
    float m1=nn(w*.23),m2=nn(w*.9+7.);k*=mix(.7,1.18,m1*.65+m2*.35);
    fl=wa*(1.-s.g)*smoothstep(.70,.84,nn(w*.33+3.)*.8+nn(w*1.1)*.2+(.4-la)*.55);k*=mix(1.,.55,fl);
    float hum=smoothstep(.75,.15,vMo.y)*step(.35,s.g);k*=mix(1.,.55,hum);fl=max(fl,hum*.75);
    float pente=smoothstep(.82,.6,normalize(vNormal).y);
    pS=vec4(wa,s.g,s.b,far);diffuseColor.rgb*=k;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.93,.24,fl);').replace('#include <normal_fragment_maps>',`
    {vec2 w=vMo.xz;vec3 a=texture2D(normalMap,w/2.7).xyz*2.-1.,b=texture2D(n1,w/4.1).xyz*2.-1.,c=texture2D(n2,w/3.6).xyz*2.-1.;vec3 k=mix(mix(b,a,pS.x),c,pS.y);k.xy*=1.15*(1.-fl*.9)*(1.-pS.w*.6);
    vec3 N=normalize(vNormal),Tg=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),Bt=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(Tg*k.x+Bt*k.y+N*k.z);}`)};
  const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=false;o.layers.enable(1);return o}

// ---------- quai, pontons, fort ----------
function port(pose){secteur='port';const c=C('#d5c9b3');
  for(let x=-74;x<86;x+=8){quad('corail',V(x,-4,.02),V(x+8,-4,.02),V(x+8,QUAI,.02),V(x,QUAI,.02),c,{cols:[C('#3c4538'),C('#3c4538'),c,c]});boite('pierre',x+4,QUAI-.18,-.35,7.96,.3,.8,null,C('#c9bda8'))}
  for(let x=-70;x<84;x+=7.5){if([-40,-.7,42].some(p=>Math.abs(x-p)<3.4))continue;cyl('poutre',x,QUAI+.1,-.4,.19,.15,.62,10,null,C('#6b5644'));mur(x,-.4,.18,.18)}
  ponton(-.75,4.4,48);ponton(-40,3.6,36);ponton(42,4,42);
  // passerelle du grand navire
  const L=(a,b,z,w)=>{const d=b.clone().sub(a),n=d.length(),m=new T.Matrix4().makeBasis(d.clone().normalize(),V(0,0,1).cross(d.clone().normalize()).normalize().negate().multiplyScalar(-1),V(0,0,1)).setPosition(a);boite('tablier',n/2,0,0,n,.08,w,m,C('#a8927a'),{bois:0});for(let i=.4;i<n;i+=.42)boite('poutre',i,.08,0,.06,.035,w*.9,m,SOMBRE)};
  const z=27.6;L(V(1.2,1.72,z),V(7.1,4.16,z),z,1.3);plateforme(4.15,z,.65,2.95,1.72,4.2,Math.PI/2);L(V(7.1,4.16,z),V(9.0,3.05,z),z,1.3);plateforme(8.05,z,.65,1.0,4.2,3.02,Math.PI/2);
  for(const e of[-.62,.62]){corde(V(1.2,2.7,z+e),V(7.1,5.1,z+e),.02,.25);boite('poutre',1.25,1.6,z+e,.08,1.12,.08,null,SOMBRE);boite('poutre',7.05,4.1,z+e,.08,1.0,.08,null,SOMBRE)}
  // escaliers de bord (échelles de meunier)
  const esc=(x,za,ya,zb,yb)=>{const n=Math.ceil(Math.abs(yb-ya)/.24);for(let i=0;i<n;i++){const t=(i+.5)/n;boite('tablier',pont.x+x,ya+(yb-ya)*(i+1)/n-.05,pont.z+za+(zb-za)*t,.95,.05,.3,null,C('#a08870'))}for(const e of[-.5,.5]){const a=V(pont.x+x+e,ya+.05,pont.z+za),b=V(pont.x+x+e,yb,pont.z+zb);const d=b.clone().sub(a);const m=new T.Matrix4().compose(a,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(1,1,1));boite('poutre',0,0,0,.07,d.length(),.22,m,SOMBRE,{bois:1})}const zm=pont.z+(za+zb)/2,hd=Math.abs(zb-za)/2+.25,s=Math.sign(zb-za);plateforme(pont.x+x,zm,.5,hd,s>0?ya:yb+.1,s>0?yb+.1:ya);plateforme(pont.x+x,pont.z+zb+s*.8,.5,.95,yb+.1)};
  esc(-2.2,1.2,3.0,-1.3,5.35);esc(2.2,1.2,3.0,-1.3,5.35);esc(-2.5,4.2,3.0,6.4,4.75);esc(1.2,-10.8,6.0,-13.2,7.8);
  // amarres
  for(const[a,b]of[[[1.2,1.95,8],[8.2,5.2,11.5]],[[1.2,1.95,44],[9.6,4.9,39]],[[1.2,1.95,20],[7.2,4.0,22]],[[43.8,1.95,8],[46.6,4.4,13]],[[43.8,1.95,38],[46.9,4.2,34]],[[-38.4,1.95,6],[-36,3.4,9]],[[-38.4,1.95,30],[-35.8,3.2,27]]])corde(V(...a),V(...b),.035,.5);
  // grue de quai
  const g=new T.Matrix4().makeRotationY(-.5).setPosition(24,QUAI,-3.2);boite('poutre',0,0,0,.4,6.2,.4,g,SOMBRE,{bois:1});boite('poutre',0,5.6,2.2,.28,.28,6,g,SOMBRE,{bois:1,rx:-.12});boite('poutre',0,3.1,1.3,.18,3.5,.18,g,SOMBRE,{rx:.75,bois:1});boite('poutre',0,-.1,0,2,.25,2,g,SOMBRE);corde(V(0,5.95,4.9).applyMatrix4(g),V(0,2.7,4.9).applyMatrix4(g),.03,0);mur(24,-3.2,.5,.5);const q=V(0,2.1,4.9).applyMatrix4(g);pose('wooden_crate_02',q.x,q.y,q.z,.4,1.3)}
function ponton(cx,w,L){const y=QUAI+.1;for(let z=-.6;z<L;z+=.3){const e=entre(-.03,.03);boite('tablier',cx+entre(-.06,.06),y-.09+e*.3,z+.14,w+entre(-.1,.2),.08,.27,null,C(choix(['#b7a590','#a3917c','#8f7f6d','#c4b49e'])),{})}
  for(const a of[-1,1]){boite('poutre',cx+a*(w/2-.3),y-.42,L/2-.3,.26,.32,L+.4,null,C('#4c3f34'),{bois:1});for(let z=2;z<=L;z+=5){cyl('poutre',cx+a*(w/2+.02),-4.2,z,.2,.17,y+4.2+(((z-2)/5)%2?.15:.95),9,null,C('#5e4f42'));mur(cx+a*(w/2+.02),z,.17,.17)}}
  plateforme(cx,L/2-.3,w/2+.12,L/2+.45,y);for(const z of[7,22,37])if(z<L){const x=cx-(w/2+.02);boite('poutre',x,y,z+.0,.13,2.7,.13,null,SOMBRE,{bois:1});boite('poutre',x+.25,y+2.6,z,.6,.09,.09,null,SOMBRE);lanterne(V(x+.45,y+2.02,z),1.2);mur(x,z,.1,.1)}}
function fort(pose){secteur='fort';const{x,z,h}=FORT,W=17,D=14,H=5.2,c=C('#dccfb6');const seg=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),m=new T.Matrix4().makeRotationY(a).setPosition((x0+x1)/2,h,(z0+z1)/2);boite('pierre',0,-7,0,L,7+H,2.2,m,c,{bas:.55});boite('corail',0,H,0,L,.25,2.5,m,c);for(let q=-L/2+.7;q<L/2;q+=1.9)boite('pierre',q,H+.25,.95,1.05,1.0,.5,m,c);mur((x0+x1)/2,(z0+z1)/2,L/2,1.15,a,-99,h+H-.3);plateforme((x0+x1)/2,(z0+z1)/2,L/2,1.1,h+H+.25,h+H+.25,a)};
  seg(x-W,z-D,x+W,z-D);seg(x+W,z-D,x+W,z+D);seg(x+W,z+D,x-W,z+D);seg(x-W,z+D,x-W,z+2.2);seg(x-W,z-2.2,x-W,z-D);
  const m=new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(x-W,h,z);boite('pierre',0,3.3,0,4.6,H-3.3,2.2,m,c);boite('pierre',0,H,.0,4.9,1.4,2.6,m,c);for(const a of[-1.95,1.95])boite('poutre',a,0,1.35,.12,3.3,2.1,m,C('#7c5c3f'),{bois:1,ry:a>0?.35:-.35});plateforme(x-W,z,1.1,2.3,h+H+.25);
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const X0=x+a*W,Z=z+b*D;cyl('pierre',X0,h-8,Z,4.2,3.5,8+H+1.4,22,null,c,{st:4});cyl('corail',X0,h+H+1.4,Z,3.8,3.8,.35,22,null,c);for(let i=0;i<11;i++){const t=i/11*6.283;boite('pierre',X0+Math.cos(t)*3.45,h+H+1.75,Z+Math.sin(t)*3.45,.95,1.0,.5,null,c,{ry:-t+Math.PI/2})}mur(X0,Z,3.1,3.1,0,-99,h+H+1);mur(X0,Z,3.1,3.1,Math.PI/4,-99,h+H+1)}
  // corps de garde, mât, escalier, canons
  const G=new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(x+10.5,h,z);boite('pierre',0,-1,0,9,4.4,6,G,c,{bas:.6});toit(G,9,6,3.4,'tuile',.55,true,C('#a39a8c'),'pierre',c);porte(G,0,0,3);fenetre(G,-2.8,1,3,1,1.1,VOLETS[0],true);fenetre(G,2.8,1,3,1,1.1,VOLETS[0],true);mur(x+10.5,z,3.1,4.6);lanterne(V(1,1.9,3.3).applyMatrix4(G));
  for(let i=0;i<20;i++)boite('pierre',x-4+i*.42,h-.2,z-D+1.9,.44,.2+(i+1)*(H+.25)/20,1.6,null,c);plateforme(x,z-D+1.9,.8,4.3,h,h+H+.25,Math.PI/2);
  cyl('poutre',x-6,h-.5,z+4,.16,.09,13,10,null,C('#8a7560'));mur(x-6,z+4,.2,.2);taverne.mat=V(x-6,h+12.3,z+4);
  for(let i=0;i<5;i++)pose('cannon_01',x-9+i*4.4,h+H+.25,z+D-.1,0,.8);for(let i=0;i<3;i++)pose('cannon_01',x+W-.1,h+H+.25,z-8+i*6,Math.PI/2,.8);for(let i=0;i<7;i++){pose('wine_barrel_01',x-12+(i%4)*.85,h,z+D-2.2-(i>3?.8:0),i);}mur(x-10.8,z+D-2.6,1.9,1)}

// ---------- accessoires instanciés ----------
const poses={};export function pose(n,x,y,z,r=0,s=1,o={}){(poses[n]||(poses[n]=[])).push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,r,o.rz||0,'YXZ')),V(s,s,s)))}
const auSol=(n,x,z,r=R()*6.28,s=1,o={},c=.35)=>{pose(n,x,relief(x,z)+(o.dy||0),z,r,s,o);if(c)mur(x,z,c,c,o.my||0,-99,relief(x,z)+(o.h||1))};
function decor(){secteur='decor';
  // tas de marchandises sur le quai
  for(const[x,z]of[[-58,-3],[-50,-13],[-31,-3.4],[-20,-2.8],[12,-2.6],[31,-13],[52,-3],[62,-12.6],[-66,-12],[17,-13.4]]){const n=3+Math.floor(R()*5);for(let i=0;i<n;i++){const a=x+entre(-1.6,1.6),b=z+entre(-1,1),k=R();if(k<.45)auSol('wine_barrel_01',a,b,R()*6,1);else if(k<.6)pose('wine_barrel_01',a,QUAI+.36,b,R()*6,1,{rz:Math.PI/2}),mur(a,b,.42,.42,0,-99,2.4);else if(k<.85)auSol('wooden_crate_02',a,b,R()*6,entre(1.1,1.5),{h:.7},.5);else auSol('wooden_crate_01',a,b,R()*6,1.2,{h:.5},.4)}pose('wooden_crate_02',x+.1,QUAI+.6,z,R()*6,1.2)}
  auSol('treasure_chest',12.8,-4.6,.5,1.1);
  for(const[x,z]of[[-1.9,16],[.4,33],[-40.9,12],[40.7,20],[43.2,33],[-39,30]]){pose('wine_barrel_01',x,QUAI+.1,z,R()*6);mur(x,z,.36,.36);pose('wooden_crate_01',x+.1,QUAI+.1,z+1.1,R()*6,1.1)}
  // devant les maisons
  for(const m of maisons){for(let i=0;i<3;i++)if(R()<.5){const q=V((R()<.5?-1:1)*entre(.25,.44)*m.w,0,m.d/2+entre(.45,.6)).applyMatrix4(m.mat);const n=choix(['wine_barrel_01','wine_barrel_01','wooden_crate_02','wooden_bucket_01','wooden_crate_01','painted_wooden_bench']);auSol(n,q.x,q.z,m.yaw+(n==='painted_wooden_bench'?0:entre(-.4,.4)),1,{h:.9},n==='wooden_bucket_01'?0:.36)}}
  // puits de la place
  const y=relief(0,-55);cyl('corail',0,y-.2,-55,1.35,1.25,1.15,20,null,C('#cfc3ad'),{creux:1});cyl('corail',0,y-.2,-55,-1.0,-1.0,1.15,20,null,C('#7d7566'),{creux:1});for(let i=0;i<20;i++){const t=i/20*6.283;boite('pierre',Math.cos(t)*1.15,y+.93,-55+Math.sin(t)*1.15,.4,.14,.4,null,C('#c9bda8'),{ry:-t})}cyl('fer',0,y+.1,-55,1.02,1.02,.02,16);for(const a of[-1,1])boite('poutre',a*1.2,y,-55,.16,2.6,.16,null,SOMBRE,{bois:1});boite('poutre',0,y+1.95,-55,2.4,.13,.13,null,SOMBRE);toit(new T.Matrix4().setPosition(0,y,-55),2.6,1.8,2.55,'vieux',.7,true,C('#8f8374'),'vieux',C('#8f8374'),.25);mur(0,-55,1.35,1.35);mur(0,-55,1.35,1.35,.78);pose('wooden_bucket_01',.9,y+1.05,-54.6,1);
  // marché
  const etal=(x,z,r,t)=>{const m=new T.Matrix4().makeRotationY(r).setPosition(x,relief(x,z),z);for(const a of[-1,1])for(const b of[-1,1])boite('poutre',a*1.3,-.2,b*.8,.09,b>0?2.3:2.75,.09,m,SOMBRE,{bois:1});boite('vieux',0,.78,.35,2.7,.07,1.1,m,C('#a08263'),{bois:1});boite('vieux',0,.3,.35,2.6,.05,.9,m,C('#80674e'));const a=choix([['#9c3f30','#d8ccb2'],['#3f6470','#d8ccb2'],['#a67c35','#d3c5a4'],['#58694a','#d3c5a4']]).map(C);for(let i=0;i<8;i++){const u=-1.5+i*.375;quad('toile',V(u,2.08,1.2).applyMatrix4(m),V(u+.375,2.08,1.2).applyMatrix4(m),V(u+.375,2.58,-.95).applyMatrix4(m),V(u,2.58,-.95).applyMatrix4(m),a[i%2]);quad('toile',V(u,1.88,1.22).applyMatrix4(m),V(u+.375,1.88,1.22).applyMatrix4(m),V(u+.375,2.08,1.2).applyMatrix4(m),V(u,2.08,1.2).applyMatrix4(m),a[i%2])}mur(x+Math.sin(r)*.35,z+Math.cos(r)*.35,1.45,.6,r,-99,relief(x,z)+1.2);
    const P=(n,u,h,v,s=1,o)=>{const q=V(u,h,v).applyMatrix4(m);pose(n,q.x,q.y,q.z,R()*6,s,o)};for(let i=-1;i<=1;i++){P('wicker_basket_01',i*.85,.85,.4,1.7);const g=(t+i+3)%3;for(let k=0;k<(g?16:5);k++)P(g===0?'bananas':'food_lime_01',i*.85+entre(-.22,.22),.9+entre(0,.09),.4+entre(-.16,.16),g===0?1.1:g===1?1.15:1.9,{rx:entre(-1,1)})}lanterne(V(0,1.95,.6).applyMatrix4(m),.8);P('wooden_crate_02',-.6,-.02,-.3,1);P('wicker_basket_01',.5,.34,.4,1.8)};
  etal(12.6,-60.5,-Math.PI/2,0);etal(12.6,-56.2,-Math.PI/2+.06,1);etal(11.6,-46.8,0+3.05,2);etal(-10,-46.4,3.2,1);etal(-26,-11.5+.2,.05,0);etal(14.5,-8.6,-1.5,2);
  // tables en terrasse
  for(const[x,z,r]of[[-13.4,-63.4,.1],[-13.6,-58.2,-.1],[-9.8,-63.8,.05]]){const y=relief(x,z);pose('wooden_picnic_table',x,y,z,r);mur(x,z,.95,1.45,r,-99,y+1);tables.push([x,z,r,y]);lanterne(V(x,y+1.28,z),.8)}
  for(const[x,z,r]of[[-52,-6.2,1.4],[33,-6.4,1.7]]){const y=relief(x,z);pose('wooden_picnic_table',x,y,z,r);mur(x,z,.95,1.45,r,-99,y+1);tables.push([x,z,r,y]);lanterne(V(x,y+1.28,z),.8)}
  // linge entre les façades
  for(const[a,b,c2,d,h]of[[-4.3,-24,4.3,-25,5.6],[-4.3,-34,4.3,-33,5.9],[-42.2,-27,-38,-28,5.2],[-42.2,-38,-38,-37.4,5.4],[38,-30,42.2,-31,5.2],[38,-42,42.2,-41,5.5],[3,-74,10.4,-75,5.4],[-34.4,-68,-31,-69,5]]){const y=relief((a+c2)/2,b)+h,A=V(a,y,b),B=V(c2,y+.2,d);corde(A,B,.012,.3);const n=Math.round(A.distanceTo(B)/1);for(let i=0;i<n;i++){const t=(i+.3)/n,L=.62/A.distanceTo(B),f=u=>V().lerpVectors(A,B,u).add(V(0,-1.2*u*(1-u),0)),p=f(t),q=f(Math.min(1,t+L));const k=entre(.6,1.1);quad('toile',V(p.x,p.y-k,p.z+.1),V(q.x,q.y-k,q.z+.06),q,p,C(choix(['#d9d0bd','#c4b697','#7e3b32','#51697a','#cfc6b4','#a98b52'])))}}
  // plage : cases, barques, feu
  for(const[x,z,r]of[[-100,-30,.5],[-112,-22,.9],[-92,-42,.2]])maison(x,z,5.2,4.4,r,{style:'vieux',etages:1,toit:'chaume',droit:1});
  feu.x=-93;feu.z=-9;feu.y=relief(-93,-9);for(let i=0;i<9;i++){const t=i/9*6.283;boite('corail',-93+Math.cos(t)*.75,feu.y-.08,-9+Math.sin(t)*.75,.32,.26,.3,null,C('#8a8073'),{ry:t})}for(let i=0;i<5;i++)boite('ecorce',-93,feu.y+.05+i*.03,-9,.14,.14,1.2,null,C('#3b2e26'),{ry:i*.7});for(const t of[.5,2.4,4.2]){const x=-93+Math.cos(t)*2.1,z=-9+Math.sin(t)*2.1;const m=new T.Matrix4().makeRotationY(-t+Math.PI/2).setPosition(x,relief(x,z)+.2,z).multiply(new T.Matrix4().makeRotationZ(Math.PI/2));cyl('ecorce',0,-1,0,.24,.22,2,10,m,C('#a08c78'));}
  lanterne(V(-93,feu.y+.7,-9),2.6);
  // réverbères de rue
  for(const[x,z]of[[-65,-1.6],[-48,-1.6],[-29,-1.6],[-9,-1.6],[9,-1.6],[33,-1.6],[52,-1.6],[70,-1.6],[-3.6,-20],[3.6,-29],[-3.6,-40.5],[-15.8,-50.2],[15.6,-57.2],[4.4,-65],[3.7,-79],[9.7,-91],[-30,-50.6],[-52,-56],[-66,-50.6],[30,-56],[50,-50.6],[66,-56],[-46,-82.6],[-14,-88],[24,-82.6],[52,-88]]){const y=relief(x,z);boite('poutre',x,y-.3,z,.13,3.0,.13,null,SOMBRE,{bois:1});boite('pierre',x,y-.3,z,.36,.55,.36);boite('poutre',x+.2,y+2.62,z,.62,.08,.08,null,SOMBRE);lanterne(V(x+.42,y+2.06,z),1.35);mur(x,z,.16,.16)}
}
export const detail=[];export const tables=[];export const feu={x:0,y:0,z:0};

function barque(L=4.6,B=1.6,H=.72,col='#6f5238'){const N=14,K=9,p=[],u=[],c=[],idx=[],k=C(col),k2=C('#d8cdb8');for(let i=0;i<=N;i++){const t=i/N*2-1,b=B/2*Math.pow(1-Math.pow(Math.abs(t),2.4),.62)+.02,sh=H*(1+.45*t*t),q=.16*t*t*t*t;for(let j=0;j<=K;j++){const a=(j/K*2-1)*1.45;p.push(Math.sin(a)/Math.sin(1.45)*b,-.18+q+sh*(1-Math.pow(Math.cos(a*1.0833),.8)),t*L/2);u.push(t*2,j/K*1.4);const m=j===0||j===K?k2:k;c.push(m.r,m.g,m.b)}}for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*(K+1)+j;idx.push(a,a+1,a+K+1,a+1,a+K+2,a+K+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
  const ex=[];for(const[z,w]of[[-1.2,1.2],[0,1.45],[1.2,1.2]]){const b=new T.BoxGeometry(w*B/1.6,.05,.26).toNonIndexed();b.translate(0,.32,z);ex.push(b)}for(const s of[-1,1]){const b=new T.BoxGeometry(.05,.05,3).toNonIndexed();b.rotateY(.07*s).translate(.25*s,.4,.1);ex.push(b)}const e=mergeGeometries(ex);e.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(e.attributes.position.count*3).fill(.6),3));return mergeGeometries([g.toNonIndexed(),e])}

// ---------- végétation ----------
function palmier(s){const r=alea(s),H=5.5+r()*3.5,b=.8+r()*1.6,P=[],N=[],Uv=[],Cc=[],I=[];const axe=t=>V(b*t*t,H*t,b*.3*Math.sin(t*2));const n=9,m=9;
  for(let i=0;i<=n;i++){const t=i/n,c=axe(t),q=(.2-.08*t)+(t<.08?.12*(1-t/.08):0);for(let j=0;j<=m;j++){const a=j/m*6.2832;P.push(c.x+Math.cos(a)*q,c.y,c.z+Math.sin(a)*q);N.push(Math.cos(a),.1,Math.sin(a));Uv.push(j/m,t*H/1.1);Cc.push(.95,.88,.8)}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)}
  const tr=new T.BufferGeometry();tr.setAttribute('position',new T.Float32BufferAttribute(P,3));tr.setAttribute('normal',new T.Float32BufferAttribute(N,3));tr.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));tr.setAttribute('color',new T.Float32BufferAttribute(Cc,3));tr.setIndex(I);
  const p=[],nr=[],cc=[],ii=[],top=axe(1);const nf=17;for(let f=0;f<nf;f++){const a=f/nf*6.283*2.4+r()*.4,el=.95-1.55*(f/nf),L=2.5+r()*.8,dx=Math.cos(a),dz=Math.sin(a),sec=f>nf-4;const pt=t=>{const s2=t*L;return V(top.x+dx*s2*Math.cos(el*.6)*(1-.12*t),top.y+.1+Math.sin(el)*s2-1.25*t*t*L*.55,top.z+dz*s2*Math.cos(el*.6)*(1-.12*t))};const q=16;for(let i=1;i<=q;i++){const t=i/q,c=pt(t),d=pt(Math.min(1,t+.05)).sub(pt(t-.05)).normalize(),side=V(-dz,0,dx),l=.78*Math.sin(Math.PI*Math.min(1,t*.86+.12))+.08;for(const s of[-1,1]){const w=.075,e=side.clone().multiplyScalar(s*l*.86).add(d.clone().multiplyScalar(l*.5)).add(V(0,-.3*l-.12*r(),0));const k=p.length/3;const c0=c.clone().add(d.clone().multiplyScalar(-w)),c1=c.clone().add(d.clone().multiplyScalar(w)),c2=c.clone().add(e),nn=V(0,1,0).add(side.clone().multiplyScalar(s*.5)).normalize();for(const v of[c0,c1,c2]){p.push(v.x,v.y,v.z);nr.push(nn.x,nn.y,nn.z)}const g=sec?C('#8a6f3e'):C('#5a7a2c').lerp(C('#9aa348'),r()*.5);cc.push(g.r*.6,g.g*.6,g.b*.6,g.r*.6,g.g*.6,g.b*.6,g.r,g.g,g.b);ii.push(k,k+1,k+2)}}}
  for(let i=0;i<5;i++){const o=new T.IcosahedronGeometry(.13,1),a=i*1.3,g=C('#5b4a28');const k=p.length/3;const q=o.attributes.position,nq=o.attributes.normal;for(let j=0;j<q.count;j++){p.push(q.getX(j)+top.x+Math.cos(a)*.22,q.getY(j)+top.y-.12,q.getZ(j)+top.z+Math.sin(a)*.22);nr.push(nq.getX(j),nq.getY(j),nq.getZ(j));cc.push(g.r,g.g,g.b);ii.push(k+j)}}
  const fe=new T.BufferGeometry();fe.setAttribute('position',new T.Float32BufferAttribute(p,3));fe.setAttribute('normal',new T.Float32BufferAttribute(nr,3));fe.setAttribute('color',new T.Float32BufferAttribute(cc,3));fe.setIndex(ii);return[tr,fe]}
const VENT=(s,amp)=>{s.uniforms.uT=U.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec3 o=vec3(0.);\n#ifdef USE_INSTANCING\no=instanceMatrix[3].xyz;\n#endif\nfloat a=uT*1.1+o.x*.3+o.z*.2;float k=${amp};transformed.x+=k*(sin(a)+.4*sin(a*2.7+position.z*2.));transformed.z+=k*.6*sin(a*1.3+position.x*1.5);transformed.y+=k*.35*sin(a*3.1+position.x*3.+position.z*3.);}`)};
export const jungle={maj(){}};
function plante(sc,tex,arbreB,arbreJ){
  const libre=(x,z)=>!RUES.some(r=>x>r[0]-1&&x<r[1]+1&&z>r[2]-1&&z<r[3]+1)&&!occ.some(r=>x>r[0]-1&&x<r[1]+1&&z>r[2]-1&&z<r[3]+1)&&Math.hypot(x-FORT.x,z-FORT.z)>27;
  const mf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62,envMapIntensity:.8});mf.onBeforeCompile=s=>VENT(s,'.05*smoothstep(3.,8.,position.y)*(1.+length(position.xz)*.6)');
  const pl=[[],[],[]];const add=(x,z,s=1)=>{const y=relief(x,z);pl[Math.floor(R()*3)].push(new T.Matrix4().compose(V(x,y-.15,z),new T.Quaternion().setFromAxisAngle(V(0,1,0),R()*6.28),V(s,s,s)));if(z>-100)mur(x,z,.22,.22)};
  for(let i=0;i<190;i++){const x=entre(-150,-76),z=entre(-75,-2);if(relief(x,z)>1.1&&libre(x,z)&&R()<.4+.5*ss(-2,-30,z))add(x,z,entre(.85,1.25))}
  for(const[x,z]of[[-73,-14],[74,-15],[-16,-45],[15.6,-65],[15.8,-45.2],[-45,-58],[-3.6,-65.2],[57,-57.5],[11.6,-80]])add(x,z,1.05);for(let i=0;i<150;i++){const x=entre(-150,150),z=entre(-200,-92);if(libre(x,z))add(x,z,entre(.9,1.4))}for(let i=0;i<40;i++){const a=R()*6.28,d=entre(29,44),x=FORT.x+Math.cos(a)*d,z=FORT.z+Math.sin(a)*d;if(relief(x,z)>2&&x>78&&libre(x,z))add(x,z,entre(.8,1.1))}
  pl.forEach((l,i)=>{const[g,f]=palmier(11+i*7);for(const[q,m]of[[g,M.ecorce],[f,mf]]){const o=new T.InstancedMesh(q,m,l.length);l.forEach((x,j)=>o.setMatrixAt(j,x));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.layers.enable(1);sc.add(o)}});
  // jungle : arbres scannés, en images éclairées sous huit angles au loin, en vrai modèle de près
  const f=[];const met=(x,z,s,k)=>f.push({x,y:relief(x,z)-.12*s,z,s,k,a:R()*6.283,t:entre(.72,1.12)});
  for(let i=0;i<4600;i++){const x=entre(-330,330),z=-92-Math.pow(R(),1.25)*300;if(!libre(x,z)||relief(x,z)<1)continue;const pr=z>-150,k=pr?(R()<.75?0:1):choix([0,0,1,2,2]);met(x,z,k===2?entre(.55,.95):k?entre(1.9,3.3):entre(1.25,2.5),k)}
  for(let i=0;i<190;i++){const w=R()<.5,x=w?entre(-150,-78):entre(74,150),z=entre(-88,-18);if(libre(x,z)&&relief(x,z)>1.4)met(x,z,entre(.7,1.5),0)}
  const n=f.length,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,2,0,-1,2,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n;const p=new Float32Array(n*4),q=new Float32Array(n*3);f.forEach((t,i)=>{p.set([t.x,t.y,t.z,t.s*[2.696,2.571,13.636][t.k]],i*4);q.set([t.k,t.a,t.t],i*3)});const aP=new T.InstancedBufferAttribute(p,4);aP.setUsage(T.DynamicDrawUsage);g.setAttribute('iP',aP);g.setAttribute('iT',new T.InstancedBufferAttribute(q,3));
  const mi=new T.MeshStandardMaterial({map:tex('arbres',1),alphaTest:.5,roughness:.85,envMapIntensity:.7,side:T.DoubleSide});mi.alphaToCoverage=true;const tN={value:tex('arbres_n')};mi.onBeforeCompile=s=>{s.uniforms.tNo=tN;s.uniforms.uT=U.t;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 iP;attribute vec3 iT;uniform float uT;varying vec3 vR,vD;varying vec2 vI;varying float vH,vTe;').replace('#include <begin_vertex>',`vec2 dc=normalize(cameraPosition.xz-iP.xz);vD=vec3(dc.x,0.,dc.y);vR=vec3(dc.y,0.,-dc.x);float an=mod((atan(dc.x,dc.y)-iT.y)/6.2831853*8.+16.5,8.);float fi=floor(an);vH=uv.y;vTe=iT.z;vI=vec2((mod(fi,4.)+uv.x)/4.,1.-(iT.x*2.+floor(fi/4.)+1.-uv.y)/6.);float ve=.012*iP.w*uv.y*uv.y*sin(uT*1.2+iP.x*.4+iP.z*.3);vec3 transformed=iP.xyz+vR*(position.x*iP.w+ve)+vec3(0.,position.y*iP.w,0.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR,vD;varying vec2 vI;varying float vH,vTe;uniform sampler2D tNo;').replace('#include <map_fragment>','vec4 tc=texture2D(map,vI);diffuseColor=vec4(mix(vec3(dot(tc.rgb,vec3(.33))),tc.rgb,.8)*vec3(.86,.78,.72)*vTe*mix(.42,1.12,smoothstep(.12,.8,vH)),tc.a);').replace('#include <normal_fragment_maps>','{vec3 k=texture2D(tNo,vI).xyz*2.-1.;normal=normalize((viewMatrix*vec4(vR*k.x+vec3(0.,k.y,0.)+vD*k.z,0.)).xyz);}')};
  const im=new T.Mesh(g,mi);im.frustumCulled=false;im.receiveShadow=true;im.layers.enable(1);sc.add(im);
  // modèle proche
  const pm=[];const ge=(d)=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(arbreB,d.p,d.nv*3),3));b.setAttribute('normal',new T.BufferAttribute(new Int8Array(arbreB,d.n,d.nv*3),3,true));b.setAttribute('uv',new T.BufferAttribute(new Float32Array(arbreB,d.u,d.nv*2),2));b.setIndex(new T.BufferAttribute(new Uint16Array(arbreB,d.i,d.ni),1));return b};
  for(const[k,t]of[['t','arbre_tronc'],['b','arbre_branche'],['f','arbre_feuille']]){const ma=new T.MeshStandardMaterial({map:tex(t,1),roughness:.8,envMapIntensity:.7,color:k==='f'?0x93ab72:0xffffff,side:k==='f'?T.DoubleSide:T.FrontSide});if(k!=='t')ma.onBeforeCompile=s=>VENT(s,'.012*position.y');const o=new T.InstancedMesh(ge(arbreJ[k]),ma,26);o.count=0;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;sc.add(o);pm.push(o)}
  let cle='';jungle.maj=(P,D)=>{const l=[];for(let i=0;i<n;i++){const t=f[i];if(t.k)continue;const d=Math.hypot(t.x-P.x,t.z-P.z);if(d<D)l.push([d,i])}l.sort((a,b)=>a[0]-b[0]);const v=l.slice(0,26).map(q=>q[1]).sort((a,b)=>a-b),c=v.join();if(c===cle)return;cle=c;f.forEach((t,i)=>{p[i*4+3]=t.s*[2.696,2.571,13.636][t.k]});const mm=new T.Matrix4(),qq=new T.Quaternion();v.forEach((i,j)=>{const t=f[i];p[i*4+3]=0;mm.compose(V(t.x,t.y,t.z),qq.setFromAxisAngle(V(0,1,0),t.a),V(t.s,t.s,t.s)).multiply(new T.Matrix4().makeTranslation(-.033,.02,.175));for(const o of pm)o.setMatrixAt(j,mm)});for(const o of pm){o.count=v.length;o.instanceMatrix.needsUpdate=true}aP.needsUpdate=true};
  // plantes basses
  for(let i=0;i<150;i++){const a=R();let x,z;if(a<.55){x=entre(-140,-78);z=entre(-70,-8)}else{x=entre(-70,72);z=entre(-100,-18)}if(!libre(x,z)||relief(x,z)<1.3)continue;pose(choix(['fern_02','fern_02','calathea_orbifolia_01']),x,relief(x,z)-.03,z,R()*6,entre(1.2,2.4))}
  for(const m of maisons)if(R()<.3){const q=V((R()<.5?-1:1)*m.w*.47,0,m.d/2+.4).applyMatrix4(m.mat);pose('fern_02',q.x,relief(q.x,q.z)-.05,q.z,R()*6,1)}
  for(let i=0;i<16;i++){const a=R()*6.28,d=entre(30,47),x=FORT.x+Math.cos(a)*d,z=FORT.z+Math.sin(a)*d;pose('rock_moss_set_01',x,Math.max(-1.5,relief(x,z))-.3,z,R()*6,entre(.8,1.9))}for(const[x,z]of[[-79,5],[-84,14],[-120,20],[-135,8],[82,3],[90,16]])pose('rock_moss_set_01',x,Math.max(-1.2,relief(x,z))-.2,z,R()*6,entre(.8,1.5));
}

// ---------- assemblage ----------
export async function construit(sc,tex,acc,navires,etape){
  matieres(tex);M.laque=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.14,metalness:.05});
  batTaverne(pose);await etape();
  essai(-7,-72.4,18,11,0,{style:'pierre',etages:3,axeX:1,toit:'tuile',porte:4,balcon:true,droit:1,nom:'Maison du Gouverneur'});
  rangee(-73,73,-16.8,1);await etape();rangee(-73,73,-49.7,-1);rangee(-73,73,-56.8,1);await etape();rangee(-62,62,-81.7,-1);rangee(-62,62,-88.7,1);colonne(-44.5,-17,-4.5,1);colonne(-44.5,-17,4.5,-1);colonne(-66,-44,17.3,-1);colonne(-50,-44,-17.3,1);colonne(-102,-66,2.7,1);colonne(-102,-66,10.7,-1);for(const x of[-42.5,37.7])colonne(-49,-17,x,1);for(const x of[-37.7,42.5])colonne(-49,-17,x,-1);for(const x of[-34.7,35.5])colonne(-81,-57,x,1);for(const x of[-30.7,39.5])colonne(-81,-57,x,-1);await etape();
  port(pose);fort(pose);decor();plante(sc,tex,acc.arbreB,acc.arbreJ);await etape();
  sc.add(terrain(tex));
  for(const l of lots.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(l.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(l.u,2));g.setAttribute('color',new T.Float32BufferAttribute(l.c,3));g.setIndex(l.p.length/3>65535?new T.Uint32BufferAttribute(l.i,1):new T.Uint16BufferAttribute(l.i,1));const o=new T.Mesh(g,M[l.m]);if(l.m!=='fer'&&l.m!=='laque')o.layers.enable(1);o.castShadow=l.m!=='verre';o.receiveShadow=true;o.name=l.m;sc.add(o)}lots.clear();
  // enseignes peintes
  for(const p of plaques){const c=document.createElement('canvas');c.width=512;c.height=300;const g=c.getContext('2d');g.fillStyle='#3a2616';g.fillRect(0,0,512,300);for(let i=0;i<60;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'160,110,60'},.12)`;g.fillRect(0,R()*300,512,1+R()*5)}g.strokeStyle='#c79a45';g.lineWidth=9;g.strokeRect(16,16,480,268);g.fillStyle='#e3bd6c';g.textAlign='center';g.textBaseline='middle';const w=p.nom.split(' ');const L=w.length>1?[w.slice(0,Math.ceil(w.length/2)).join(' '),w.slice(Math.ceil(w.length/2)).join(' ')]:[p.nom];let f=92;g.font=f+'px "IM Fell English SC",Georgia,serif';while(Math.max(...L.map(x=>g.measureText(x).width))>440){f-=4;g.font=f+'px "IM Fell English SC",Georgia,serif'}L.forEach((x,i)=>g.fillText(x,256,155+(i-(L.length-1)/2)*f*1.02));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.MeshStandardMaterial({map:t,roughness:.75}),b=new T.MeshStandardMaterial({color:0x2c1c10,roughness:.9});const o=new T.Mesh(new T.BoxGeometry(.98,.6,.05),[b,b,b,b,m,m]);o.applyMatrix4(p.m);o.position.y+=.08;o.castShadow=true;sc.add(o)}
  // accessoires : un maillage instancié par pièce
  for(const n in poses){const src=acc[n];if(!src)continue;const L=poses[n];src.updateMatrixWorld(true);const ch=[];src.traverse(o=>o.isMesh&&ch.push(o));const veg=/fern|calath/.test(n);if(veg||/rock/.test(n)){const v={};ch.forEach(o=>{(v[o.name]=v[o.name]||[]).push(o)});const K=Object.values(v);K.forEach((os,k)=>{const l=L.filter((_,i)=>i%K.length===k);if(l.length)os.forEach(o=>inst(o,l,true))})}else ch.forEach(o=>inst(o,L))}
  function inst(o,L0,centre){const sec={};L0.forEach(x=>{const k=Math.floor(x.elements[12]/45)+'_'+Math.floor(x.elements[14]/45);(sec[k]=sec[k]||[]).push(x)});let prem=1;for(const k in sec){inst1(o,sec[k],centre,prem);prem=0}}
  function inst1(o,L,centre,prem){const g=o.geometry,m=o.material;m.envMapIntensity=.8;if(m.transparent&&/lantern/.test(o.name)){m.opacity=.25}const q=new T.InstancedMesh(g,m,L.length),t=new T.Matrix4(),w=o.matrixWorld.clone();if(centre){g.computeBoundingBox();const c=g.boundingBox.getCenter(V()).applyMatrix4(w);w.premultiply(new T.Matrix4().makeTranslation(-c.x,0,-c.z))}L.forEach((x,i)=>q.setMatrixAt(i,t.multiplyMatrices(x,w)));q.castShadow=q.receiveShadow=true;q.computeBoundingSphere();detail.push(q);sc.add(q)}
  // lanternes
  const src=acc.wooden_lantern_01;src.updateMatrixWorld(true);const ll=lanternes.map(l=>new T.Matrix4().makeTranslation(l.p.x,l.p.y-.22,l.p.z));src.traverse(o=>{if(o.isMesh&&!/glass/.test(o.material.name||'')){const q=new T.InstancedMesh(o.geometry,o.material,ll.length);ll.forEach((m,i)=>q.setMatrixAt(i,m.clone().multiply(o.matrixWorld)));q.castShadow=false;q.frustumCulled=false;sc.add(q)}});
  const fg=new T.SphereGeometry(.045,8,6);fg.scale(1,1.7,1);const fl=new T.InstancedMesh(fg,new T.MeshBasicMaterial({color:new T.Color(6,3,1)}),ll.length);lanternes.forEach((l,i)=>fl.setMatrixAt(i,new T.Matrix4().makeTranslation(l.p.x,l.p.y-.02,l.p.z)));fl.frustumCulled=false;sc.add(fl);
  // barques
  const bg=barque(),bm=M.planche.clone();bm.side=T.DoubleSide;bm.onBeforeCompile=M.planche.onBeforeCompile;const bats=[];for(const[x,z,r,e]of[[-6,9,.2,1],[-8,21,2.9,1],[-31,5,1.4,1],[-49,12,.4,1],[34,8,-.3,1],[36,21,2.8,1],[60,6,1.5,1],[-88,1.5,.8,0],[-97,2.5,.4,0],[-107,0,1.1,0],[70,20,2,1]]){const o=new T.Mesh(bg,bm);o.position.set(x,e?0:relief(x,z)+.22,z);o.rotation.y=r;if(!e)o.rotation.z=.16;o.castShadow=o.receiveShadow=true;o.layers.enable(1);sc.add(o);if(e)bats.push({o,a:.05,b:.035,p:R()*9});else mur(x,z,.8,2,r)}
  // navires
  const met=(src,x,z,r,a,far)=>{const o=src.clone();o.traverse(q=>{if(q.isMesh){q.castShadow=!far&&!/interior/.test(q.material.name);q.receiveShadow=!far;if(!far&&/hull|sail|rigging|aft/.test(q.material.name))q.layers.enable(1);q.material.envMapIntensity=.8;if(/sail/i.test(q.material.name)){q.material.side=T.DoubleSide}if(/rigging/i.test(q.material.name))q.material.alphaTest=.3,q.material.transparent=false}});o.position.set(x,0,z);o.rotation.y=r;sc.add(o);if(a)bats.push({o,a:a*.6,b:a*.35,p:R()*9});return o};
  const{ship_pinnace:P,dutch_ship_large_01:G,dutch_ship_medium:D}=navires;met(P,pont.x,pont.z,0,0);met(G,50.6,24,-Math.PI/2,.03);met(D,-33.2,19,Math.PI/2,.04);met(G,-84,74,.5,.035);met(P,72,96,-1.9,.03);met(D,-20,120,2.6,.05,1);met(G,190,260,.7,.03,1);met(P,-210,240,2.2,.03,1);
  return{bats}}
