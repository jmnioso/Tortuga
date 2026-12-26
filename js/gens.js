// Les habitants : maillages instanciés, squelette lu dans une texture, comportements.
import * as T from 'three';
import {M,sol,relief,RUES,taverne,tables,feu,alea,U,pose,QUAI,pont,mur} from './monde.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
const R=alea(77),entre=(a,b)=>a+(b-a)*R(),choix=a=>a[Math.floor(R()*a.length)];
const NB=22,TETE=5,EP=15,BRAS=15,AVB=16,MAIN=17; // indices côté droit : Shoulder14 Arm15 ForeArm16 Hand17
const GB=7,GA=8,GM=9;
export const gens=[];export const clips={};let meta,mats,larg,lignes,mailles=[],accs={};
const HAUT=['#cfc3a8','#b9a57f','#8a7a5e','#7d3a2c','#3f5a6b','#5a6a4a','#d8d0be','#a07a45','#6b4a3a','#93a3a0'].map(c=>new T.Color(c)),BAS=['#4a3b2c','#5c4a36','#37342f','#6b5a42','#3b4650','#7a6a50','#4f3328'].map(c=>new T.Color(c));

function charge(m,buf){meta=m;const nC=m.chars.length;
  const aq=new Int16Array(buf,m.animQ,m.frames*NB*4),ap=new Float32Array(buf,m.animP,m.frames*3);
  // clips ajoutés, dérivés des captures : verre, assis avec verre, bouteille en marchant, violon
  const extra={verre:['idle',90,6],assis:['sit',90,6],bouteille:['slouch',18,m.clips.slouch.dur],violon:['groove',62,4],essuie:['idle',49,3.2],rameur:null};
  let n=m.frames;for(const k in m.clips)clips[k]={...m.clips[k]};for(const k in extra){const e=extra[k];if(!e)continue;clips[k]={start:n,n:e[1],dur:e[2],base:e[0]};n+=e[1]}
  lignes=n;larg=nC*NB*3;mats=new Float32Array(larg*lignes*4);
  const D=Array.from({length:NB},Q),pos=Array.from({length:NB},()=>V()),t=V(),M4=new T.Matrix4();
  const arc=(a,b)=>Q().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
  m.chars.forEach((c,ci)=>{const r=c.rest.map(p=>V(...p));const ech=r[0].y/m.hip;c.r=r;
    // repère de la main : direction du bras au repos et axe du pouce
    const ref=s=>{const[a,h]=s?[AVB,MAIN]:[GA,GM];const d=r[h].clone().sub(r[a]).normalize(),z=V(0,0,1).addScaledVector(d,-d.z).normalize();return{d,z,p:V().crossVectors(d,z)}};c.mainD=ref(1);c.mainG=ref(0);
    const ik=(dr,cible,pole,dirMain,haut)=>{const[S,A,B,H]=dr?[14,15,16,17]:[6,7,8,9];const s=pos[A],l1=r[B].distanceTo(r[A]),l2=r[H].distanceTo(r[B]);const v=cible.clone().sub(s);let L=Math.min(v.length(),(l1+l2)*.995);v.setLength(L);const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));const u=v.clone().normalize(),p=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();const co=s.clone().addScaledVector(u,a).addScaledVector(p,h),po=s.clone().add(v);
      const d1=r[B].clone().sub(r[A]).applyQuaternion(D[S]);D[A].copy(arc(d1,co.clone().sub(s)).multiply(D[S]));const d2=r[H].clone().sub(r[B]).applyQuaternion(D[A]);D[B].copy(arc(d2,po.clone().sub(co)).multiply(D[A]));
      const m0=dr?c.mainD:c.mainG;if(dirMain){const f=dirMain.clone().normalize(),z=haut.clone().addScaledVector(f,-haut.dot(f)).normalize();const A0=new T.Matrix4().makeBasis(m0.d,m0.z,V().crossVectors(m0.d,m0.z)),A1=new T.Matrix4().makeBasis(f,z,V().crossVectors(f,z));D[H].setFromRotationMatrix(A1.multiply(A0.invert()))}else D[H].copy(D[B]);
      pos[B].copy(co);pos[H].copy(po)};
    for(const k in clips){const cl=clips[k],b=cl.base?m.clips[cl.base]:cl;for(let f=0;f<cl.n;f++){
      const ph=f/(cl.n-1),g=cl.base?(ph*Math.max(1,Math.round(cl.dur/b.dur))%1)*(b.n-1):f,f0=b.start+Math.floor(g),f1=Math.min(b.start+b.n-1,f0+1),w=g-Math.floor(g);
      for(let j=0;j<NB;j++){const a=(f0*NB+j)*4,e=(f1*NB+j)*4;D[j].set(aq[a],aq[a+1],aq[a+2],aq[a+3]).normalize();if(w>0)D[j].slerp(Q().set(aq[e],aq[e+1],aq[e+2],aq[e+3]).normalize(),w)}
      const fk=()=>{for(let j=0;j<NB;j++){const p=m.parent[j];if(p<0)pos[0].set(ap[f0*3]*(1-w)+ap[f1*3]*w,ap[f0*3+1]*(1-w)+ap[f1*3+1]*w,ap[f0*3+2]*(1-w)+ap[f1*3+2]*w).multiplyScalar(ech);else pos[j].copy(r[j]).sub(r[p]).applyQuaternion(D[p]).add(pos[p])}};fk();
      if(cl.base){const T0=pos[3],H0=pos[TETE];const bouche=H0.clone().add(V(-.035,.035,.19).applyQuaternion(D[TETE])).multiplyScalar(1);
        if(k==='verre'||k==='assis'){const s=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};const q=s(.3,.42,ph)*(1-s(.62,.74,ph)),tr=k==='verre'?1:0;const bas=pos[BRAS].clone().add(k==='verre'?V(.06,-.2,.3):V(.06,-.22,.36));const c1=bouche.clone().add(V(-.07,-.05,.075));const ci=bas.lerp(c1,q);ci.y+=Math.sin(ph*12.56)*.008;ik(1,ci,V(-.75,-.65,-.1),V(.45,.15*q+.05,.9-.55*q).normalize(),V(0,1,-.95*q));
          if(q>0){D[TETE].premultiply(Q().setFromAxisAngle(V(1,0,0),-.32*q))}}
        else if(k==='bouteille'){const ci=pos[BRAS].clone().add(V(.02,-.3,.24+.03*Math.sin(ph*6.283)));ik(1,ci,V(-.7,-.7,-.3),V(.3,-.1,.95),V(0,1,.1))}
        else if(k==='violon'){const ep=pos[GB];const man=ep.clone().add(V(.06,.0,.42));ik(0,man,V(.4,-1,0),V(-.3,.3,.6),V(-1,0,0));const a=Math.sin(ph*6.283*8)*.11;const co=ep.clone().add(V(-.12-a*.7,.02,.24+a*.35));ik(1,co,V(-1,-.35,-.1),V(.7,-.2,.5),V(0,1,0));D[TETE].premultiply(Q().setFromAxisAngle(V(0,0,1),-.25))}
        else if(k==='essuie'){const a=ph*6.283*2;ik(1,V(-.12+Math.cos(a)*.16,1.08*r[0].y/.95,.46+Math.sin(a)*.09),V(-1,-.2,-.3),V(.2,-.3,.9),V(1,0,.2))}
        for(const j of[10,11,12,13,18,19,20,21]){}}
      const o0=(( cl.start+f)*larg+ci*NB*3)*4;for(let j=0;j<NB;j++){M4.makeRotationFromQuaternion(D[j]);const e=M4.elements;t.copy(r[j]).applyQuaternion(D[j]);const x=pos[j].x-t.x,y=pos[j].y-t.y,z=pos[j].z-t.z,o=o0+j*12;mats[o]=e[0];mats[o+1]=e[4];mats[o+2]=e[8];mats[o+3]=x;mats[o+4]=e[1];mats[o+5]=e[5];mats[o+6]=e[9];mats[o+7]=y;mats[o+8]=e[2];mats[o+9]=e[6];mats[o+10]=e[10];mats[o+11]=z}}}
  });
  const tx=new T.DataTexture(mats,larg,lignes,T.RGBAFormat,T.FloatType);tx.needsUpdate=true;return tx}

