/* A classic script is allowed when index.html is opened over file:.
   Register only the current exhibit, then convert bytes to same-origin blob URLs. */
(()=>{
const offline=location.protocol==='file:',items=new Map(),pending=new Map(),urls=new Map();let startup='';
window.registerSwitchyardMedia=(id,records)=>items.set(id,records);
function load(id){if(!offline)return Promise.resolve();if(items.has(id))return Promise.resolve();
 if(pending.has(id))return pending.get(id);
 const job=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='media/offline/'+id+'.js';s.onload=()=>{s.remove();items.has(id)?resolve():reject(Error('Missing media data'))};s.onerror=()=>{s.remove();reject(Error('Missing local media '+id))};document.head.appendChild(s)});
 pending.set(id,job);job.catch(()=>pending.delete(id));return job
}
function current(id){if(startup!==id){startup=id;if(id)load(id).catch(()=>{})}}
async function url(id,filename){const remote='media/'+filename;if(!offline)return remote;if(urls.has(filename))return urls.get(filename);
 try{await load(id);if(urls.has(filename))return urls.get(filename);const [mime,raw]=items.get(id)[filename],bin=atob(raw),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const u=URL.createObjectURL(new Blob([bytes],{type:mime}));urls.set(filename,u);return u}catch(e){console.warn('Offline asset is missing',filename);return remote}}
window.railMedia={url,current};
})();
