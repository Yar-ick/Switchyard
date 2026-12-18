(()=>{
'use strict';
const data=window.RAIL,host=document.querySelector('#world'),parkPage=document.querySelector('#ride'),read=document.querySelector('#text'),live=document.querySelector('#announce');
const speak=msg=>{live.textContent=msg},clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),aim=document.querySelector('#aim'),hint=document.querySelector('#mouseHint');
const less=matchMedia('(prefers-reduced-motion: reduce)'),sound=createRailAudio();
let park=null;try{park=createPark(host)}catch(e){document.querySelector('#fallback').hidden=false;console.warn('3D недоступно',e)}
let muted=false;try{muted=localStorage.getItem('switchyard-muted')==='1'}catch(e){}sound.setMute(muted);
const state={line:null,at:0,station:null,target:0,dir:0,speed:0,slope:0,travelled:0,slide:0};
let yaw=0,pitch=0,aimYaw=0,aimPitch=0,stickX=0,stickY=0,posX=0,posY=0,press='',dirty=true;
const dash={stickX:0,stickY:0,mode:'СТАРТОВАЯ РАЗВИЛКА',speed:0,video:false,playing:false,muted};
const media=document.createElement('video');media.preload='metadata';media.playsInline=true;media.muted=true;let videoId='',playToken=0;
function nowIsVideo(){return !!state.station&&state.slide===0}
function changeVideo(){dash.playing=nowIsVideo()&&!media.paused&&!media.ended;park?.setMedia(nowIsVideo()&&videoId===state.station?media:null);dirty=true;status()}
for(const ev of ['play','pause','seeked','ended','loadeddata'])media.addEventListener(ev,changeVideo);
media.addEventListener('error',()=>{if(nowIsVideo()&&videoId===state.station){park.setMediaError();dirty=true;speak('Не удалось воспроизвести видео')}});
function stopVideo(){playToken++;media.pause();media.removeAttribute('src');if(videoId)media.load();videoId='';dash.playing=false}
function toggleVideo(){if(!nowIsVideo()){speak('Видео — первый кадр. Пролистайте джойстиком влево или вправо.');return}if(!media.paused&&!media.ended){media.pause();changeVideo();return}const id=state.station,token=++playToken;
 const play=()=>{if(token!==playToken||id!==state.station||!nowIsVideo())return;park.setMedia(media);media.play().catch(e=>{if(token===playToken&&state.station===id&&state.slide===0){park.setMediaError();dirty=true;speak('Не удалось воспроизвести видео')}})};
 if(videoId===id){play();return}railMedia.url(id,id+'.mp4').then(url=>{if(token!==playToken||id!==state.station||!nowIsVideo())return;videoId=id;media.src=url;play()});
}

function status(){const d=host.dataset;d.line=state.line||'';d.station=state.station||'';d.slide=String(state.slide);d.motion=state.dir>0?'forward':state.dir<0?'reverse':'still';d.muted=String(muted);d.player=dash.playing?'playing':'paused';d.renderer=park?.software?'canvas':'webgl'}
function stopExhibit(){stopVideo();state.station=null;state.slide=0;park?.select(null,0)}
function center(){aimYaw=Math.round(yaw/(2*Math.PI))*2*Math.PI;aimPitch=0}
function home(announce=true){stopExhibit();Object.assign(state,{line:null,at:0,speed:0,slope:0,dir:0,target:0,travelled:0});center();dirty=true;status();if(announce)speak('Стартовая развилка. Влево — коммерческие, вправо — личные проекты.')}
function path(){return park.lines[state.line||'a']}
function arrive(){state.at=state.target;state.dir=0;state.speed=0;state.slope=0;sound.cue('stop');
 if(state.at===0){home();return}
 const idx=path().stops.findIndex(v=>Math.abs(v-state.at)<1e-6);state.station=data.lines[state.line][idx];state.slide=0;railMedia.current(state.station);park.select(state.station,0);status();dirty=true;speak('Станция '+data.projects[state.station].title+'. Влево и вправо — медиа. Enter — воспроизвести.')}
function move(dir){if(!park||!state.line){speak('Выберите ветку, потянув джойстик влево или вправо.');return}if(state.dir===dir)return;
 const available=[0,...path().stops],eps=.000001;const dest=dir>0?available.find(v=>v>state.at+eps):available.slice().reverse().find(v=>v<state.at-eps);
 if(dest===undefined){speak(dir>0?'Конечная остановка. Поехать обратно можно вниз.':'Вагонетка уже на старте.');if(state.at<eps&&dir<0)home();return}
 stopExhibit();state.dir=dir;state.target=dest;state.travelled=0;state.speed=0;dirty=true;status();if(less.matches)arrive();
}
function leverAction(k){if(k==='up'||k==='down'){move(k==='up'?1:-1);return}if(state.station){stopVideo();state.slide=(state.slide+(k==='left'?3:1))%4;park.select(state.station,state.slide);status();dirty=true;sound.cue('slide');speak(state.slide?'Изображение '+state.slide+' из трёх':'Видео');return}
 if(!state.line){state.line=k==='left'?'a':'b';sound.cue('switch');move(1);return}
 speak('Переключать ветки можно на старте, листать медиа — на остановке.')}
function button(k){sound.unlock();sound.cue('button');press=k;setTimeout(()=>{if(press===k){press='';dirty=true}},170);dirty=true;
 if(k==='reset')home();else if(k==='audio'){muted=!muted;sound.setMute(muted);try{localStorage.setItem('switchyard-muted',muted?'1':'0')}catch(e){}speak(muted?'Звук выключен':'Звук включён');status()}else if(k==='video'||k==='board')toggleVideo();
}
let lastTime=0;
function tick(now){const dt=lastTime?Math.min(.095,(now-lastTime)/1000):.016;lastTime=now;requestAnimationFrame(tick);if(!park||document.hidden||parkPage.hidden)return;
 if(state.dir){const {curve,L,loop}=path(),tumbling=state.at>=loop[0]&&state.at<=loop[1],remaining=Math.abs(state.target-state.at)*L,dy=curve.getTangentAt(state.at).y*state.dir,desired=Math.min(tumbling?27:34,12+state.travelled*3.1,7+remaining*1.14)-Math.max(0,dy)*4+Math.max(0,-dy)*5;
  state.speed+=(Math.max(6,desired)-state.speed)*(1-Math.exp(-dt*7));const dist=state.speed*dt;state.travelled+=dist;state.slope=dy;
  if(dist>=remaining)arrive();else state.at+=state.dir*dist/L;
 }
 const fac=1-Math.exp(-dt*15),spring=1-Math.exp(-dt*23);yaw+=(aimYaw-yaw)*fac;pitch+=(aimPitch-pitch)*fac;
 if(Math.abs(yaw-aimYaw)<.001)yaw=aimYaw;if(Math.abs(pitch-aimPitch)<.001)pitch=aimPitch;
 posX+=(stickX-posX)*spring;posY+=(stickY-posY)*spring;if(Math.abs(posX-stickX)<.001)posX=stickX;if(Math.abs(posY-stickY)<.001)posY=stickY;
 Object.assign(dash,{stickX:posX,stickY:posY,mode:state.station?'СТАНЦИЯ '+data.projects[state.station].code:!state.line?'СТАРТОВАЯ РАЗВИЛКА':(state.dir<0?'НАЗАД · ':'ВПЕРЁД · ')+state.line.toUpperCase(),speed:Math.round(state.speed*3.6),muted,pressed:press,video:nowIsVideo()});
 if(park.draw(state.line||'a',state.at,less.matches,Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch,dash,dt,dirty))refreshAim();dirty=false;sound.update(state.speed,state.slope);
}
let grab=null,lockWanted=false,softLook=false,lastPoint=null;
const hasLock=()=>document.pointerLockElement===host;
const actionable=k=>k==='video'||k==='board'?(nowIsVideo()?k:''):k;
function refreshAim(){if(!park)return;const locked=hasLock(),k=actionable(park.hit()),hand=k?'true':'false';if(aim.dataset.hand!==hand)aim.dataset.hand=hand;aim.hidden=softLook&&!locked;host.dataset.locked=String(locked);if(locked)host.dataset.hover=k}
function identify(e){return actionable(hasLock()?park?.hit():park?.hit(e.clientX,e.clientY))||''}
function fallbackLook(){lockWanted=false;softLook=true;hint.hidden=true;speak('Обзор мышью включён. Стрелки остаются доступны.')}
function askLock(){if(hasLock()||lockWanted)return;lockWanted=true;
 try{const attempt=host.requestPointerLock?.();if(!host.requestPointerLock){fallbackLook();return}attempt?.catch(()=>{if(!hasLock())fallbackLook()});setTimeout(()=>{if(lockWanted&&!hasLock())fallbackLook()},950)}catch(e){fallbackLook()}
}
document.addEventListener('pointerlockchange',()=>{lockWanted=false;lastPoint=null;const yes=hasLock();host.dataset.locked=String(yes);hint.hidden=yes;if(yes){softLook=false;speak('Мышь захвачена. Escape освобождает курсор.');refreshAim();return}if(grab&&grab.pointer==='mouse'){grab=null;stickX=stickY=0;press='';host.dataset.grab='';dirty=true}refreshAim()});
document.addEventListener('pointerlockerror',()=>{if(lockWanted&&!hasLock())fallbackLook()});
// The camera faces local -Z: negative yaw looks right, negative pitch looks down.
function look(dx,dy,m){aimYaw-=clamp(dx,-260,260)*m;aimPitch=clamp(aimPitch-clamp(dy,-200,200)*m,-1.23,1.08)}
host.addEventListener('pointerdown',e=>{if(grab||!park||e.button!==0)return;e.preventDefault();host.focus({preventScroll:true});sound.unlock();
 const kind=identify(e)||'look';
 // The initial click on the ride starts pointer lock; touch still works directly.
 if(e.pointerType==='mouse'&&!hasLock()&&!softLook&&kind==='look'){askLock();return}
 grab={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,kind,queued:'',moved:false,dx:0,dy:0,pointer:e.pointerType};if(!hasLock())host.setPointerCapture(e.pointerId);host.dataset.grab=kind;
 if(kind==='lever')sound.cue('grab');if(kind==='audio'||kind==='video'||kind==='reset'){press=kind;dirty=true}
});
function direction(x,y){return Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down')}
document.addEventListener('pointermove',e=>{
 const locked=hasLock();if(!locked&&!grab&&!host.contains(e.target))return;
 if(!grab){if(!locked)host.dataset.hover=identify(e);if(e.pointerType==='mouse'&&(locked||softLook)){
   const dx=locked?e.movementX:lastPoint?e.clientX-lastPoint.x:0,dy=locked?e.movementY:lastPoint?e.clientY-lastPoint.y:0;
   look(dx,dy,.0042);lastPoint={x:e.clientX,y:e.clientY};
  }return}
 if(e.pointerId!==grab.id)return;
 const dx=locked?e.movementX:e.clientX-grab.lastX,dy=locked?e.movementY:e.clientY-grab.lastY;
 grab.dx+=dx;grab.dy+=dy;const x=grab.dx,y=grab.dy,threshold=e.pointerType==='touch'?21:17;
 if(grab.kind==='lever'){const radius=e.pointerType==='touch'?56:51;stickX=clamp(x/radius,-1,1);stickY=clamp(y/radius,-1,1);const queued=Math.max(Math.abs(x),Math.abs(y))>threshold?direction(x,y):'';if(queued&&queued!==grab.queued)sound.cue('detent');grab.queued=queued}
 else if(grab.kind==='look'){look(dx,dy,e.pointerType==='touch'?.0061:.0042);grab.moved=true}
 else if(Math.max(Math.abs(x),Math.abs(y))>14){grab.moved=true;press=''}
 grab.lastX=e.clientX;grab.lastY=e.clientY;lastPoint={x:e.clientX,y:e.clientY};
});
function release(e,commit){if(!grab||e.pointerId!==grab.id)return;const g=grab;grab=null;host.dataset.grab='';if(!hasLock()&&host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);
 stickX=stickY=0;press='';dirty=true;if(!commit)return;if(g.kind==='lever'&&g.queued)leverAction(g.queued);else if(!g.moved&&g.kind!=='look'&&g.kind!=='lever')button(g.kind);
}
document.addEventListener('pointerup',e=>release(e,true));document.addEventListener('pointercancel',e=>release(e,false));host.addEventListener('lostpointercapture',e=>release(e,false));host.addEventListener('pointerleave',()=>{if(!grab&&!hasLock()){host.dataset.hover='';lastPoint=null}});host.addEventListener('contextmenu',e=>e.preventDefault());
host.addEventListener('dblclick',e=>{if(e.pointerType!=='mouse'&&!identify(e))center()});

const keyDir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
let keyTimer=0;
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&hasLock()){e.preventDefault();document.exitPointerLock();return}if(!park||parkPage.hidden||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('a,button,input,textarea,video'))return;
 const k=keyDir[e.code];if(k){e.preventDefault();sound.unlock();if(e.shiftKey){if(k==='left'||k==='right')aimYaw+=k==='left'?.18:-.18;else aimPitch=clamp(aimPitch+(k==='up'?.16:-.16),-1.23,1.08);return}if(e.repeat)return;stickX=k==='left'?-.94:k==='right'?.94:0;stickY=k==='up'?-.94:k==='down'?.94:0;clearTimeout(keyTimer);keyTimer=setTimeout(()=>stickX=stickY=0,190);sound.cue('detent');leverAction(k);return}
 if(['Enter','Space','Home','KeyM','KeyC'].includes(e.code)){e.preventDefault();if(e.repeat)return;if(e.code==='KeyC')center();else button(e.code==='Home'?'reset':e.code==='KeyM'?'audio':'video')}
});
host.querySelector('canvas')?.addEventListener('webglcontextlost',e=>{e.preventDefault();try{park.switchToSoftware();dirty=true;status()}catch(error){park=null;document.querySelector('#fallback').hidden=false}});
function textLink(a,text,url){a.href=url;a.target='_blank';a.rel='noopener';a.textContent=text;return a}
const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a};
const index=document.querySelector('#indexRows');for(const [line,ids] of Object.entries(data.lines)){
 const h=el('h3',line==='a'?'Линия A / Коммерческие':'Линия B / Личные');h.className='read-section';index.append(h);
 for(const id of ids){const p=data.projects[id],item=el('details');item.className='read-case';item.append(el('summary',p.code+' · '+p.title),el('p',p.desc));const row=el('div');for(let i=1;i<=3;i++){const im=el('img');im.loading='lazy';im.alt=p.title+(p.diagram?' — поясняющая схема ':' — кадр галереи ')+i;im.src='media/'+id+'-'+i+'.webp';row.append(im)}item.append(row);if(p.diagram)item.append(el('small','Схемы для портфолио, не игровые кадры.'));const links=el('p');if(p.url)links.append(textLink(el('a'),'Страница игры ↗',p.url),textLink(el('a'),'Полный трейлер ↗',p.trailer));else links.append(textLink(el('a'),'Подробнее в резюме ↗',data.cv));item.append(links);index.append(item)}
}
function reading(open){parkPage.hidden=open;read.hidden=!open;if(open){if(hasLock())document.exitPointerLock();media.pause();sound.update(0,0);document.querySelector('#leaveReading').focus()}else{host.focus({preventScroll:true});dirty=true}}
document.querySelector('#reading').onclick=e=>{e.preventDefault();reading(true)};document.querySelector('#leaveReading').onclick=()=>reading(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden)media.pause()});
status();requestAnimationFrame(tick);
})();