const PEAU=`attribute vec4 aJ;attribute vec4 aW;attribute float aL;attribute vec4 aC;attribute vec4 iA;attribute vec4 iB;attribute vec4 iF;attribute vec3 iC;attribute vec3 iD;attribute vec3 mA;attribute vec3 mB;uniform sampler2D tO;varying vec3 vT;flat varying float vL;varying float vS;
mat4 osF(float j,float l){ivec2 p=ivec2(int(iF.w)*66+int(j)*3,int(l));vec4 a=texelFetch(tO,p,0),b=texelFetch(tO,p+ivec2(1,0),0),c=texelFetch(tO,p+ivec2(2,0),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 osL(float l){return osF(aJ.x,l)*aW.x+osF(aJ.y,l)*aW.y+osF(aJ.z,l)*aW.z+osF(aJ.w,l)*aW.w;}
mat4 gente(){mat4 s=osL(iF.x)*(1.-iF.z)+osL(iF.y)*iF.z;float c=cos(iA.w),d=sin(iA.w);float cr=cos(iB.x),sr=sin(iB.x),cp=cos(iB.y),sp=sin(iB.y);mat4 r=mat4(c,0.,-d,0.,0.,1.,0.,0.,d,0.,c,0.,iA.xyz,1.)*mat4(cr,sr,0.,0.,-sr,cr,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.)*mat4(1.,0.,0.,0.,0.,cp,sp,0.,0.,-sp,cp,0.,0.,0.,0.,1.);r[0]*=iB.z;r[1]*=iB.z;r[2]*=iB.z;return r*s;}`;
export async function peuple(sc,meta_,buf,image,acc,N,ombres){
  const tO=charge(meta_,buf);
  // planche de textures -> tableau de textures
  const n=meta.layers,cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d',{willReadFrequently:true});const px=new Uint8Array(512*512*4*n);for(let i=0;i<n;i++){g.clearRect(0,0,512,512);g.drawImage(image,i%8*512,Math.floor(i/8)*512,512,512,0,0,512,512);px.set(g.getImageData(0,0,512,512).data,i*512*512*4)}
  const tA=new T.DataArrayTexture(px,512,512,n);tA.colorSpace=T.SRGBColorSpace;tA.wrapS=tA.wrapT=T.RepeatWrapping;tA.minFilter=T.LinearMipmapLinearFilter;tA.magFilter=T.LinearFilter;tA.generateMipmaps=true;tA.anisotropy=4;tA.needsUpdate=true;
  const greffe=(s,prof)=>{s.uniforms.tO={value:tO};s.uniforms.tA={value:tA};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+PEAU).replace('#include <begin_vertex>',`mat4 G=gente();float pk=iB.w,cl=floor(pk/128.)/63.,bo=floor(mod(pk,128.)/2.)/63.,pr=mod(pk,2.);vec3 transformed=(G*vec4(position+(mA*(aJ.x<5.5?bo:pr)+mB*cl)*.16383,1.)).xyz;vT=aC.rgb*aC.rgb*(aC.a>.0055?iD:aC.a>.002?iC:vec3(1.));vS=aC.a;vL=aL;vUv2=uv;`).replace('varying vec3 vT;','varying vec3 vT;varying vec2 vUv2;');
    if(!prof)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','mat4 G0=gente();vec3 objectNormal=normalize(mat3(G0)*normal);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;varying vec2 vUv2;flat varying float vL;varying float vS;uniform sampler2DArray tA;');
    if(prof)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','if(texture(tA,vec3(vUv2,floor(vL+.5))).a<.45)discard;');
    else s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tc=texture(tA,vec3(vUv2,floor(vL+.5)));if(tc.a<.42)discard;diffuseColor.rgb=tc.rgb*vT;').replace('#include <roughnessmap_fragment>','float roughnessFactor=floor(vL+.5)==2.?.42:floor(vL+.5)<5.?.9:.58;')};
  const mt=new T.MeshStandardMaterial({side:T.DoubleSide,envMapIntensity:.8});mt.onBeforeCompile=s=>greffe(s,0);const mp=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});mp.onBeforeCompile=s=>greffe(s,1);
  meta.chars.forEach((c,ci)=>c.lod.forEach((l,li)=>{const b=new T.InstancedBufferGeometry();const A=(n,Ty,o,k,norm)=>b.setAttribute(n,new T.BufferAttribute(new Ty(buf,o,l.nv*k),k,norm));
    const p=new Int16Array(buf,l.pos,l.nv*3),pf=new Float32Array(l.nv*3);for(let i=0;i<pf.length;i++)pf[i]=p[i]/16384;b.setAttribute('position',new T.BufferAttribute(pf,3));A('normal',Int8Array,l.nor,4,true);const u=new Uint16Array(buf,l.uv,l.nv*2);b.setAttribute('uv',new T.Float16BufferAttribute(u,2));b.attributes.uv.array.set(u);A('aC',Uint8Array,l.col,4,true);A('aJ',Uint8Array,l.j,4,false);A('aW',Uint8Array,l.w,4,true);const la=new Uint8Array(buf,l.lay,l.nv*4),lf=new Float32Array(l.nv);for(let i=0;i<l.nv;i++)lf[i]=la[i*4];b.setAttribute('aL',new T.BufferAttribute(lf,1));b.setIndex(new T.BufferAttribute(new Uint16Array(buf,l.idx,l.ni),1));
    if(l.mA)for(const[n,k]of[['mA',l.mA],['mB',l.mB]]){const a=new Int16Array(l.nv*3),i=new Uint16Array(buf,k.i,k.n),d=new Int16Array(buf,k.d,k.n*3);for(let q=0;q<k.n;q++)for(let c=0;c<3;c++)a[i[q]*3+c]=d[q*3+c];b.setAttribute(n,new T.BufferAttribute(a,3,true))}
    const mx=64;for(const[n,k]of[['iA',4],['iB',4],['iF',4],['iC',3],['iD',3]]){const a=new T.InstancedBufferAttribute(new Float32Array(mx*k),k);a.setUsage(T.DynamicDrawUsage);b.setAttribute(n,a)}b.instanceCount=0;const o=new T.Mesh(b,mt);o.customDepthMaterial=mp;o.frustumCulled=false;o.castShadow=ombres&&true;o.receiveShadow=true;o.layers.enable(0);sc.add(o);(mailles[ci]=mailles[ci]||[])[li]={o,b,n:0,mx}}));
  accessoires(sc,acc);distribue(N)}

