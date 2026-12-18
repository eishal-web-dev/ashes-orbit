let tracks=[],scanSettings=null,trackLookup=null
const palette=['#ffce79','#86c9ff','#dda4ff','#94eda4']
const pointFor=p=>candidates.find(c=>c.id===p.id)
function rebuild(){
 trackLookup?.abort()
 tracks=linkMotion(candidates,shifts,frames.map(epoch))
 for(const c of candidates)c.track=null
 for(const t of tracks)for(const p of t.points)pointFor(p).track=t.id
 renderTracks()
}
function renderTracks(){
 $('trackCount').textContent=tracks.length
 $('trackReport').disabled=!scanDone
 $('trackRows').innerHTML=tracks.length?tracks.map((t,i)=>{
  const eligible=t.timed&&t.points.every(p=>pointFor(p).sky)
  return '<div class="trajectory"><div><strong style="color:'+palette[i%4]+'">'+t.id+'</strong> · '+t.points.length+' positions · '+t.speed.toFixed(3)+' '+t.unit+' · RMS '+t.rms.toFixed(2)+' px<div class="muted">'+(t.timed?'Elapsed time':'Assumes equal intervals')+' · '+(eligible?'Check UTC and MPC code below before matching.':'Matching needs sky coordinates and increasing UTC times.')+'</div></div><div class="steps">'+t.points.map(p=>'<button class="ghost" data-focus="'+p.id+'">Frame '+(p.frame+1)+'</button>').join('')+'</div>'+(eligible?'<button class="ghost" data-match="'+t.id+'">Match endpoints</button>':'')+'<div class="match" id="result'+t.id+'"></div></div>'
 }).join(''):'<div class="empty">'+(!scanDone?'Run motion detection to link positions across three or more frames.':frames.length<3?'Import at least three exposures for tracking.':'No consistent paths met the motion criteria.')+'</div>'
}
function paths(){
 if(!$('showTracks').checked)return
 const shift=mode==='diff'?null:shifts[current]
 ctx.save()
 const s=Math.max(0.7,sky.width/800)
 tracks.forEach((t,i)=>{
  ctx.strokeStyle=ctx.fillStyle=palette[i%4];ctx.lineWidth=1.6*s
  ctx.beginPath()
  for(const p of t.points)ctx.lineTo(p.x+(shift?.dx||0),p.y+(shift?.dy||0))
  ctx.stroke()
  for(const p of t.points){
   const x=p.x+(shift?.dx||0),y=p.y+(shift?.dy||0)
   ctx.beginPath();ctx.arc(x,y,(current===p.frame?6:3)*s,0,Math.PI*2);ctx.stroke()
   if(p===t.points[0]){ctx.font=13*s+'px monospace';ctx.fillText(t.id,x-32*s,y-8*s)}
  }
 })
 ctx.restore()
}
$('showTracks').onchange=draw
$('trackRows').addEventListener('click',async e=>{
 const id=e.target.dataset.match
 if(!id||trackLookup)return
 const t=tracks.find(t=>t.id===id),out=$('result'+id)
 const code=$('observer').value.trim().toUpperCase(),radius=+$('radius').value
 const control=trackLookup=new AbortController()
 const timeout=setTimeout(()=>control.abort(),75000)
 document.querySelectorAll('[data-match]').forEach(b=>b.disabled=true)
 delete t.catalog
 try{
  const endpoints=[pointFor(t.points[0]),pointFor(t.points.at(-1))]
  const data=[]
  for(const c of endpoints){
   out.textContent='Checking position '+(data.length+1)+' of 2…'
   const response=await fetch(catalogURL(c.sky.ra,c.sky.dec,c.utcEstimate,code,radius),{signal:control.signal})
   if(!response.ok)throw Error()
   const rows=response.status===204?[]:await response.json()
   if(!Array.isArray(rows)||rows.some(r=>!r.Name||!Number.isFinite(r['d (arcsec)'])))throw Error()
   data.push(rows)
  }
  const matches=commonObjects(...data)
  t.catalog={code,radius,matches}
  out.textContent='MPC '+code+' · '+radius+'″ · '+(matches.length?'Possible matches at both ends: '+matches.slice(0,5).map(m=>m.name+' ('+m.startArcsec+'″, '+m.endArcsec+'″)').join(', ')+'. Verify motion separately.':'No shared prediction. This does not establish a discovery.')
 }catch{out.textContent='Could not check both positions. Verify the observatory code, radius and network connection.'}
 finally{clearTimeout(timeout);trackLookup=null;document.querySelectorAll('[data-match]').forEach(b=>b.disabled=false)}
})
$('trackReport').onclick=()=>{
 const rows=['Ashes Orbit 0.5 | Observation review',new Date().toISOString(),synthetic?'SIMULATION':frames[0].archive?'ARCHIVE FITS':'LOCAL IMAGES','Preliminary screening only. No verified identities or discoveries.','Threshold '+scanSettings.sigma+' sigma | stationary-star suppression '+!!scanSettings.suppress+' | translation estimation '+scanSettings.align,'Coordinates use zero-based display pixels. Velocities use registered pixels with positive Y downward.','',...frames.map((f,i)=>[i+1,f.name,epoch(f)||'UTC unavailable',JSON.stringify(shifts[i]),f.archive||'',f.solution?JSON.stringify(f.solution):''].join(' | ')),'',tracks.length+' tracks, '+candidates.length+' peaks']
 for(const t of tracks)rows.push(t.id+' | '+t.points.map(p=>p.id).join(' → ')+' | vx '+t.vx.toFixed(4)+' vy '+t.vy.toFixed(4)+' '+t.unit+' | RMS '+t.rms.toFixed(3)+' px',t.catalog?'SkyBoT endpoint predictions '+JSON.stringify(t.catalog):'Catalog comparison unavailable or not run')
 for(const c of candidates)rows.push([c.id,c.status,'frame '+(c.frame+1),'x '+c.x,'y '+c.y,c.snr.toFixed(2)+' sigma','shape '+(c.shape??'unavailable'),c.sky?JSON.stringify(c.sky):'No WCS'].join(' | '))
 download('ashes-orbit-review.txt',rows.join('\n'),'text/plain')
}
