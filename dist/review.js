let tracks=[],scanSettings=null,trackLookup=null
const palette=['#ffce79','#86c9ff','#dda4ff','#94eda4']
const pointFor=p=>candidates.find(c=>c.id===p.id)
function rebuild(){
 trackLookup?.abort()
 trackLookup=null
 $('mapChoice').value=''
 $('batchInfo').textContent=''
 $('cancelMatch').hidden=true
 tracks=linkMotion(candidates,shifts,frames.map(epoch))
 for(const c of candidates)c.track=null
 for(const t of tracks){
  for(const p of t.points)pointFor(p).track=t.id
  t.priority=priority(t,frames.length)
  if(eligibleTrack(t)&&frames.every((f,i)=>f.archive&&f.name===surveyFiles[i])&&$('observer').value==='F51'){
   const radius=+$('radius').value
   if(radius>=1&&radius<=1200)try{
    t.catalog={source:'SkyBoT snapshot',code:'F51',radius,matches:snapshot(t.points.map(pointFor),radius)}
   }catch{ /* Live lookup remains available outside the saved field. */ }
  }
 }
 tracks.sort((a,b)=>b.priority-a.priority)
 renderTracks()
}
function renderTracks(){
 $('trackCount').textContent=tracks.length
 $('paper').disabled=$('trackReport').disabled=!scanDone
 $('batch').disabled=!tracks.some(eligibleTrack)
 $('trackRows').innerHTML=tracks.length?tracks.map((t,i)=>{
  const eligible=t.timed&&t.points.every(p=>pointFor(p).sky)
  return '<div class="trajectory"><div><strong style="color:'+palette[i%4]+'">'+t.id+'</strong> · <b id="stage'+t.id+'"></b> · Priority '+t.priority+'/100 · '+t.points.length+' positions · '+t.speed.toFixed(3)+' '+t.unit+' · RMS '+t.rms.toFixed(2)+' px<div class="muted">'+(t.timed?'Elapsed time':'Assumes equal intervals')+' · '+(eligible?'Check UTC and MPC code below before matching.':'Matching needs sky coordinates and increasing UTC times.')+'</div></div><div class="steps">'+t.points.map(p=>'<button class="ghost" data-focus="'+p.id+'">Frame '+(p.frame+1)+'</button>').join('')+'</div>'+(eligible?'<button class="ghost" data-match="'+t.id+'">Match live</button>':'')+'<div class="match" id="result'+t.id+'"></div></div>'
 }).join(''):'<div class="empty">'+(!scanDone?'Run motion detection to link positions across three or more frames.':frames.length<3?'Import at least three exposures for tracking.':'No consistent paths met the motion criteria.')+'</div>'
 for(const t of tracks)$('result'+t.id).textContent=matchText(t)
 $('batchInfo').textContent=tracks.some(eligibleTrack)?'Live checks send positions and times to SkyBoT. Verify MPC code and radius below.':'Matching requires timed tracks with sky coordinates.'
 refreshMap();updateResearch();resetAdes()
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
$('trackReport').onclick=()=>{
 const rows=['Ashes Orbit 0.8 | Observation review',new Date().toISOString(),synthetic?'SIMULATION':frames[0].archive?'ARCHIVE FITS':'LOCAL IMAGES','Preliminary screening only. No verified identities or discoveries.','Threshold '+scanSettings.sigma+' sigma | stationary-star suppression '+!!scanSettings.suppress+' | translation estimation '+scanSettings.align,'Coordinates use zero-based display pixels. Velocities use registered pixels with positive Y downward.','',...frames.map((f,i)=>[i+1,f.name,epoch(f)||'UTC unavailable',JSON.stringify(shifts[i]),f.archive||'',f.solution?JSON.stringify(f.solution):''].join(' | ')),'',tracks.length+' tracks, '+candidates.length+' peaks']
 for(const t of tracks)rows.push(t.id+' | '+t.screen+' | priority '+t.priority+' | '+t.points.map(p=>p.id).join(' → ')+' | vx '+t.vx.toFixed(4)+' vy '+t.vy.toFixed(4)+' '+t.unit+' | RMS '+t.rms.toFixed(3)+' px',t.catalog?'SkyBoT comparison '+JSON.stringify(t.catalog):'Catalog comparison unavailable or not run')
 for(const c of candidates)rows.push([c.id,c.status,'frame '+(c.frame+1),'x '+c.x,'y '+c.y,c.snr.toFixed(2)+' sigma','shape '+(c.shape??'unavailable'),c.sky?JSON.stringify(c.sky):'No WCS'].join(' | '))
 download('ashes-orbit-review.txt',rows.join('\n'),'text/plain')
}