// ---------- chapeaux et objets tenus ----------
function chapeaux(){const o={};const lathe=(pts,n=22)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
  // rayon de tête = 1 (étiré selon la tête), hauteur en mètres
  const calotte=(h)=>[[.0,h],[.55,h-.004],[.86,h-.028],[1.03,h*.45],[1.08,0]];
  const bord=(f)=>{const n=40,m=7,p=[],u=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=i/n*6.2832,t=j/m;const[r,y]=f(a,t);p.push(Math.sin(a)*r,y,Math.cos(a)*r);u.push(i/n*4,t)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;ix.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
  const joint=(...g)=>{const p=[],n=[];for(const q0 of g){const q=q0.index?q0.toNonIndexed():q0;p.push(...q.attributes.position.array);n.push(...q.attributes.normal.array)}const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('normal',new T.Float32BufferAttribute(n,3));return b};
  // tricorne : trois ailes relevées
  o.tricorne=joint(lathe(calotte(.115)),bord((a,t)=>{const l=Math.pow(Math.abs(Math.cos(1.5*a)),1.1),r=1.04+t*(.55+.75*l);return[r-(1-l)*t*.38,.004+t*t*(.155*(1-l)+.028)]}));
  o.large=joint(lathe(calotte(.12)),bord((a,t)=>[1.04+t*1.15,.004-.02*Math.sin(t*3)+t*t*(.03+.035*Math.sin(a*2+.6)+.02*Math.sin(a*3))]));
  const f=new T.SphereGeometry(1,20,10,0,6.2832,0,1.62);f.scale(1.09,.118,1.07);f.translate(0,-.012,0);const n1=new T.SphereGeometry(.2,8,6);n1.scale(1,.16,1);n1.translate(0,.0,-1.15);const q=new T.ConeGeometry(.3,.2,5,1);q.scale(1,1,.25);q.translate(.08,-.1,-1.2);o.bandana=joint(f,n1,q);
  const b=new T.SphereGeometry(1,18,8,0,6.2832,0,1.5);b.scale(1.1,.135,1.08);const rl=new T.TorusGeometry(1.06,.09,6,20);rl.rotateX(Math.PI/2);rl.scale(1,.18,1);rl.translate(0,.012,0);o.bonnet=joint(b,rl);return o}
const MAX=220;
function accessoires(sc,acc){const add=(n,g,m)=>{const o=new T.InstancedMesh(g,m,MAX);o.count=0;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(o);(accs[n]=accs[n]||[]).push(o)};
  const h=chapeaux(),mh=new T.MeshStandardMaterial({roughness:.9,side:T.DoubleSide,envMapIntensity:.6});for(const k in h){add(k,h[k],mh);accs[k][0].setColorAt(0,new T.Color(1,1,1))}
  const chope=new T.LatheGeometry([[0,0],[.043,0],[.046,.01],[.04,.12],[.035,.12],[.036,.095],[0,.095]].map(p=>new T.Vector2(...p)),14),anse=new T.TorusGeometry(.032,.007,6,12,3.4);anse.rotateZ(-1.7);anse.translate(.045,.06,0);add('chope',chope,new T.MeshStandardMaterial({color:0x8d8a80,metalness:.75,roughness:.42}));add('chope',anse,accs.chope[0].material);const mou=new T.SphereGeometry(.036,10,6,0,6.3,0,1.57);mou.scale(1,.35,1);mou.translate(0,.108,0);add('chope',mou,new T.MeshStandardMaterial({color:0xe9dcc0,roughness:.9}));
  const bt=new T.LatheGeometry([[0,0],[.04,0],[.043,.02],[.043,.13],[.034,.165],[.015,.195],[.013,.26],[.017,.265],[.017,.28],[0,.28]].map(p=>new T.Vector2(...p)),12);add('bouteille',bt,new T.MeshStandardMaterial({color:0x26401f,roughness:.12,metalness:.1}));
  const vi=new T.Shape();vi.moveTo(0,-.17);vi.bezierCurveTo(.13,-.17,.12,-.03,.065,0);vi.bezierCurveTo(.11,.03,.1,.17,0,.17);vi.bezierCurveTo(-.1,.17,-.11,.03,-.065,0);vi.bezierCurveTo(-.12,-.03,-.13,-.17,0,-.17);const vg=new T.ExtrudeGeometry(vi,{depth:.045,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});vg.translate(0,0,-.02);add('violon',vg,new T.MeshStandardMaterial({color:0x7a3514,roughness:.25}));const mg=new T.BoxGeometry(.028,.3,.02);mg.translate(0,.3,.02);add('violon',mg,new T.MeshStandardMaterial({color:0x1b120c,roughness:.4}));const ar=new T.BoxGeometry(.008,.72,.012);add('archet',ar,new T.MeshStandardMaterial({color:0x5b3a1f,roughness:.5}));
  const pr=(n,s,k)=>{s.updateMatrixWorld(true);s.traverse(o=>{if(o.isMesh){add(n,o.geometry.clone().applyMatrix4?o.geometry:o.geometry,o.material);accs[n].at(-1).userData.m=o.matrixWorld.clone().premultiply(new T.Matrix4().makeScale(k,k,k))}})};pr('caisse',acc.wooden_crate_01,.85);const pg=new T.LatheGeometry([[0,0],[.17,0],[.21,.04],[.27,.2],[.29,.21],[.28,.235],[.255,.21],[.2,.06],[0,.05]].map(p=>new T.Vector2(...p)),20);add('panier',pg,new T.MeshStandardMaterial({map:M.chaume.map,normalMap:M.chaume.normalMap,color:0xc9a878,roughness:.95,side:T.DoubleSide}));const fr0=new T.SphereGeometry(.235,14,7,0,6.3,0,1.3);fr0.scale(1,.4,1);fr0.translate(0,.17,0);add('panier',fr0,new T.MeshStandardMaterial({color:0x9c7a2c,roughness:.7}));pr('sabre',acc.wooden_handle_saber,1)}

// ---------- rôles ----------
const noeuds=[[-64,-7],[-40,-8.5],[-20,-7.5],[0,-9],[20,-7.5],[40,-8.5],[64,-7],[0,-19],[0,-31],[0,-42.5],[-11.5,-51.5],[8.2,-52],[-8.5,-60.5],[7.6,-62.5],[6.7,-69],[6.7,-80],[6.7,-85],[6.7,-97],[-26,-53.2],[-40,-53.2],[-67,-53.2],[26,-53.2],[40,-53.2],[67,-53.2],[-55,-85.2],[-32.7,-85.2],[37.5,-85.2],[55,-85.2],[-40,-20],[-40,-47],[40,-20],[40,-47],[-32.7,-59],[-32.7,-79],[37.5,-59],[37.5,-79],[-.7,3],[-.7,42],[-40,3],[-40,32],[42,3],[42,38],[78,-12],[88,-13.5],[102,-14],[-14.8,-61.2],[-78,-10],[-88,-15]];
const liens=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,7],[7,8],[8,9],[9,10],[9,11],[10,12],[11,13],[12,13],[13,14],[14,15],[15,16],[16,17],[10,18],[18,19],[19,20],[11,21],[21,22],[22,23],[16,25],[25,24],[16,26],[26,27],[1,28],[28,29],[29,19],[5,30],[30,31],[31,22],[18,32],[32,33],[33,25],[22,34],[34,35],[35,26],[3,36],[36,37],[1,38],[38,39],[5,40],[40,41],[6,42],[42,43],[43,44],[12,45],[0,46],[46,47]];
const vois=noeuds.map(()=>[]);liens.forEach(([a,b])=>{vois[a].push(b);vois[b].push(a)});
const ASSIS=[0,2,3,5,6,7,8,10,11,12,13,14,15,16,17,19,20,21];const HOMMES=[0,1,2,3,5,10,11,13,14,15,18,19,20],FEMMES=[6,7,8,12,16,17,21],TOUS=[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,0,3,8,14,15,19,20];
const COIF={0:['tricorne','bandana','large',0],1:['tricorne','large'],2:['bandana',0],3:['bandana','bonnet',0],4:['tricorne'],5:['bandana','bonnet',0],6:[0],7:[0],8:['tricorne','large','bandana'],9:[0],10:['bandana',0],11:['large',0],12:[0],13:['bonnet','tricorne','bandana'],14:['bandana','tricorne',0],15:['large','bonnet',0],16:[0],17:['tricorne','large',0],18:['tricorne'],19:['bandana','bonnet',0],20:[0],21:[0]};
function qui(c,x,z,yaw,o={}){const g={c,x,z,y:0,yaw,yaw0:yaw,roulis:0,tang:0,e:entre(.96,1.04),t:R()*20,clip:'idle',de:null,mel:1,dv:entre(.92,1.08),haut:choix(HAUT),bas:choix(BAS),coif:choix(COIF[c]),ccol:null,ivre:0,s:R()*99,parle:0,...o};g.ccol=new T.Color(g.coif==='bandana'?choix(['#8a2420','#2f4a63','#b8862f','#3f5535','#6b2a4a']):g.coif==='bonnet'?choix(['#7a2a22','#3b4c5c','#5a5a3a']):choix(['#241c17','#3b2a1d','#1c1a1c','#4a3622']));g.y=o.y??sol(x,z,60);if(o.y!==undefined)g.y=o.y;gens.push(g);return g}
function marcheur(ivre,c=choix(TOUS)){const a=R()<.62?choix([1,2,3,3,4,5,7,7,8,8,9,9,10,11,12,13,14,18,21]):Math.floor(R()*noeuds.length),b=choix(vois[a]),t=R();const g=qui(c,noeuds[a][0]*(1-t)+noeuds[b][0]*t,noeuds[a][1]*(1-t)+noeuds[b][1]*t,0,{role:'marche',de_:a,vers:b,lat:entre(-1.1,1.1),v:ivre?entre(.55,.85):entre(1.0,1.45),ivre:ivre?entre(.5,1):R()<.35?.2:0,clip:ivre?'slouch':'walk',fin:0});if(ivre&&R()<.65){g.tient='bouteille';g.clip='bouteille'}g.base=g.clip;return g}
function groupe(x,z,n,r,poses_,o={}){const a=R()*6.28;for(let i=0;i<n;i++){const t=a+i/n*6.283+entre(-.2,.2),X=x+Math.sin(t)*r,Z=z+Math.cos(t)*r;const v=qui(choix(o.qui||TOUS),X,Z,t+Math.PI+entre(-.25,.25),{role:'groupe',poses:poses_,clip:choix(poses_),fin:entre(2,9),ivre:R()<.5?.4:0,y:o.y});if(v.clip==='verre')v.tient='chope'}}
function distribue(N){const f=N/120,k=x=>Math.max(1,Math.round(x*f));
  const bav=['gest','talk','laugh','verre','verre','look'];
  // taverne : tavernier, serveuse, clients
  const B=taverne.bar;qui(9,B.x,B.z,Math.PI/2,{role:'fixe',clip:'essuie',nom:'tavernier',y:taverne.y});
  let i=0;for(const t of taverne.tables)for(const s of t.sieges)if((i++*.37)%1<Math.min(.95,f))qui(choix(ASSIS),s[0],s[1],s[2],{role:'assis',clip:'assis',tient:'chope',y:taverne.y-.03,ivre:.4});
  qui(6,B.x+5,B.z-.8,0,{role:'ronde',ronde:[[B.x+2.6,B.z-1.6],[B.x+5.2,B.z+.3],[B.x+8.2,B.z+.2],[B.x+5,B.z-.4],[B.x+2.4,B.z+1.2]],k:0,v:.9,clip:'walk',base:'walk',tient:'chope',y:taverne.y});
  // terrasses
  for(const[x,z,r,y]of tables){for(const s of[-1,1])for(const l of[-.85,.0,.85])if(R()<.72*Math.min(1,f+.15)){const c=Math.cos(r),n=Math.sin(r),lx=s*.98;qui(choix(ASSIS),x+lx*c+l*n,z-lx*n+l*c,r-s*Math.PI/2,{role:'assis',clip:R()<.85?'assis':'sit',y:y+.02,ivre:.5});if(gens.at(-1).clip==='assis')gens.at(-1).tient='chope'}}
  // musique et danse
  qui(13,-5.6,-49.2,-.4,{role:'fixe',clip:'violon',tient:'violon',nom:'violoneux'});for(let j=0;j<k(5);j++)qui(choix([6,12,0,3,5,8,10]),-8.6+entre(-1.9,1.9),-51.8+entre(-1.5,1.5),R()*6,{role:'danse',clip:R()<.6?'dance':'groove',ivre:.6});for(let j=0;j<k(5);j++){const t=2.2+j*.42;const X=-8+Math.cos(t)*4.4*-1,Z=-52+Math.sin(t)*3.6-6.5*0;const x=-12.6+j*1.15,z=-47.6;qui(choix(TOUS),x,z,Math.atan2(-8-x,-51.6-z),{role:'groupe',poses:['clap','clap','cheer','verre','laugh'],clip:'clap',fin:entre(2,7)})}
  // conversations
  for(const[x,z,n,r]of[[-24,-9.4,3,.75],[9.5,-12.3,2,.6],[47,-10.4,3,.8],[2.6,-24.6,2,.55],[-2.6,-37.6,2,.55],[4.6,-47.8,3,.75],[-22.6,-51.4,2,.55],[31,-51.6,3,.75],[9.1,-75,2,.55],[-20,-86.6,2,.6],[25,-83.6,3,.7],[-54,-54.9,2,.6],[-61,-9.6,3,.75],[-1.9,8.5,2,.55],[55,-54.9,2,.55]])if(R()<f+.1)groupe(x,z,n,r,bav);
  // rixe
  qui(2,20.6,-9.9,Math.PI/2,{role:'rixe',clip:'fight',autre:1,ph:0});const g=gens.at(-1);const h=qui(5,22.0,-9.9,-Math.PI/2,{role:'rixe2',clip:'fight'});g.face=h;for(let j=0;j<k(6);j++){const t=j/6*6.283+.5;qui(choix(HOMMES),21.3+Math.cos(t)*2.7,-9.9+Math.sin(t)*2.1,Math.atan2(-Math.cos(t),-Math.sin(t)),{role:'groupe',poses:['cheer','clap','laugh','cheer','verre'],clip:'cheer',fin:entre(1,6),ivre:.4})}
  // dormeurs et adossés
  for(const[x,z,r]of[[-17.6,-4.6,.6],[56,-3.8,2.5],[-37.2,-41,1.4],[37.2,-34.5,.2],[-12.2,-66,2]])if(R()<f+.2)qui(choix(HOMMES),x,z,r,{role:'dort',clip:'sleep',ivre:1});
  // matelots au travail
  for(let j=0;j<k(5);j++)qui(choix([10,3,2,13]),-.7,20+j*3,0,{role:'ronde',ronde:choix([[[-.2,40],[-.4,3],[10,-12],[-1.4,3]],[[-40,30],[-40.4,3],[-28,-13],[-39.6,3]],[[42,36],[41.5,3],[30,-11],[42.5,3]]]),k:Math.floor(R()*4),v:1.1,clip:'carry',base:'carry',tient:'caisse',lat:0});
  for(let j=0;j<k(3);j++)marcheur(0,choix([7,12,6]));for(let j=0;j<k(3);j++){const m=gens.at(-1-j);m.clip=m.base='headload';m.tient='panier'}
  // marchandes derrière les étals
  for(const[x,z,r]of[[13.7,-60.5,-1.57],[13.7,-56.2,-1.5],[11.7,-45.7,3.05],[-10.1,-45.5,3.2],[15.5,-8.7,-1.5]])qui(choix([7,7,12,1]),x,z,r,{role:'groupe',poses:['gest','talk','look','idle','wave'],clip:'gest',fin:3,nom:'marchand'});
  // équipage à bord
  const e=[[-2.6,3.4,1],[2.4,2.6,3],[-1.4,-7,0],[1.8,-9.5,4],[1.6,9.5,13],[0,-15.5,8]];for(const[x,z,c]of e){const y=pontY(x,z);qui(c,pont.x+x,pont.z+z,R()*6,{role:'groupe',poses:['look','idle','verre','talk','gest'],clip:'look',fin:4,y})}
  // plage
  for(const t of[.5,2.4,4.2])for(const l of[-.45,.45])if(R()<f){const x=-93+Math.cos(t)*2.1-Math.sin(t)*l,z=-9+Math.sin(t)*2.1+Math.cos(t)*l;qui(choix([0,3,5,10,13]),x,z,Math.atan2(-93-x,-9-z),{role:'assis',clip:'assis',tient:'chope',y:relief(x,z)-.02,ivre:.7})}
  qui(4,99,-11,-1.2,{role:'groupe',poses:['look','idle'],clip:'look',fin:3});
  const reste=Math.max(6,N-gens.length);for(let j=0;j<reste;j++)marcheur(R()<.55);
  // sabre à la ceinture pour quelques-uns
}
function pontY(x,z){const h=pont.g;const i=Math.floor((x-h.x0)/h.c),j=Math.floor((z-h.z0)/h.c);let m=99;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const v=h.d[(j+a)*h.w+i+b]/20;if(v>2&&v<m)m=v}return m}

