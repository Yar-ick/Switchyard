/* A bolted control pedestal attached to the cart, not to the camera. Coordinates
   are also used by the CPU renderer and shared raycaster. */
window.createSwitchyardCab=function(T,cart,stationaryMat){
 const face=new T.Group();face.rotation.x=-.75;face.position.set(0,-.76,-1.63);face.scale.setScalar(.85);cart.add(face);
 const targets=[],brass=0xc7985d,dark=0x202c31,cream=0xffecd0, graphite=0x151f23;
 function shape(parent,g,c,x=0,y=0,z=0,basic=false){const m=new T.Mesh(g,stationaryMat(c,basic));m.position.set(x,y,z);parent.add(m);return m}
 const slab=(par,w,h,d,c,x,y,z)=>shape(par,new T.BoxGeometry(w,h,d),c,x,y,z);
 const disk=(par,r,d,c,x,y,z,basic=false)=>{const a=shape(par,new T.CylinderGeometry(r,r,d,20),c,x,y,z,basic);a.rotation.x=Math.PI/2;return a};
 const surface=document.createElement('canvas');surface.width=1024;surface.height=410;
 const sw=2.40,sh=.96,tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(sw,sh),new T.MeshBasicMaterial({map:tex}));panel.position.z=.013;panel.userData.cpuLayer=6;face.add(panel);
 slab(face,sw+.11,sh+.10,.10,0x243b42,0,0,-.053);slab(face,sw+.20,sh+.17,.074,brass,0,0,-.097);slab(face,sw+.26,sh+.22,.15,0x253940,0,0,-.17);
 for(let x of [-1.12,1.12])for(let y of [-.40,.40]){disk(face,.025,.02,brass,x,y,.025);slab(face,.025,.006,.003,0x725440,x,y,.036)}
 // Fully skinned gondola: load floor, closed nose/tail, side mouldings and a
 // cushioned rear seat. No roof or rear HUD plate obscures the 360° sightline.
 const shellColor=0x284c56,deep=0x18272c,lining=0x293d43,gold=0xaa7853;
 slab(cart,2.38,.22,3.55,deep,0,-1.34,-.22);
 slab(cart,2.25,.04,3.43,0x354c4e,0,-1.21,-.22);
 slab(cart,2.22,.55,.13,shellColor,0,-.96,-2.015);
 slab(cart,2.38,.88,.15,shellColor,0,-.92,1.58);
 slab(cart,2.20,.69,.095,lining,0,-.81,1.475);
 slab(cart,2.17,.102,.41,0x25383d,0,-.83,1.50);
 slab(cart,2.17,.18,.40,0x213237,0,-1.08,1.13);
 slab(cart,2.23,.043,.095,gold,0,-.467,1.58);
 for(let i=0;i<9;i++){
   slab(cart,2.02,.024,.021,0x4e5e5e,0,-1.18,-1.76+i*.335);
   if(i<5)slab(cart,.017,.32,.021,0x3c5156,(i-2)*.395,-.73,1.418);
 }
 for(let d of [-1,1]){
  slab(cart,.145,.70,3.47,shellColor,d*1.14,-1.03,-.21);
  slab(cart,.074,.524,3.25,lining,d*1.062,-.975,-.21);
  slab(cart,.033,.089,3.29,gold,d*1.214,-.82,-.21);
  const rail=shape(cart,new T.CylinderGeometry(.040,.040,3.41,12),brass,d*1.14,-.673,-.21);rail.rotation.x=Math.PI/2;
  for(const z of [-1.22,.92]){
   const housing=slab(cart,.34,.28,.46,deep,d*.965,-1.39,z);housing.rotation.z=d*.075;
   for(let j=0;j<2;j++){const wheel=shape(cart,new T.CylinderGeometry(.113,.113,.17,12),0x526265,d*.94,-1.54,z+(j-.5)*.24);wheel.rotation.z=Math.PI/2}
  }
 }
 disk(face,.189,.045,0x566064,-.68,0,.026);disk(face,.145,.06,0x0d1d25,-.68,0,.047);
 const lever=new T.Group();lever.position.set(-.68,0,.085);face.add(lever);
 disk(lever,.077,.055,0x1d343c,0,0,.018);
 const shaft=shape(lever,new T.CylinderGeometry(.029,.042,.22,10),0xa7bab6,0,0,.127);shaft.rotation.x=Math.PI/2;
 const knob=shape(lever,new T.SphereGeometry(.11,20,13),0xd97a3a,0,0,.245);knob.scale.set(1.0,.90,.92);
 const inlay=shape(lever,new T.SphereGeometry(.055,8,6),0xfcb366,0,.009,.326);inlay.scale.set(.86,.61,.27);
 function proxy(par,w,h,d,x,y,z,kind){let o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));o.position.set(x,y,z);o.userData.kind=kind;par.add(o);targets.push(o)}
 proxy(lever,.34,.31,.36,0,0,.19,'lever');
 const switches={},centers={reset:-.13,audio:.30,video:.73};for(const [id,x] of Object.entries(centers)){disk(face,.119,.029,brass,x,.018,.025);const cap=disk(face,.101,.054,id==='reset'?0xb55041:id==='audio'?0x4ea080:0x467789,x,.018,.062,true);cap.material=cap.material.clone();switches[id]=cap;const mark=new T.Group();mark.position.set(x,.018,.095);face.add(mark);mark.userData.cap=cap;const seg=(x,y,w,h,ang=0)=>{const a=slab(mark,w,h,.006,0xffddb4,x,y,0);a.rotation.z=ang;a.userData.cpuLayer=8};if(id==='reset'){seg(.01,0,.098,.013);seg(-.033,.018,.044,.014,Math.PI*.24);seg(-.033,-.018,.044,.014,-Math.PI*.24)}else if(id==='audio'){seg(-.033,0,.025,.038);seg(-.007,.014,.042,.012,Math.PI*.22);seg(-.007,-.014,.042,.012,-Math.PI*.22);seg(.016,0,.014,.057);seg(.043,0,.011,.036)}else{seg(-.026,0,.012,.075);seg(.001,.018,.064,.012,-Math.PI*.20);seg(.001,-.018,.064,.012,Math.PI*.20)}proxy(face,.38,.32,.16,x,.004,.064,id)}
 face.traverse(o=>{if(o.isMesh&&o!==panel&&o.position.z>=.025)o.userData.cpuLayer=7});lever.traverse(o=>{if(o.isMesh)o.userData.cpuLayer=8});
 const c=surface.getContext('2d');const fromX=x=>(x/sw+.5)*1024,fromY=y=>(.5-y/sh)*410;
 function glyph(str,x,y,size,color='#ffecd0',bold=true){c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(str,fromX(x),fromY(y))}
 let old='',leanX=0,leanY=0;
 function set(d,dt){
  const n=1-Math.exp(-dt*20);leanX+=(d.stickX-leanX)*n;leanY+=(d.stickY-leanY)*n;lever.rotation.y=leanX*.83;lever.rotation.x=leanY*.83;
  for(const [id,cap] of Object.entries(switches))cap.position.z=d.pressed===id?.034:.062;face.children.forEach(o=>{if(o.userData.cap)o.position.z=o.userData.cap.position.z+.034});
  switches.audio.material.color.setHex(d.muted?0x46584e:0x5cbd93);switches.video.material.color.setHex(d.video?(d.playing?0xffba70:0x41bdb4):0x395b65);
  const key=[d.mode,d.speed,d.muted,d.video,d.playing].join('/');if(key===old)return;old=key;
  let bg=c.createLinearGradient(0,0,1024,410);bg.addColorStop(0,'#1a282c');bg.addColorStop(1,'#31494e');c.fillStyle=bg;c.fillRect(0,0,1024,410);c.strokeStyle='#6b8584';c.lineWidth=4;c.strokeRect(14,14,996,382);
  c.fillStyle='#122327';c.fillRect(386,30,570,83);c.strokeStyle='#556c69';c.lineWidth=2;c.strokeRect(386,30,570,83);
  glyph('SWITCHYARD    /    CAB 01',-.62,.353,20,'#a9bdb4');glyph(d.mode, .25,.303,22,'#acddcb');glyph(String(d.speed).padStart(2,'0')+' км/ч',.92,.303,20,'#f8cd92');
  glyph('↑',-.68,.225,26);glyph('↓',-.68,-.236,26);glyph('←',-.973,0,28);glyph('→',-.39,0,28);
   glyph('НА СТАРТ',-.13,-.171,18);glyph(d.muted?'ЗВУК ×':'ЗВУК',.30,-.171,18);glyph(d.playing?'ПАУЗА':'ВИДЕО',.73,-.171,18);
  c.fillStyle='#ac794b';c.fillRect(100,fromY(-.33),830,2);glyph('ДЖОЙСТИК: ПОТЯНИТЕ   /   ОБЗОР: ДВИГАЙТЕ МЫШЬЮ',0,-.392,15,'#d7c6a9');tex.needsUpdate=true
 }
 return {targets,set}
};
