/* The exhibit face stays static during playback. A smaller in-world quad shows
   the actual decoded video (with perspective and depth in both renderers). */
const railVideoTextures=new WeakMap();
function railDecodedTexture(T,video){
 const source=video.currentSrc||video.src,w=video.videoWidth,h=video.videoHeight;
 const prev=railVideoTextures.get(video);
 if(prev?.source===source&&prev.w===w&&prev.h===h)return prev.texture;
 // Three r160 VideoTexture does not unregister callbacks or support a texture
 // changing size. A source change drops the old allocation and its callback.
 if(prev){if(prev.request!=null)video.cancelVideoFrameCallback?.(prev.request);prev.texture.dispose()}
 const texture=new T.Texture(video);texture.isVideoTexture=true;texture.colorSpace=T.SRGBColorSpace;
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.update=()=>{};texture.needsUpdate=true;
 const rec={texture,source,w,h,request:null};railVideoTextures.set(video,rec);
 if(video.requestVideoFrameCallback){
  const decoded=()=>{if(rec!==railVideoTextures.get(video))return;texture.needsUpdate=true;rec.request=video.requestVideoFrameCallback(decoded)};
  rec.request=video.requestVideoFrameCallback(decoded);
 }
 return texture;
}
window.makeRailExhibit=function(T,id,p,color){
 const cv=document.createElement('canvas');cv.width=1392;cv.height=708;const c=cv.getContext('2d');
 const ac='#'+new T.Color(color).getHexString(),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
 const img=new Image(),poster=new Image();
 const x=526,my=69,mw=830,mh=480;
 let current=0,active=false,media=null,error='',mediaPlane=null,mediaMap=null,serial=-1,lastFrame=-1;
 function bind(board){
  mediaPlane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({toneMapped:false,visible:false}));
  mediaPlane.userData.railVideo=true;mediaPlane.visible=false;board.add(mediaPlane);
  return mediaPlane;
 }
 function syncPlane(){
  const show=!!(current===0&&active&&media&&media.readyState>=2&&!media.paused&&!media.ended&&media.videoWidth);
  if(!mediaPlane)return;
  mediaPlane.visible=mediaPlane.material.visible=show;
  if(!show){lastFrame=-1;return}
  const map=railDecodedTexture(T,media);
  if(mediaMap!==map){mediaMap=map;lastFrame=-1;}
  if(mediaPlane.material.map!==map){mediaPlane.material.map=map;mediaPlane.material.needsUpdate=true}
  const {width:w,height:h}=mediaPlane.parent.geometry.parameters,ratio=Math.min((mw-4)/media.videoWidth,(mh-4)/media.videoHeight);
  mediaPlane.position.set((x+mw*.5-cv.width*.5)/cv.width*w,(cv.height*.5-my-mh*.5)/cv.height*h,.009);
  mediaPlane.scale.set(media.videoWidth*ratio/cv.width*w,media.videoHeight*ratio/cv.height*h,1);
 }

 function paint(){const w=cv.width,h=cv.height; c.fillStyle='#13242b';c.fillRect(0,0,w,h);c.lineWidth=7;c.strokeStyle=ac;c.strokeRect(4,4,w-8,h-8);
  c.fillStyle=ac;c.fillRect(38,42,12,25);c.textAlign='left';c.textBaseline='alphabetic';c.font='bold 22px monospace';c.fillText('SWITCHYARD   /   СТАНЦИЯ '+p.code,66,61);
  c.font='bold 47px Arial';c.fillStyle='#fff4dc';let size=47;const words=p.title.split(' ');if(words.some(x=>c.measureText(x).width>470)){while(c.measureText(p.title).width>470&&size>28)c.font='bold '+(--size)+'px Arial'}
  function block(text,max,lineHeight,x,y){let s='';for(let word of text.split(' ')){if(s&&c.measureText(s+' '+word).width>max){c.fillText(s,x,y);y+=lineHeight;s=''}s+=(s?' ':'')+word}c.fillText(s,x,y);return y+lineHeight}
  let y=block(p.title,478,54,38,148);c.fillStyle=ac;c.fillRect(38,y-4,442,2);
  c.font='30px Arial';c.fillStyle='#fff4dc';y=block(p.short,449,35,38,y+52);
  c.font='21px Arial';c.fillStyle='#acbfb9';block(p.desc,442,28,38,y+25);
  c.font='bold 19px monospace';c.fillStyle=ac;c.fillText(p.tag.toUpperCase(),38,590);
  c.fillStyle='#d2dbd3';c.font='bold 19px Arial';c.fillText('←  МЕДИА  →       ↑  ДАЛЬШЕ       ↓  НАЗАД',38,650);
  c.fillStyle='#081319';c.fillRect(x,my,mw,mh);
  const playing=!!mediaPlane?.visible;let src=current?img:(media&&media.readyState>=2&&!playing&&media.currentTime>0?media:poster);let iw=src.videoWidth||src.naturalWidth,ih=src.videoHeight||src.naturalHeight;if(iw&&ih){const r=Math.min(mw/iw,mh/ih);try{c.drawImage(src,x+(mw-iw*r)/2,my+(mh-ih*r)/2,iw*r,ih*r)}catch(e){}}
  c.strokeStyle=ac;c.lineWidth=3;c.strokeRect(x,my,mw,mh);
  if(current===0&&!playing){c.fillStyle='#10242dd9';c.fillRect(x+mw/2-70,my+mh/2-62,140,124);c.strokeStyle=ac;c.strokeRect(x+mw/2-70,my+mh/2-62,140,124);c.fillStyle='#fff4dc';c.beginPath();c.moveTo(x+mw/2-20,my+mh/2-28);c.lineTo(x+mw/2+31,my+mh/2);c.lineTo(x+mw/2-20,my+mh/2+28);c.fill()}
  c.fillStyle=ac;c.font='bold 23px monospace';c.fillText((current?'ФОТО':'ВИДЕО')+'   0'+(current+1)+'/04',x,590);
  c.fillStyle='#d5dfd9';c.font='22px Arial';c.fillText(error||(p.diagram?(current?'Поясняющая схема · не игровой кадр':'Анимированная схема · не игровой ролик'):(current?'Кадр из официальной галереи itch.io':'Игровой фрагмент из галереи itch.io')),x,628);
  c.font='bold 17px monospace';c.fillStyle=ac;c.fillText(current?'ДЖОЙСТИК  ← / →  ДЛЯ ЛИСТАНИЯ':playing?'НАЖМИТЕ НА ЭКРАН, ЧТОБЫ ПОСТАВИТЬ НА ПАУЗУ':'НАЖМИТЕ НА ЭКРАН ИЛИ КНОПКУ «ВИДЕО»',x,663);tex.needsUpdate=true
 }
 poster.onload=paint;img.onload=paint;
 function select(n){current=n;error='';media=null;lastFrame=-1;syncPlane();if(!n&&!poster.src)railMedia.url(id,id+'-1.webp').then(u=>poster.src=u);if(n){img.removeAttribute('src');railMedia.url(id,id+'-'+n+'.webp').then(u=>{if(n===current)img.src=u})}paint()}
 function setPlaying(v){media=v;syncPlane();paint()}
 function frame(){
  if(!active)return 0;
  if(serial!==tex.version){serial=tex.version;return 2} // poster, text or play/pause changed
  if(!mediaPlane?.visible)return 0;
  const q=!media.requestVideoFrameCallback&&media.getVideoPlaybackQuality?.();
  const n=media.requestVideoFrameCallback?mediaMap.version:(q?.totalVideoFrames?q.totalVideoFrames-q.droppedVideoFrames:Math.floor(media.currentTime*30));
  if(n===lastFrame)return 0;
  lastFrame=n;
  if(!media.requestVideoFrameCallback)mediaMap.needsUpdate=true;
  return 1; // a new decoded video frame, stable UI/camera
 }
 paint();return {material:new T.MeshBasicMaterial({map:tex}),paint,bind,select,setPlaying,frame,setActive(v){active=v;if(!v){media=null;syncPlane()}},fail(){media=null;syncPlane();error='Видеофрагмент не загрузился';paint()}}
};
