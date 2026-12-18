/* Switchyard pavilion. All park geometry and exhibit signage are original. */
window.createPark=function(host){
 const T=window.THREE;if(!T)throw Error('Three.js unavailable');
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);const amber=0xc27848,mint=0x298f85,ivory=0xffdba8;
 let renderer;try {renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})} catch(e) {renderer=createRailCanvas(T)};renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;host.appendChild(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x223541);scene.fog=new T.FogExp2(0x223541,.009);
 const cart=new T.Group();cart.name='cart';scene.add(cart);const cam=new T.PerspectiveCamera(67,1,.08,570);cart.add(cam);scene.add(new T.HemisphereLight(0xf6d8b8,0x648f9c,1.30));const sun=new T.DirectionalLight(0xf4cb99,1.8);sun.position.set(-80,72,40);scene.add(sun);const fill=new T.DirectionalLight(0x6bb2cd,.85);fill.position.set(82,40,-96);scene.add(fill);
 const materials=new Map();function mat(color,glow=false){let key=color+':'+glow;if(!materials.has(key))materials.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.24}));return materials.get(key)}
 const unit=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,7),batch=new Map, dummy=new T.Object3D();
 function instance(geom,material,p,s,q){const key=geom.uuid+'/'+material.uuid;if(!batch.has(key))batch.set(key,{geom,material,trans:[]});dummy.position.copy(p);dummy.scale.copy(s);dummy.quaternion.copy(q||new T.Quaternion());dummy.updateMatrix();batch.get(key).trans.push(dummy.matrix.clone())}
 const box=(x,y,z,w,h,d,c,lit=false)=>instance(unit,mat(c,lit),V(x,y,z),V(w,h,d));
 function beam(a,b,r,c,lit=false,square=false){const dir=b.clone().sub(a);if(dir.length()<.001)return;const q=new T.Quaternion().setFromUnitVectors(Y,dir.clone().normalize());instance(square?unit:cylinder,mat(c,lit),a.clone().lerp(b,.5),V(square?r*2:r,dir.length(),square?r*2:r),q)}
 function add(g,m){let o=new T.Mesh(g,m);scene.add(o);return o}
 function pathTube(pts,r,c,seg=160,glow=false){const path=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(path,seg,r,7,false);return add(g,mat(c,glow))}
 const coords={a:[[0,4.6,51],[0,4.6,40],[0,4.6,29],[-4,4.7,19],[-21,9,7],[-42,20,-7],[-58,24,-29],[-65,8,-51],[-57,5,-69],[-47,5,-76],[-37,5,-83],[-31,11,-99],[-47,21,-118],[-65,11,-108],[-81,7,-90],[-87,7,-78],[-93,7,-66],[-99,11,-45],[-87,17,-23],[-81,9,-7],[-81,5,4],[-81,5,14],[-81,5,26]],b:[[0,4.6,51],[0,4.6,40],[0,4.6,29],[4,4.7,19],[15,11,8],[28,22,-9],[40,18,-28],[43,6,-50],[41,5,-66],[41,5,-77],[41,5,-88],[49,8,-106],[66,21,-119],[81,13,-100],[92,7,-78],[92,7,-65],[92,7,-52],[88,9,-40]]};
 const lines={};
 function side(tan){return tan.clone().cross(Y).normalize()}
 // Two independent 360-degree vertical helices. A lateral offset separates their
 // low entry and exit, leaving room for the entire width of the wagon under gravity.
 function loopRoute(k){
  const ksign=k==='a'?-1:1,base=V(ksign*15,7.3,1),forward=V(ksign*.45,0,-.893).normalize();
  const axis=side(forward),radius=k==='a'?8.85:9.35,shift=ksign*5.25;
  const pts=coords[k].slice(0,4).map(p=>V(...p)),first=pts.length;
  for(let i=0;i<=30;i++){const f=i/30,theta=f*Math.PI*2;
   pts.push(base.clone().addScaledVector(forward,Math.sin(theta)*radius).addScaledVector(Y,(1-Math.cos(theta))*radius).addScaledVector(axis,f*shift));
  }
  const last=pts.length-1,tail=k==='a'?[[-29,11,-7],[-42,20,-13]]:[[29,12,-7],[36,21,-14]];
  tail.forEach(v=>pts.push(V(...v)));
  const stationBase=pts.length-6;
  coords[k].slice(6).forEach(p=>pts.push(V(...p)));
  return {pts,first,last,st: (k==='a'?[9,15,21]:[9,15]).map(x=>x+stationBase),axis};
 }
 function transport(curve){
  const N=1350,frames=[],tangents=[],basis=new T.Matrix4(),right=side(curve.getTangentAt(0)),q=new T.Quaternion(),tmp=new T.Quaternion(),prev=curve.getTangentAt(0);
  for(let i=0;i<=N;i++){const u=i/N,t=curve.getTangentAt(u);q.setFromUnitVectors(prev,t);right.applyQuaternion(q);
   const up=right.clone().cross(t).normalize();right.copy(t).cross(up).normalize();
   if(Math.abs(t.y)<.58){
    const lev=side(t);if(lev.dot(right)>.64)right.lerp(lev,.014*(1-Math.abs(t.y))).normalize();
   }
   const actualUp=right.clone().cross(t).normalize();
   frames.push(new T.Quaternion().setFromRotationMatrix(basis.makeBasis(right,actualUp,t.clone().negate())));tangents.push(t);prev.copy(t)
  }
  return (u,out)=>{const f=Math.max(0,Math.min(1,u))*N,i=Math.min(N-1,Math.floor(f));return (out||new T.Quaternion()).copy(frames[i]).slerp(frames[i+1],f-i)}
 }
 for(const k of ['a','b']){let {pts,first,last,st,axis}=loopRoute(k),curve=new T.CatmullRomCurve3(pts);curve.arcLengthDivisions=7200;curve.updateArcLengths();const L=curve.getLength(),lens=curve.getLengths(7200);const arcAt=i=>{const f=i/(pts.length-1)*7200,idx=Math.floor(f);return (lens[idx]+(lens[Math.min(idx+1,7200)]-lens[idx])*(f-idx))/L};
  const stops=st.map(arcAt),frameAt=transport(curve),loop=[arcAt(first),arcAt(last)];lines[k]={curve,L,stops,frameAt,loop};
  const start=k==='b'?arcAt(2):0,n=Math.ceil((1-start)*L/.9),color=k==='a'?amber:mint,left=[],right=[],belly=[];
  const inner=k==='a'?-1:1;
  for(let i=0;i<=n;i++){const u=start+(1-start)*i/n,p=curve.getPointAt(u),frame=frameAt(u),s=V(1,0,0).applyQuaternion(frame),up=Y.clone().applyQuaternion(frame);
   const l=p.clone().addScaledVector(s,-1.03),r=p.clone().addScaledVector(s,1.03),base=p.clone().addScaledVector(up,-.68);
   left.push(l);right.push(r);belly.push(base);
   if(i%3===0){beam(l,r,.083,i%12===0?color:0x34454e,false,true);beam(l,base,.064,0x40545b);beam(r,base,.064,0x40545b)}
   const looping=u>=loop[0]-.008&&u<=loop[1]+.008;
   if(looping&&i%13===0&&p.y>8){
    const foot=base.clone().addScaledVector(axis,inner*5.55);foot.y=.15;
    const support=base.clone().addScaledVector(axis,inner*3.0);
    beam(foot,support,.20,0x435762);beam(support,base,.13,0x52646a);box(foot.x,.16,foot.z,1.05,.32,1.05,0x96a099);
   }
   if(!looping&&i%14===0&&p.y>2){let foot=base.clone();foot.y=.12;beam(foot,base,.29,0x3e555b);box(foot.x,.2,foot.z,1.5,.4,1.5,0xa6a692);if(p.y>9){beam(foot.clone().add(V(3,0,1)),base,.18,0x54676b);beam(foot.clone().add(V(-3,0,-1)),base,.18,0x54676b)}}
  }
  pathTube(left,.14,color,n);pathTube(right,.14,color,n);pathTube(belly,.27,0x324851,n);
 }
 // The central switch has neutral steel from the cab to the turnout.
 const shared=lines.a.curve;for(let i=0;i<20;i++){let u=i/lines.a.L,p=shared.getPointAt(u);box(p.x,p.y-.17,p.z,2.35,.105,.17,0x889b9b)}
 const floor=0x2d3e42,steel=0x31434b,pale=0x596e75,light=0xffdca9;box(0,-.4,-35,238,.8,282,floor);
 for(let x=-110;x<=110;x+=11)box(x,.025,-35,.074,.04,278,0x405257);for(let z=-170;z<=100;z+=11)box(0,.026,z,238,.045,.074,0x415157);
 // Curved roof and deep triangular trusses: enclosed ends, clerestory and perimeter promenades.
 function ry(x){return 39+28*Math.sqrt(Math.max(0,1-(x/117)**2))}
 for(let i=0;i<14;i++){const x0=-117+i*234/14,x1=-117+(i+1)*234/14;const vs=[x0,ry(x0),95,x1,ry(x1),95,x0,ry(x0),-175,x1,ry(x1),-175];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();let m=new T.MeshBasicMaterial({color:i%3===0?0x283941:i%3===1?0x18272c:0x202e36,side:T.DoubleSide});add(g,m);beam(V(x0,ry(x0)-.12,-175),V(x0,ry(x0)-.12,95),.22,steel)}
 for(let z=-168;z<=91;z+=17){for(let j=0;j<12;j++){const x=-117+j*19.5,n=x+19.5;beam(V(x,ry(x)-.5,z),V(n,ry(n)-.5,z),.4,steel);beam(V(x,ry(x)-3.4,z),V(n,ry(n)-3.4,z),.25,steel);beam(V(x,ry(x)-3.4,z),V(n,ry(n)-.5,z),.13,pale);if(j%3===0){const tint=(Math.abs(z)%2)?light:0xaacccd;beam(V(x+4,ry(x+4)-3.7,z),V(n-4,ry(n-4)-3.7,z),.115,tint,true)}}
 for(const x of [-116,116]){box(x,20,z,1.4,40,1.5,steel);beam(V(x,31,z),V(x*.88,ry(x*.88)-3,z),.55,steel)}}
 for(const x of [-118,118]){box(x,19,-38,1.3,38,279,0x263e48);box(x*.955,9,-38,8,.9,277,0x354a50);box(x*.925,10,-38,.25,1.65,277,steel);for(let z=-165;z<85;z+=9){box(x*.99,14,z,.8,4,6,0x5f7980);box(x*.989,7,z,.8,.42,7,ivory,true)}}
 for(const z of [-174,95]){box(0,23,z,236,48,1.3,0x2a4350);for(let x=-108;x<=108;x+=12){box(x,27,z+(z<0?1:-1),9,15,.6,0x49636a);box(x,8,z+(z<0?1:-1),7,8,.5,steel);if(x%24===0){box(x,15,z+(z<0?1.38:-1.38),1.3,1.3,.46,amber,true);box(x,34,z+(z<0?1.45:-1.45),8,.1,.4,0x8caaa8,true)}}}
 // Pavilion landmarks -- a large observation wheel, carousel canopy and concession kiosks.
 function wheel(cx,cy,cz,rad){const wheelPts=[];for(let j=0;j<=60;j++){const a=j*Math.PI/30;wheelPts.push(V(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad,cz));if(j%5===0){const ex=cx+Math.cos(a)*rad,ey=cy+Math.sin(a)*rad;beam(V(cx,cy,cz),V(ex,ey,cz),.10,ivory);if(j<60){box(ex,ey-1.2,cz,2.7,1.65,1.9,0x98634e);box(ex,ey-.7,cz+.03,2.2,.7,1.96,0x29414a)}}}pathTube(wheelPts,.34,0xa7704d,110);pathTube(wheelPts.map(p=>p.clone().add(V(0,0,-2))),.28,ivory,110);for(let d of [-1,1]){beam(V(cx+d*8,0,cz+3),V(cx,cy,cz),.68,0x526d73);beam(V(cx+d*8,0,cz-4),V(cx,cy,cz-2),.68,0x526d73)}box(cx,cy,cz,2,2,3,ivory)}
 wheel(62,23,-25,19);function carousel(x,z){const pole=V(x,16,z);beam(V(x,0,z),pole,.9,0xb6ac93);const cone=add(new T.ConeGeometry(12,5,12),mat(0x986952));cone.position.set(x,15,z);const deck=add(new T.CylinderGeometry(12,12,1,24),mat(0x476665));deck.position.set(x,1,z);for(let j=0;j<12;j++){let a=j*Math.PI/6,dx=x+Math.sin(a)*9,dz=z+Math.cos(a)*9;beam(V(dx,1,dz),V(dx,13,dz),.15,ivory);box(dx,3,dz,1.6,1,2.2,j%2?mint:amber)}}
 carousel(-38,-40);carousel(28,-151);
 for(let j=0;j<18;j++){const x=(j%2?1:-1)*(96+(j%3)*3),z=-150+Math.floor(j/2)*24;box(x,2.4,z,8,4.8,6,0x45646c);box(x,5,z,10,.6,8,j%2?0xa1c6b6:0xe6b889);box(x,.2,z,12,.4,10,0x475f5e);box(x,3,z+3.1,6,1.7,.3,0x223b43)}
 function boardTexture(top,title,desc,c){const cv=document.createElement('canvas');cv.width=1024;cv.height=370;const ctx=cv.getContext('2d');const ac='#'+new T.Color(c).getHexString();ctx.fillStyle='#13242b';ctx.fillRect(0,0,1024,370);ctx.strokeStyle=ac;ctx.lineWidth=7;ctx.strokeRect(4,4,1016,362);ctx.fillStyle=ac;ctx.fillRect(23,28,12,30);ctx.font='bold 25px monospace';ctx.fillText(top,52,52);ctx.fillStyle='#fff4dc';let size=74;ctx.font='bold '+size+'px Arial';while(ctx.measureText(title).width>942&&size>36){ctx.font='bold '+(--size)+'px Arial'}ctx.fillText(title,34,168);ctx.fillStyle=ac;ctx.fillRect(35,203,950,3);ctx.fillStyle='#d5dfd9';ctx.font='33px Arial';let words=desc.split(' '),line='',y=265;for(let w of words){if(ctx.measureText(line+' '+w).width>938&&line){ctx.fillText(line,35,y);y+=43;line=''}line+=(line?' ':'')+w}ctx.fillText(line,35,y);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex})}
 function sign(p,t,w,h,m){const face=add(new T.PlaneGeometry(w,h),m);face.position.copy(p);face.rotation.y=Math.atan2(-t.x,-t.z);return face}
 const exhibits={},trackSamples=[];
 // Check the full cart's running envelope wherever a gantry approaches both
 // tracks. y includes the possible pitch of its front/rear as the train passes.
 for(const path of Object.values(lines))for(let i=0;i<=1550;i++){
   const u=i/1550,point=path.curve.getPointAt(u),q=path.frameAt(u);
   trackSamples.push({point,q,right:V(1,0,0).applyQuaternion(q),up:Y.clone().applyQuaternion(q),back:V(0,0,1).applyQuaternion(q)});
 }
 function safeBottom(center,norm,halfWidth,floor){
   const lateral=side(norm);let top=floor;
   for(const a of trackSamples){const dx=a.point.clone().sub(center);if(Math.abs(dx.dot(norm))>3.4||Math.abs(dx.dot(lateral))>halfWidth+3.4)continue;
    for(const x of [-1.32,1.32])for(const y of [.12,2.50])for(const z of [-2.26,1.62]){
     const v=dx.clone().addScaledVector(a.right,x).addScaledVector(a.up,y).addScaledVector(a.back,z);
     if(Math.abs(v.dot(norm))<.70&&Math.abs(v.dot(lateral))<halfWidth+.28)top=Math.max(top,v.y+center.y+.57);
    }
   }return top;
 }
 function gantry(center,direction,width,height,color,exhibit,minimum,outer=0){
  const across=side(direction),base=safeBottom(center,direction,width/2,minimum);
  center.y=base+height*.5;
  const board=sign(center,direction,width,height,exhibit);
  const bezel=add(new T.BoxGeometry(width+.34,height+.26,.33),mat(0x35505a));bezel.position.copy(center).addScaledVector(direction,.21);bezel.rotation.copy(board.rotation);
  for(const s of [-1,1]){
   const edge=center.clone().addScaledVector(across,s*(width*.5+.20)).addScaledVector(direction,.32);
   const top=edge.clone().add(V(0,height*.5+.09,0)),bottom=edge.clone();bottom.y=.12;
   if(!outer||outer===s)beam(bottom,top,.147,steel,false,true);
   const highlight=edge.clone();highlight.y=base+.25;beam(highlight,highlight.clone().add(V(0,height-.5,0)),.034,color,true,true);
  }
  const top=center.clone().add(V(0,height*.5+.15,0));beam(top.clone().addScaledVector(across,-width*.50),top.clone().addScaledVector(across,width*.50),.06,0xffdba8,true,true);
  return board;
 }
 const warm=0xffb779,cool=0x77ead5;
 for(const k of ['a','b']){const {curve,stops,L}=lines[k],col=k==='a'?warm:cool;stops.forEach((s,j)=>{
   const id=RAIL.lines[k][j],pp=RAIL.projects[id],p=curve.getPointAt(s);
   const next=curve.getPointAt(Math.min(1,s+10.2/L)),t=next.clone().sub(p);t.y=0;t.normalize();const sidev=side(t);
   const ex=makeRailExhibit(T,id,pp,col),board=gantry(next,t,12.0,5.08,col,ex.material,p.y+3.22);exhibits[id]={...ex,board,video:ex.bind(board)};board.userData.kind='board';board.userData.id=id;
   for(const d of [-1,1]){
    let corner=p.clone().addScaledVector(sidev,d*3.46);corner.y=p.y-.82;const platform=add(new T.BoxGeometry(3,.58,14),mat(0x40565a));platform.position.copy(corner);platform.rotation.y=Math.atan2(t.x,t.z);
    const line=add(new T.BoxGeometry(.091,.042,13.4),mat(0xc48e57,true));line.position.copy(corner).addScaledVector(sidev,-d*1.35);line.position.y+=.30;line.rotation.copy(platform.rotation);
    for(const length of [-6.4,6.4]){let pos=corner.clone().addScaledVector(t,length).addScaledVector(sidev,d*1.42);const end=pos.clone().add(V(0,1.8,0));beam(pos,end,.055,0x68828a,false,true)}
    const a=corner.clone().addScaledVector(t,-6.4).addScaledVector(sidev,d*1.42).add(V(0,1.8,0));beam(a,a.clone().addScaledVector(t,12.8),.055,0x68828a,false,true);
   }
 })}
 const inbound=V(0,0,-1);
 // The spaced approach signs are already readable from the launch position.
 for(const k of ['a','b']){
  const x=k==='a'?-3.88:3.88,col=k==='a'?warm:cool,p=V(x,0,36.6);
  const plate=boardTexture(k==='a'?'КОММЕРЧЕСКИЕ ПРОЕКТЫ':'ЛИЧНЫЕ ПРОЕКТЫ',k==='a'?'←  Линия A':'Линия B  →',k==='a'?'3 остановки · Unreal Engine':'2 остановки · Wakebreaker',col);
  gantry(p,inbound,7.18,2.68,col,plate,8.05,k==='a'?-1:1);
 }
 beam(V(-7.74,10.96,36.98),V(7.74,10.96,36.98),.115,steel,false,true);
 sign(V(0,15.10,29),inbound,10.15,2.50,boardTexture('ИНТЕРАКТИВНОЕ ПОРТФОЛИО   /   CAB 01','Парк проектов','Никита Ярославцев · Gameplay Programmer',warm));
 for(const x of [-4.6,4.6])beam(V(x,16.21,29.3),V(x,65,29.3),.065,steel);
 const cab=createSwitchyardCab(T,cart,mat);
 for(const {geom,material,trans} of batch.values()){let inst=new T.InstancedMesh(geom,material,trans.length);trans.forEach((m,j)=>inst.setMatrixAt(j,m));inst.computeBoundingSphere();scene.add(inst)}
 let savedYaw=0,savedPitch=0,settling=false;let active=null,lastArgs=null,oldKey='',camAim=new T.Object3D(),orient=new T.Quaternion(),cartWasAt=-1,cartLine='',tourYaw=0,tourPitch=0;
 const blank={stickX:0,stickY:0,mode:'СТАРТОВАЯ РАЗВИЛКА',speed:0,video:false,playing:false,muted:false};
 const resize=()=>{const {width:w,height:h}=host.getBoundingClientRect();renderer.setSize(Math.max(1,w),Math.max(1,h),false);cam.aspect=w/Math.max(1,h);cam.fov=Math.max(63,Math.min(124,2*Math.atan(Math.tan(Math.PI/5.45)/cam.aspect)*180/Math.PI));cam.updateProjectionMatrix();oldKey='';if(lastArgs)draw(...lastArgs)};
 const videoPass=new T.Scene(),videoQuad=new T.Mesh();videoQuad.matrixAutoUpdate=false;videoPass.add(videoQuad);
 const screenSize=new T.Vector2(),corners=[V(-.5,-.5,0),V(.5,-.5,0),V(-.5,.5,0),V(.5,.5,0)],projected=V();
 function renderVideo(ex){
  if(renderer.isRailCanvas)return renderer.updateVideo(ex.video);
  renderer.getSize(screenSize);
  let minX=1,minY=1,maxX=-1,maxY=-1;
  for(const sample of corners){projected.copy(sample).applyMatrix4(ex.video.matrixWorld).project(cam);if(projected.z< -1||projected.z>1)return false;minX=Math.min(minX,projected.x);maxX=Math.max(maxX,projected.x);minY=Math.min(minY,projected.y);maxY=Math.max(maxY,projected.y)}
  const w=screenSize.x*.5,h=screenSize.y*.5,clamp=(n,limit)=>Math.max(0,Math.min(limit,n));
  const x=clamp(Math.floor((minX+1)*w)-2,2*w),y=clamp(Math.floor((minY+1)*h)-2,2*h),rw=clamp(Math.ceil((maxX+1)*w)+2,2*w)-x,rh=clamp(Math.ceil((maxY+1)*h)+2,2*h)-y;
  if(!rw||!rh)return true;
  // The stationary world (including the z-buffer) is preserved. Draw just the
  // two video triangles again at their real depth; foreground occlusion remains.
  videoQuad.geometry=ex.video.geometry;videoQuad.material=ex.video.material;
  videoQuad.matrix.copy(ex.video.matrixWorld);videoQuad.matrixWorldNeedsUpdate=true;
  const autoClear=renderer.autoClear;renderer.autoClear=false;
  renderer.setScissor(x,y,rw,rh);renderer.setScissorTest(true);
  try{renderer.render(videoPass,cam)}finally{renderer.setScissorTest(false);renderer.autoClear=autoClear}

  return true;
 }
 function draw(line,u,calm,yaw=0,pitch=0,d=blank,dt=.016,force=false){lastArgs=[line,u,calm,yaw,pitch,d,dt,true];const key=[line,u.toFixed(5),calm,yaw.toFixed(4),pitch.toFixed(4),d.speed,d.mode,d.video,d.playing,d.muted,d.pressed,d.stickX.toFixed(3),d.stickY.toFixed(3)].join('/');const ex=active?exhibits[active]:null,mediaFrame=ex?.frame()||0;
  const stationary=key===oldKey&&!force&&Math.abs(tourYaw-savedYaw)<.001&&Math.abs(tourPitch-savedPitch)<.001&&!settling;
  if(stationary&&(!mediaFrame||(mediaFrame===1&&renderVideo(ex))))return false;oldKey=key;
  const path=lines[line||'a'],p=path.curve.getPointAt(u),frame=path.frameAt(u);
  // Fixed cabin tied to the same transported normal as the rails; reverse never
  // flips its body, and the 3D orientation remains invertible at vertical points.
  if(cartLine!==line||Math.abs(cartWasAt-u)>.045||calm)orient.copy(frame);
  else orient.slerp(frame,1-Math.exp(-Math.min(.045,dt)*24));
  settling=orient.angleTo(frame)>.001;
  cartLine=line;cartWasAt=u;cart.quaternion.copy(orient);
  cart.position.copy(p).add(Y.clone().applyQuaternion(frame).multiplyScalar(1.69));
  const local=active?exhibits[active].board.position.clone().sub(cart.position).applyQuaternion(cart.quaternion.clone().invert()):null;
  savedYaw=local?-.70*Math.atan2(local.x,-local.z):0;
  savedPitch=local?Math.atan2(local.y,Math.hypot(local.x,local.z))-.13:0;
  const frameFactor=calm?1:1-Math.exp(-Math.min(.06,dt)*8);tourYaw+=(savedYaw-tourYaw)*frameFactor;tourPitch+=(savedPitch-tourPitch)*frameFactor;
  cam.rotation.set(-.080+pitch+tourPitch,yaw+tourYaw,0,'YXZ');cab.set(d,dt);renderer.render(scene,cam,cart,ex?.video.visible?ex.video:null);return true;

 }
 const ray=new T.Raycaster(),uv=new T.Vector2;
 function hit(x,y){const r=host.getBoundingClientRect();if(typeof x==='number')uv.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);else uv.set(0,0);scene.updateMatrixWorld(true);ray.setFromCamera(uv,cam);
  const individual=ray.intersectObjects(active?[...cab.targets,exhibits[active].board]:cab.targets,false);
  for(let pick of individual){const k=pick.object.userData.kind;if(k!=='board'||(pick.uv.x>.365&&pick.uv.y>.18&&pick.uv.y<.92))return k}
  return '';
 }
 function select(id,i){if(active&&active!==id)exhibits[active].setActive(false);active=id;if(id){exhibits[id].setActive(true);exhibits[id].select(i)}oldKey=''}
 function setMedia(v){if(active){exhibits[active].setPlaying(v);oldKey=''}}
 function setMediaError(){if(active){exhibits[active].fail();oldKey=''}}
 function switchToSoftware(){if(renderer.isRailCanvas)return;const replacement=createRailCanvas(T),old=renderer.domElement;renderer=replacement;old.replaceWith(renderer.domElement);resize()}
 resize();draw('a',0,false);new ResizeObserver(resize).observe(host);return {lines,draw,hit,select,setMedia,setMediaError,switchToSoftware,get software(){return !!renderer.isRailCanvas}}
}