const jouer=(g,c)=>{if(g.clip===c||!clips[c])return;g.avant=[g.clip,g.t];g.clip=c;g.t=0;g.mel=0};
const tourne=(g,a,v)=>{let d=(a-g.yaw+Math.PI)%(2*Math.PI);if(d<0)d+=2*Math.PI;d-=Math.PI;g.yaw+=Math.max(-v,Math.min(v,d));return Math.abs(d)};
export function anime(dt,jo){ // jo : position du joueur
  for(const g of gens){g.t+=dt*g.dv;if(g.mel<1)g.mel=Math.min(1,g.mel+dt*3.5);const dx=jo.x-g.x,dz=jo.z-g.z,d2=dx*dx+dz*dz;
    if(g.parle>0){g.parle-=dt;tourne(g,Math.atan2(dx,dz),dt*3.5);if(g.parle<=0){if(g.role==='marche'||g.role==='ronde')jouer(g,g.base);else if(g.role==='groupe')g.fin=0;else if(g.role==='danse')jouer(g,'dance')}continue}
    switch(g.role){
      case'marche':case'ronde':{
        if(g.etat==='tombe'){if(g.t>1.7&&g.clip==='fall'&&g.t>g.repos){jouer(g,'getup')}else if(g.clip==='getup'&&g.t>2.1){g.etat=null;jouer(g,g.base)}break}
        if(g.etat==='pause'){g.fin-=dt;if(g.fin<0){g.etat=null;jouer(g,g.base)}break}
        let tx,tz;if(g.role==='marche'){const a=noeuds[g.de_],b=noeuds[g.vers],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,l=g.lat*(L>6?1:.4);tx=b[0]+nx*l;tz=b[1]+nz*l}else{const p=g.ronde[g.k];tx=p[0];tz=p[1]}
        const ex=tx-g.x,ez=tz-g.z,D=Math.hypot(ex,ez);if(D<.7){if(g.role==='marche'){const p=g.vers;let c=vois[p].filter(n=>n!==g.de_);if(!c.length)c=vois[p];g.de_=p;g.vers=choix(c);if(p!==45&&R()<.12+g.ivre*.2){g.etat='pause';g.fin=entre(2,6);jouer(g,g.tient==='bouteille'?'verre':choix(['look','laugh','wave','idle','gest']))}}else{g.k=(g.k+1)%g.ronde.length;if(R()<.4&&!/carry/.test(g.base)){g.etat='pause';g.fin=entre(1.5,4);jouer(g,'gest')}}break}
        let a=Math.atan2(ex,ez);if(g.ivre>.3)a+=Math.sin(g.t*1.05+g.s)*.55*g.ivre+Math.sin(g.t*.43+g.s*2)*.4*g.ivre;
        if(d2<1.7&&jo.y<g.y+2){const c=Math.atan2(-dx,-dz);let q=(c-a+Math.PI*3)%(Math.PI*2)-Math.PI;a+=q*.65;if(d2<.45){break}}
        tourne(g,a,dt*(g.ivre>.3?1.9:3.2));const v=g.v*(g.ivre>.3?1+.25*Math.sin(g.t*1.7+g.s):1);g.x+=Math.sin(g.yaw)*v*dt;g.z+=Math.cos(g.yaw)*v*dt;const y=g.role==='ronde'&&g.y===taverne.y?g.y:sol(g.x,g.z,g.y+.3,.5);g.y+=(y-g.y)*Math.min(1,dt*9);g.roulis=g.ivre>.3?Math.sin(g.t*1.05+g.s)*.11*g.ivre:0;g.tang=g.ivre>.3?.06*Math.sin(g.t*.8+g.s):0;
        if(g.ivre>.6&&R()<dt*.012&&d2>9){g.etat='tombe';g.repos=entre(5,11);g.roulis=0;g.tang=0;jouer(g,'fall')}break}
      case'groupe':g.fin-=dt;if(g.fin<0){g.fin=entre(3,9);const c=choix(g.poses);jouer(g,c);g.tient=c==='verre'?'chope':g.tient==='chope'?null:g.tient}if(g.ivre)g.roulis=Math.sin(g.t*.9+g.s)*.05*g.ivre;break;
      case'danse':g.yaw+=dt*(.5+.5*Math.sin(g.s))*(g.s%2<1?1:-1);g.x+=Math.cos(U.t.value*.6+g.s)*.25*dt;g.z+=Math.sin(U.t.value*.6+g.s)*.25*dt;break;
      case'rixe':{const h=g.face;g.ph-=dt;if(g.ph<0){const a=R()<.5?g:h,b=a===g?h:g;jouer(a,'punch');b.att=.35;b.tomb=R()<.22;g.ph=b.tomb?9:entre(1.8,3.2)}for(const q of[g,h]){if(q.att>0){q.att-=dt;if(q.att<=0)jouer(q,q.tomb?'fall':'hit')}else if(q.clip==='hit'&&q.t>.75)jouer(q,'fight');else if(q.clip==='punch'&&q.t>1.5)jouer(q,g.ph>4?'cheer':'fight');else if(q.clip==='fall'&&g.ph<3.2)jouer(q,'getup');else if(q.clip==='getup'&&q.t>2.1){jouer(q,'fight')}else if(q.clip==='cheer'&&g.ph<2)jouer(q,'fight')}break}
    }}
  dessine(jo)}
