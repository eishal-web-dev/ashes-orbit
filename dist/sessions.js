// Explicit, local checkpoints. Store pixel buffers via IndexedDB structured clone.
;(()=>{
 const fields=['threshold','align','suppress','observer','radius','filterShape','showTracks','overlay','brightness','contrast','speed']
 const labels=['sessionName','sessionMeta','dataBadge','sAlign','alignMeta','runStatus']
 const status=message=>$('saveStatus').textContent=message
 const list=$('savedList')
 const property=el=>el.type==='checkbox'?'checked':'value'
 const capture=()=>({
  version:1,frames,synthetic,current,candidates,shifts,scanSettings,scanDone,mode,zoom,selected,
  controls:fields.map(id=>[id,$(id)[property($(id))]]),
  labels:labels.map(id=>[id,$(id).textContent])
 })
 function restore(s){
  if(s?.version!==1||!s.frames?.[s.current]||!s.frames.every(f=>f.p.length===f.w*f.h))
   throw Error('Cannot read this saved session.')
  setSession(s.frames,s.synthetic)
  for(const [id,value] of s.controls)$(id)[property($(id))]=value
  for(const [id,value] of s.labels)$(id).textContent=value
  ;({current,candidates,shifts,scanSettings,scanDone,mode,zoom,selected}=s)
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===mode))
  for(const id of ['threshold','brightness','contrast'])$(id).oninput()
  // Recompute links and screening. Never carry a prior live catalog miss into follow-up.
  rebuild()
  table()
  setFrame(current)
  const c=candidates.find(c=>c.id===selected&&c.frame===current)
  if(c)pointAt(c.x,c.y,c.id)
 }
 function connect(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('ashes-orbit-lab',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('sessions')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
   req.onblocked=()=>status('Close other Ashes Orbit tabs and retry.')
  })
 }
 async function run(action){
  const buttons=['saveLab','openLab','deleteLab'].map($)
  buttons.forEach(b=>b.disabled=true)
  list.disabled=true
  let db
  try{
   db=await connect()
   function request(method,...args){
    return new Promise((resolve,reject)=>{
     const tx=db.transaction('sessions',['add','delete'].includes(method)?'readwrite':'readonly')
     const q=tx.objectStore('sessions')[method](...args)
     tx.oncomplete=()=>resolve(q.result)
     tx.onabort=()=>reject(tx.error)
    })
   }
   let key=list.value
   if(action==='save'){
    if($('detect').disabled)throw Error('Wait for detection to finish.')
    const name=$('saveName').value.trim()||$('sessionName').textContent
    key=new Date().toISOString()+' · '+name
    await request('add',capture(),key)
    $('saveName').value=''
    status('Saved in this browser.')
   }else if(action==='open'){
    const saved=await request('get',key)
    if(!saved)status('Session no longer available.')
    else if($('detect').disabled)status('Wait for detection to finish.')
    else if(confirm('Replace the current workspace? Unsaved changes will be lost.')){
     restore(saved)
     status('Resumed. Recheck live catalog matches and enter any observation metadata again.')
    }
   }else if(action==='delete'&&confirm('Delete this saved copy? '+key)){
    await request('delete',key)
    status('Saved copy deleted. Current workspace unchanged.')
   }
   const keys=(await request('getAllKeys')).reverse()
   list.replaceChildren(...keys.map(k=>new Option(k.slice(27)+' · '+new Date(k.slice(0,24)).toLocaleString(),k)))
   if(keys.includes(key))list.value=key
   if(!keys.length)list.add(new Option('No saved sessions',''))
  }catch(e){
   status(e.name==='QuotaExceededError'?'Storage full. Delete an old copy or free browser space.':
    e.name==='Error'?e.message:'Browser storage unavailable. Check site permissions or use localhost.')
  }finally{
   db?.close()
   list.disabled=false
   buttons.forEach((b,i)=>b.disabled=i>0&&!list.value)
  }
 }
 for(const action of ['save','open','delete'])$(action+'Lab').onclick=()=>run(action)
 document.querySelector('.savedLab').ontoggle=e=>{if(e.target.open&&!list.disabled)run('list')}
})()
