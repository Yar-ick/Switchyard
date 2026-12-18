/* CPU fallback for devices without WebGL. Rasterizes clipped camera-space triangles
   into a per-pixel z-buffer with perspective-correct UVs. No painter order or
   screen-space affine planes. Uses the same scene graph and lens as WebGL. */
window.createRailCanvas=function(T){
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas 2D недоступен');
 const unit=new T.Vector3(),world=new T.Matrix4(),instance=new T.Matrix4(),algebra=new T.Matrix4();
 const geometryCache=new WeakMap(),textureCache=new WeakMap();let objects=null,liveObjects=[],image=null,pixel=null,depth=null,W=1,H=1,cssW=1,cssH=1,farTop=null,scale=.99,fpsMs=15,samples=0,testRead=null,quiet=0;
 let screen=null,videoDepth=null,videoUV=null,lutIndex=null,lutUV=null,nextScale=null;
 const NEAR=.12,FAR=385, fogR=34,fogG=53,fogB=65;
 const COLOR=(r,g,b)=>(255<<24)|(b<<16)|(g<<8)|r;
 function backing(){
  const density=scale*Math.min(1.38,(window.devicePixelRatio||1)),unit=Math.min(density,Math.sqrt(770000/(cssW*cssH)));
  W=cv.width=Math.max(2,Math.round(cssW*unit));H=cv.height=Math.max(2,Math.round(cssH*unit));
  image=ctx.createImageData(W,H);pixel=new Uint32Array(image.data.buffer);depth=new Float32Array(W*H);farTop=new Uint32Array(H);screen=null;videoDepth=videoUV=lutIndex=lutUV=null;
  for(let y=0;y<H;y++){const f=y/H;farTop[y]=COLOR(Math.round(26+19*f),Math.round(40+24*f),Math.round(54+23*f))}
 }
 function resize(w,h){cssW=Math.max(2,w);cssH=Math.max(2,h);backing()}
 resize(2,2);
 function layout(g){
  let r=geometryCache.get(g);if(r)return r;
  const p=g.attributes.position.array,n=g.attributes.normal?.array,uv=g.attributes.uv?.array;
  const ix=g.index?.array||Uint32Array.from({length:p.length/3},(_,i)=>i);
  geometryCache.set(g,r={p,n,uv,ix});return r
 }
 function readMap(material){
  const m=material.map,src=m?.image;if(!src)return null;
  let mtx=textureCache.get(m);if(!mtx){mtx={version:-1,buffer:null,data:null};textureCache.set(m,mtx)}
  if(m.version===mtx.version)return mtx.data;
  mtx.version=m.version;
  try{
   let s=src,w=s.videoWidth||s.width,h=s.videoHeight||s.height;
   if(!w||!h)return null;
   let context;
   if(!s.getContext){
    if(m.isVideoTexture){const ratio=Math.min(1,720/w);w=Math.round(w*ratio);h=Math.round(h*ratio)}
    if(!mtx.buffer){mtx.buffer=document.createElement('canvas');mtx.context=mtx.buffer.getContext('2d',{alpha:false,willReadFrequently:true})}
    s=mtx.buffer;context=mtx.context;if(s.width!==w||s.height!==h){s.width=w;s.height=h}
    context.drawImage(src,0,0,w,h);
   }else context=s.getContext('2d');
   let dat=context.getImageData(0,0,w,h).data;mtx.data={w,h,pix:new Uint32Array(dat.buffer)};
  }catch(e){if(!testRead){testRead=e;console.warn('CPU texture could not be read',e)}mtx.data=null;}
  return mtx.data
 }
 function item(geom,material,m,dynamic=false){
  if(!geom.attributes.position||material.visible===false)return null;
  const box=geom.boundingSphere||(()=>{geom.computeBoundingSphere();return geom.boundingSphere})();
  const pack=layout(geom),el=m.elements;const n=pack.p.length;
  const norm=new T.Matrix3().getNormalMatrix(m).elements,norms=new Float32Array(n),coords=new Float32Array(n);
  for(let i=0;i<n;i+=3){const x=pack.p[i],y=pack.p[i+1],z=pack.p[i+2];coords[i]=el[0]*x+el[4]*y+el[8]*z+el[12];coords[i+1]=el[1]*x+el[5]*y+el[9]*z+el[13];coords[i+2]=el[2]*x+el[6]*y+el[10]*z+el[14];
   if(pack.n){floatNorm(pack.n[i],pack.n[i+1],pack.n[i+2],norm,i,norms)}}
  const ss=box.center.clone().applyMatrix4(m),rad=box.radius*m.getMaxScaleOnAxis(),face=new Float32Array(pack.ix.length/3*3);
  for(let j=0;j<pack.ix.length;j+=3){let i=pack.ix[j]*3,b=pack.ix[j+1]*3,c=pack.ix[j+2]*3,dx=coords[b]-coords[i],dy=coords[b+1]-coords[i+1],dz=coords[b+2]-coords[i+2],ex=coords[c]-coords[i],ey=coords[c+1]-coords[i+1],ez=coords[c+2]-coords[i+2],nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,l=Math.hypot(nx,ny,nz)||1;face[j]=nx/l;face[j+1]=ny/l;face[j+2]=nz/l}
  return {coords,norms,face,cam:new Float32Array(n),ss,rad,material,dynamic,ix:pack.ix,uv:pack.uv,smooth:!geom.type.includes('Box')&&!geom.type.includes('Plane')&&!!pack.n}
 }
 function floatNorm(x,y,z,m,i,dst){const a=m[0]*x+m[3]*y+m[6]*z,b=m[1]*x+m[4]*y+m[7]*z,c=m[2]*x+m[5]*y+m[8]*z,l=Math.hypot(a,b,c)||1;dst[i]=a/l;dst[i+1]=b/l;dst[i+2]=c/l}
 function fill(list,ob,dynamic=false){
  const gg=ob.geometry,mm=ob.material;if(!ob.isMesh||!mm||Array.isArray(mm)||mm.visible===false)return;
  if(ob.isInstancedMesh){for(let i=0;i<ob.count;i++){ob.getMatrixAt(i,instance);world.multiplyMatrices(ob.matrixWorld,instance);const r=item(gg,mm,world,dynamic);if(r)list.push(r)}}
  else {const r=item(gg,mm,ob.matrixWorld,dynamic);if(r)list.push(r)}
 }
 // Perspective UV + z mask is rebuilt only when the camera or world changes.
 // The next decoded video frame modifies these visible pixels, never the room.
 function screenMap(mesh){
  if(!videoDepth){const len=W*H;videoDepth=new Float32Array(len);videoUV=new Uint32Array(len);lutIndex=new Uint32Array(len);lutUV=new Uint32Array(len)}
  else videoDepth.fill(0);
  screen={mesh,valid:false,count:0,version:-1,x:W,y:H,x1:-1,y1:-1};return screen;
 }
 function lookup(tex,uv){const u=(uv&65535)*(tex.w-1)/65535,v=(uv>>>16)*(tex.h-1)/65535;
  const x0=u|0,y0=v|0,du=u-x0,dv=v-y0,rs=y0*tex.w+x0,rx=x0<tex.w-1?1:0,ry=y0<tex.h-1?tex.w:0,src=tex.pix;
  const A=src[rs],B=src[rs+rx],C=src[rs+ry],D=src[rs+rx+ry],a0=(1-du)*(1-dv),b0=du*(1-dv),c0=(1-du)*dv,d0=du*dv;
  return COLOR(((A&255)*a0+(B&255)*b0+(C&255)*c0+(D&255)*d0+.5)|0,(((A>>>8)&255)*a0+((B>>>8)&255)*b0+((C>>>8)&255)*c0+((D>>>8)&255)*d0+.5)|0,(((A>>>16)&255)*a0+((B>>>16)&255)*b0+((C>>>16)&255)*c0+((D>>>16)&255)*d0+.5)|0);
 }
 function updateVideo(mesh){if(!screen||!screen.valid||screen.mesh!==mesh)return false;
  const m=mesh.material.map;if(!m||screen.version===m.version||!screen.count)return true;
  const tex=readMap(mesh.material);if(!tex)return false;screen.version=m.version;
  for(let i=0;i<screen.count;i++)pixel[lutIndex[i]]=lookup(tex,lutUV[i]);
  ctx.putImageData(image,0,0,screen.x,screen.y,screen.x1-screen.x+1,screen.y1-screen.y+1);
  return true;
 }
 function draw(scene,cam,cart,video){
  if(nextScale!==null){scale=nextScale;nextScale=null;backing()}
  const nowScreen=video?screenMap(video):null;if(!video)screen=null;
  const t0=performance.now();scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
  if(!objects){objects=[];for(const ob of scene.children)fill(objects,ob)}
  liveObjects=[];cart.traverse(ob=>fill(liveObjects,ob,true));if(video?.visible)fill(liveObjects,video,false);
  const q=cam.matrixWorldInverse.elements,f=H*.5/Math.tan(cam.fov*Math.PI/360),hw=W/2,hh=H/2,rx=hw/f*1.03,ry=hh/f*1.03;
  const pos=cam.getWorldPosition(unit),cx=pos.x,cy=pos.y,cz=pos.z;const cameraV=vertex=>[(vertex[0]*q[0]+vertex[1]*q[4]+vertex[2]*q[8]+q[12]),(vertex[0]*q[1]+vertex[1]*q[5]+vertex[2]*q[9]+q[13]),-(vertex[0]*q[2]+vertex[1]*q[6]+vertex[2]*q[10]+q[14])];
  depth.fill(0);for(let y=0;y<H;y++)pixel.fill(farTop[y],y*W,(y+1)*W);
  const clipArray=[],nearCross=(a,b)=>{let t=(NEAR-a[2])/(b[2]-a[2]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,NEAR,a[3]+(b[3]-a[3])*t,a[4]+(b[4]-a[4])*t]};
  const fog=z=>Math.min(.94,Math.max(0,1-Math.exp(-z*.012))); const light=(x,y,z,s)=>s?.35+Math.max(0,y)*.29+Math.max(0,-.55*x+.65*y+.52*z)*.53+Math.max(0,.71*x+.29*y-.56*z)*.25:.72+Math.max(0,y)*.19+Math.max(0,-.55*x+.65*y+.52*z)*.28;
  // x/y are projected from the same clipped vertex values as its reciprocal depth and UV.
  function tri(a,b,c,r,g,blue,tex,recordVideo){
   const ia=1/a[2],ib=1/b[2],ic=1/c[2],ax=hw+a[0]*ia*f,ay=hh-a[1]*ia*f,bx=hw+b[0]*ib*f,by=hh-b[1]*ib*f,xx=hw+c[0]*ic*f,yy=hh-c[1]*ic*f;
   let area=(bx-ax)*(yy-ay)-(by-ay)*(xx-ax);if(Math.abs(area)<.09)return;
   const minX=Math.max(0,Math.floor(Math.min(ax,bx,xx))),maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,xx))),minY=Math.max(0,Math.floor(Math.min(ay,by,yy))),maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,yy)));
   if(maxX<minX||maxY<minY)return;
   const s0=(by-yy)/area,s1=(yy-ay)/area,s2=(ay-by)/area,t0=(xx-bx)/area,t1=(ax-xx)/area,t2=(bx-ax)/area;
   const sx=minX+.5,sy=minY+.5,fx0=1+(sx-ax)*s0+(sy-ay)*t0,fx1=(sx-ax)*s1+(sy-ay)*t1,fx2=(sx-ax)*s2+(sy-ay)*t2;
   let row0=fx0,row1=fx1,row2=fx2,i=minY*W+minX;
   if(tex){
    if(recordVideo){nowScreen.x=Math.min(nowScreen.x,minX);nowScreen.y=Math.min(nowScreen.y,minY);nowScreen.x1=Math.max(nowScreen.x1,maxX);nowScreen.y1=Math.max(nowScreen.y1,maxY)}
    const ua=a[3]*ia,ub=b[3]*ib,uc=c[3]*ic,va=a[4]*ia,vb=b[4]*ib,vc=c[4]*ic,tw=tex.w-1,th=tex.h-1,src=tex.pix;
    for(let y=minY;y<=maxY;y++,i+=W,row0+=t0,row1+=t1,row2+=t2){let e0=row0,e1=row1,e2=row2,p=i;
     for(let x=minX;x<=maxX;x++,p++,e0+=s0,e1+=s1,e2+=s2){if(e0<-.00001||e1<-.00001||e2<-.00001)continue;const z=e0*ia+e1*ib+e2*ic;if(z<=depth[p])continue;depth[p]=z;
      const su=Math.max(0,Math.min(1,(e0*ua+e1*ub+e2*uc)/z)),sv=Math.max(0,Math.min(1,1-(e0*va+e1*vb+e2*vc)/z));
      if(recordVideo){const sample=(Math.round(sv*65535)<<16)|Math.round(su*65535);videoDepth[p]=z;videoUV[p]=sample;pixel[p]=lookup(tex,sample);continue}
      const u=su*tw,v=sv*th;
      const x0=u|0,y0=v|0,du=u-x0,dv=v-y0,rs=y0*tex.w+x0,rx=x0<tw?1:0,ry=y0<th?tex.w:0;
      const A=src[rs],B=src[rs+rx],C=src[rs+ry],D=src[rs+rx+ry],a0=(1-du)*(1-dv),b0=du*(1-dv),c0=(1-du)*dv,d0=du*dv;
      pixel[p]=COLOR(((A&255)*a0+(B&255)*b0+(C&255)*c0+(D&255)*d0+.5)|0,(((A>>>8)&255)*a0+((B>>>8)&255)*b0+((C>>>8)&255)*c0+((D>>>8)&255)*d0+.5)|0,(((A>>>16)&255)*a0+((B>>>16)&255)*b0+((C>>>16)&255)*c0+((D>>>16)&255)*d0+.5)|0)}} 

   }else{const packed=COLOR(r,g,blue);for(let y=minY;y<=maxY;y++,i+=W,row0+=t0,row1+=t1,row2+=t2){let e0=row0,e1=row1,e2=row2,p=i;
    for(let x=minX;x<=maxX;x++,p++,e0+=s0,e1+=s1,e2+=s2){if(e0<-.00001||e1<-.00001||e2<-.00001)continue;const z=e0*ia+e1*ib+e2*ic;if(z<=depth[p])continue;depth[p]=z;pixel[p]=packed}}
   }
  }
  // Draw the cart first: early z rejection saves re-rasterizing indoor surfaces
  // hidden behind the near cockpit. Every later draw still tests true depth.
  for(const list of [liveObjects,objects])for(const o of list){
   const {coords,face,cam:v,ix,uv,material,dynamic,smooth,norms,rad}=o,ss=o.ss,cc=cameraV([ss.x,ss.y,ss.z]);
   if(cc[2]+rad<NEAR||cc[2]-rad>FAR||Math.abs(cc[0])>Math.max(0,cc[2])*rx+rad*(1+rx)||Math.abs(cc[1])>Math.max(0,cc[2])*ry+rad*(1+ry))continue;
   for(let j=0;j<coords.length;j+=3){let x=coords[j],y=coords[j+1],z=coords[j+2];v[j]=x*q[0]+y*q[4]+z*q[8]+q[12];v[j+1]=x*q[1]+y*q[5]+z*q[9]+q[13];v[j+2]=-(x*q[2]+y*q[6]+z*q[10]+q[14])}
   const tex=readMap(material),recordVideo=material===video?.material,color=material.color?material.color.getHex():0x556c73,sun=!!material.isMeshStandardMaterial;const red=(color>>>16)&255,green=(color>>>8)&255,blue=color&255;
   for(let j=0;j<ix.length;j+=3){let ia=ix[j],ib=ix[j+1],ic=ix[j+2],a=ia*3,b=ib*3,c=ic*3,za=v[a+2],zb=v[b+2],zc=v[c+2];if(za<NEAR&&zb<NEAR&&zc<NEAR)continue;
    const nx=face[j],ny=face[j+1],nz=face[j+2],vis=nx*(cx-coords[a])+ny*(cy-coords[a+1])+nz*(cz-coords[a+2]);
    if(vis<=0&&material.side!==T.DoubleSide)continue;
    const ss=vis>0?1:-1,l=sun?light((smooth?(norms[a]+norms[b]+norms[c])/3:nx)*ss,(smooth?(norms[a+1]+norms[b+1]+norms[c+1])/3:ny)*ss,(smooth?(norms[a+2]+norms[b+2]+norms[c+2])/3:nz)*ss,true):1;
    const dist=Math.max(NEAR,(za+zb+zc)/3),haze=dynamic?0:fog(dist),dim=l*(1-haze),r=Math.min(255,(red*dim+fogR*haze)|0),g=Math.min(255,(green*dim+fogG*haze)|0),bl=Math.min(255,(blue*dim+fogB*haze)|0);
    const pa=[v[a],v[a+1],za,uv?.[ia*2]||0,uv?.[ia*2+1]||0],pb=[v[b],v[b+1],zb,uv?.[ib*2]||0,uv?.[ib*2+1]||0],pc=[v[c],v[c+1],zc,uv?.[ic*2]||0,uv?.[ic*2+1]||0];
    if(za>=NEAR&&zb>=NEAR&&zc>=NEAR){tri(pa,pb,pc,r,g,bl,tex,recordVideo);continue}
    clipArray.length=0;let previous=pc;for(const next of [pa,pb,pc]){const ap=previous[2]>=NEAR,bp=next[2]>=NEAR;if(ap!==bp)clipArray.push(nearCross(previous,next));if(bp)clipArray.push(next);previous=next}
    for(let i=1;i+1<clipArray.length;i++)tri(clipArray[0],clipArray[i],clipArray[i+1],r,g,bl,tex,recordVideo)
   }
  }
  if(nowScreen){
   const {x,y,x1,y1}=nowScreen;let n=0;
   for(let row=y;row<=y1;row++)for(let col=x;col<=x1;col++){const i=row*W+col;if(videoDepth[i]&&videoDepth[i]===depth[i]){lutIndex[n]=i;lutUV[n++]=videoUV[i]}}
   nowScreen.count=n;nowScreen.valid=!!readMap(video.material);nowScreen.version=video.material.map?.version??-1;
  }
  ctx.putImageData(image,0,0);
  const took=performance.now()-t0;fpsMs+=.07*(took-fpsMs);samples++;quiet=Math.max(0,quiet-1);
  // Limit work on slower phones at sustained low framerate; do not fluctuate in and out of resolution.
  if(samples>50&&!quiet&&took<220&&fpsMs>39&&scale>.67){nextScale=scale-.09;quiet=80}
 }
 return {domElement:cv,isRailCanvas:true,setPixelRatio(){},setSize:resize,render:draw,updateVideo}
};