const UNE=new Set(['fall','getup','punch','hit','stumble','bow']);
const cadre=(c,t)=>{const k=clips[c];let f=t/k.dur;f=UNE.has(c)?Math.min(f,1):f%1;return f*(k.n-1)+k.start};
const fr=new T.Frustum(),pm=new T.Matrix4(),sp=new T.Sphere(),gm=new T.Matrix4(),om=new T.Matrix4(),l0=new T.Matrix4(),eu=new T.Euler(),tq=Q(),tv=V(),un=V(1,1,1);
export let reglage={pres:16,loin:140,ombre:30};
function osM(g,f,j,out){const o=((Math.round(f)*larg)+g.c*NB*3+j*3)*4,m=mats;out.set(m[o],m[o+1],m[o+2],m[o+3],m[o+4],m[o+5],m[o+6],m[o+7],m[o+8],m[o+9],m[o+10],m[o+11],0,0,0,1);return out}
const cpt={},PARLE=new Set(['gest','talk','laugh','cheer','wave']);
// prise de la main droite, bouche et paupières, rangées dans un seul nombre
function mine(g){const t=g.t+g.s,pr=g.tient==='chope'||g.tient==='bouteille'||g.tient==='violon'||g.clip==='fight'||g.clip==='punch'?1:0;let b=0;if(g.parle>0||PARLE.has(g.clip)){const f=g.clip==='laugh'||g.clip==='cheer'?1:.8;b=Math.max(0,Math.sin(t*9.7)*.5+Math.sin(t*15.3+1)*.35+Math.sin(t*3.1)*.35+.12)*f}if(g.role==='dort')b=.3+.25*Math.sin(t*1.3);const p=2.6+(g.s%1)*2.4,q=t%p;let c=q<.16?1-Math.abs(q/.08-1):0;if(g.role==='dort'||g.etat==='tombe'&&g.clip==='fall')c=1;else if(g.ivre>.35)c=Math.max(c,.32);return pr+2*Math.round(Math.min(1,b)*63)+128*Math.round(c*63)}
function dessine(jo){const cam=jo.cam;pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);for(const m of mailles)for(const l of m)l.n=0;for(const k in accs)cpt[k]=0;
  for(const g of gens){const dx=g.x-jo.x,dz=g.z-jo.z,d=Math.sqrt(dx*dx+dz*dz);g.d=d;g.vu=false;if(d>reglage.loin)continue;sp.center.set(g.x,g.y+.9,g.z);sp.radius=1.3;const v=fr.intersectsSphere(sp);if(!v&&d>reglage.ombre*.6)continue;g.vu=v;let L=mailles[g.c][d<reglage.pres&&v?0:1];if(L.n>=L.mx)L=mailles[g.c][1];if(L.n>=L.mx)continue;const i=L.n++,A=L.b.attributes;
    const f=cadre(g.clip,g.t);let f0=Math.floor(f),f1=Math.min(f0+1,clips[g.clip].start+clips[g.clip].n-1),w=f-f0;if(g.mel<1&&g.avant){f0=Math.round(cadre(g.avant[0],g.avant[1]));f1=Math.round(f);w=g.mel*g.mel*(3-2*g.mel)}
    A.iA.setXYZW(i,g.x,g.y,g.z,g.yaw);A.iB.setXYZW(i,g.roulis,g.tang,g.e,mine(g));A.iF.setXYZW(i,f0,f1,w,g.c);A.iC.setXYZ(i,g.haut.r,g.haut.g,g.haut.b);A.iD.setXYZ(i,g.bas.r,g.bas.g,g.bas.b);
    if(d>75)continue;const ff=w>.5?f1:f0;
    eu.set(g.tang,0,g.roulis);gm.makeRotationFromEuler(eu);gm.premultiply(l0.makeRotationY(g.yaw));gm.scale(tv.set(g.e,g.e,g.e));gm.setPosition(g.x,g.y,g.z);const c=meta.chars[g.c];
    if(g.coif){const h=c.head,o=accs[g.coif][0],n=cpt[g.coif];if(n<MAX){osM(g,ff,TETE,om).premultiply(gm);const bz=g.coif==='bandana'||g.coif==='bonnet';l0.makeRotationX(bz?-.16:-.1);l0.scale(tv.set(h[3]*1.12+.012,1.05,h[4]*1.06+.01));l0.setPosition(h[0],h[1]-(bz?.092:.078),h[2]-.006);om.multiply(l0);o.setMatrixAt(n,om);o.setColorAt(n,g.ccol);cpt[g.coif]=n+1}}
    if(g.tient&&d<45){const k=g.tient,n=cpt[k];if(n<MAX){
      if(k==='chope'||k==='bouteille'){const m=c.mainD;osM(g,ff,MAIN,om).premultiply(gm);const x=m.d,y=m.z,z=V().crossVectors(x,y);l0.makeBasis(x.clone(),y.clone(),z);tv.copy(c.r[MAIN]).addScaledVector(m.d,.085).addScaledVector(m.p,-.045).addScaledVector(m.z,k==='chope'?-.05:-.08);l0.setPosition(tv);om.multiply(l0);pose1(k,n)}
      else if(k==='caisse'){osM(g,ff,MAIN,om).premultiply(gm);const a=V(...c.rest[MAIN]).applyMatrix4(om);osM(g,ff,GM,om).premultiply(gm);const b=V(...c.rest[GM]).applyMatrix4(om);a.add(b).multiplyScalar(.5);om.makeRotationY(g.yaw).setPosition(a.x+Math.sin(g.yaw)*.13,a.y-.08,a.z+Math.cos(g.yaw)*.13);pose1(k,n)}
      else if(k==='panier'){osM(g,ff,TETE,om).premultiply(gm);const a=V(0,c.head[1]+.03,c.head[2]).applyMatrix4(om);om.makeRotationY(g.yaw).setPosition(a);pose1(k,n)}
      else if(k==='violon'){osM(g,ff,GM,om).premultiply(gm);const a=V(...c.rest[GM]).applyMatrix4(om);osM(g,ff,GB,om).premultiply(gm);const b=V(...c.rest[GB]).applyMatrix4(om);b.y+=.06;const u=a.clone().sub(b).normalize(),p=V(0,1,0).addScaledVector(u,-u.y).normalize();om.makeBasis(u.clone().cross(p),u,p).setPosition(b.clone().addScaledVector(u,.14));pose1(k,n);osM(g,ff,MAIN,om).premultiply(gm);const h=V(...c.rest[MAIN]).applyMatrix4(om),q=b.clone().addScaledVector(u,.3).add(V(0,.07,0)),w2=q.sub(h).normalize();tq.setFromUnitVectors(V(0,1,0),w2);om.compose(h.addScaledVector(w2,.3),tq,un);pose1('archet',cpt.archet)}}}}
  for(const m of mailles)for(const l of m){l.b.instanceCount=l.n;l.o.visible=l.n>0;if(l.n)for(const k of['iA','iB','iF','iC','iD'])l.b.attributes[k].needsUpdate=true}
  for(const k in accs)for(const o of accs[k]){o.count=cpt[k];o.visible=cpt[k]>0;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}
const mt2=new T.Matrix4();function pose1(k,n){for(const o of accs[k])o.setMatrixAt(n,o.userData.m?mt2.multiplyMatrices(om,o.userData.m):om);cpt[k]=n+1}

// ---------- répliques ----------
export const mots={ivre:['Hic… le quai bouge, ou c’est moi ?','J’ai coulé trois galions, moi. Trois ! Ou deux…','T’aurais pas une pièce ? Pour ma pauvre mère… et pour du rhum.','C’est pas moi qui penche, c’est l’île.','Chut… j’ai caché le trésor. J’ai oublié où.','Encore un godet et j’épouse la serveuse.','Le capitaine m’a dit : « bois pas ». J’ai pas bien entendu.','Ma jambe de bois ? Je l’ai pariée. Et perdue.'],
 sobre:['Garde ta bourse au chaud, l’ami. Ici, tout se vole.','On lève l’ancre à la marée. S’il reste un équipage debout.','Le gouverneur ferme les yeux, tant qu’on lui verse sa part.','Tu cherches un embarquement ? Va voir à bord du grand navire.','La meilleure vue de l’île, c’est là-haut, au fort.','On a vu des voiles espagnoles au large, hier soir.','Belle soirée pour ne rien faire d’honnête.','Si tu veux boire, c’est au Kraken Ivre, sur la place.'],
 tavernier:['Un rhum ? Il est coupé à l’eau. Un tout petit peu.','Pose ta lame dehors et bois tranquille.','La casse, tu la paies. Le rhum aussi.'],marchand:['Citrons, bananes ! Bon contre le scorbut !','Tout est tombé d’un navire espagnol. Tombé tout seul.','Regarde avec les yeux, pas avec les doigts.'],violoneux:['Une pièce, et je joue plus vite. Deux, et je m’arrête.'],
 dort:['Zzz… à l’abordage… zzz…','Grmbl… laisse-moi mourir ici…'],rixe:['Recule, étranger, ou tu prends le suivant !']};
export function replique(g){return choix(g.nom&&mots[g.nom]||(g.role==='dort'?mots.dort:/rixe/.test(g.role)?mots.rixe:g.ivre>.35?mots.ivre:mots.sobre))}
export function interpelle(g){if(/dort|rixe|fixe|assis/.test(g.role)||g.etat==='tombe')return;g.parle=4;jouer(g,g.tient==='chope'||g.tient==='bouteille'?'verre':/caisse|panier/.test(g.tient||'')?g.clip:'gest')}
