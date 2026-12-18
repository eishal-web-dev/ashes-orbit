const eligibleTrack=t=>t.timed&&t.points.every(p=>pointFor(p).sky&&pointFor(p).utcEstimate)
function matchText(t){
 const cat=t.catalog
 if(!cat)return 'No comparison yet.'
 const label=cat.source+' · MPC '+cat.code+' · '+cat.radius+'″ · '
 if(cat.error)return label+cat.error
 if(!cat.matches.length)return label+'No shared prediction across every position. This does not establish a discovery.'
 return label+'Possible matches across all '+t.points.length+' positions · '+cat.matches.map(m=>(m.number?'('+m.number+') ':'')+m.name+' · RMS '+m.rms.toFixed(2)+'″ · offsets '+m.offsets.map(x=>x.toFixed(2)+'″').join(' / ')).join(' • ')
}
async function matchTracks(list){
 if(trackLookup||!list.length)return
 const code=$('observer').value.trim().toUpperCase(),radius=+$('radius').value
 const status=$('batchInfo')
 if(!/^[A-Z0-9]{3}$/.test(code)||!(radius>=1&&radius<=1200)){status.textContent='Check the MPC code and radius below.';return}
 const control=trackLookup=new AbortController()
 const busy=value=>{
  $('cancelMatch').hidden=!value
  $('batch').disabled=value
  document.querySelectorAll('[data-match]').forEach(b=>b.disabled=value)
 }
 busy(true)
 let checked=0,failed=0
 try{
  for(const t of list){
   if(control.signal.aborted)break
   const groups=[],out=$('result'+t.id)
   try{
    for(const p of t.points){
     const c=pointFor(p)
     status.textContent=t.id+' · position '+(groups.length+1)+' of '+t.points.length+' · '+checked+' completed'
     const req=new AbortController(),cancel=()=>req.abort()
     control.signal.addEventListener('abort',cancel)
     const timer=setTimeout(cancel,30000)
     try{
      const response=await fetch(catalogURL(c.sky.ra,c.sky.dec,c.utcEstimate,code,radius),{signal:req.signal})
      if(!response.ok)throw Error()
      groups.push(response.status===204?[]:await response.json())
     }finally{clearTimeout(timer);control.signal.removeEventListener('abort',cancel)}
     if(control.signal.aborted)break
    }
    if(control.signal.aborted)break
    const matches=allPositions(groups,radius)
    t.lookupFailed=false
    t.catalog={source:'SkyBoT live',code,radius,matches,checkedAt:new Date().toISOString()}
    out.textContent=matchText(t)
    checked++
   }catch{
    if(control.signal.aborted)break
    t.lookupFailed=true
    failed++
    out.textContent='Live check failed. '+matchText(t)
   }
  }
 }finally{
  if(trackLookup===control){
   trackLookup=null;busy(false);updateResearch()
   status.textContent=(control.signal.aborted?'Stopped · ':'')+checked+' checked · '+failed+' failed · '+list.length+' requested · MPC '+code+' · '+radius+'″'
  }
 }
}
$('cancelMatch').onclick=()=>trackLookup?.abort()
$('batch').onclick=()=>matchTracks(tracks.filter(eligibleTrack))
$('trackRows').addEventListener('click',e=>{
 if(e.target.dataset.match)matchTracks(tracks.filter(t=>t.id===e.target.dataset.match))
})
function refreshMap(){
 const available=tracks.filter(t=>t.points.every(p=>pointFor(p).sky))
 $('atlas').hidden=!available.length
 if(!available.length)return
 const select=$('mapChoice'),previous=select.value
 select.innerHTML='<option value="">All tracks</option>'+available.map(t=>'<option>'+t.id+'</option>').join('')
 select.value=available.some(t=>t.id===previous)?previous:''
 const list=available.filter(t=>!select.value||t.id===select.value)
 const points=list.flatMap(t=>t.points.map(pointFor))
 const {scale,xy}=projectField(points.map(c=>c.sky))
 const length=10**Math.floor(Math.log10(100/scale))
 let body='<path d="M32 58V24l-4 7m4-7 4 7M32 58H12l6-4m-6 4 6 4" fill="none" stroke="#a8cad8"/><text x="41" y="33">N</text><text x="9" y="80">E</text><path stroke="#a8cad8" d="M30 301h'+(length*scale)+'"/><text x="30" y="291">'+length+'″</text>'
 let offset=0
 for(const t of list){
  const color=palette[tracks.indexOf(t)%4],seq=xy.slice(offset,offset+t.points.length)
  body+='<polyline fill="none" stroke="'+color+'" stroke-width="2" points="'+seq.map(p=>p.x+','+p.y).join(' ')+'"/><text x="'+seq[0].x+'" y="'+(seq[0].y-16)+'" text-anchor="middle" style="fill:'+color+'">'+t.id+'</text>'
  for(const p of seq){
   const c=points[offset++]
   body+='<circle data-point="'+c.id+'" cx="'+p.x+'" cy="'+p.y+'" r="7" stroke="'+color+'" stroke-width="2" fill="#10213a"><title>'+t.id+' · Frame '+(c.frame+1)+'</title></circle>'
  }
 }
 $('plot').innerHTML='<svg viewBox="0 0 740 320" aria-label="Local sky offsets in arcseconds">'+body+'</svg><div class="steps">'+points.map(c=>'<button class="ghost" data-point="'+c.id+'">'+c.track+' · F'+(c.frame+1)+'</button>').join('')+'</div>'
 describePoint(points[0])
}
function describePoint(c){
 $('readout').innerHTML=c.track+' · F'+(c.frame+1)+' · RA '+c.sky.ra.toFixed(6)+'° · Dec '+c.sky.dec.toFixed(6)+'° · '+(c.utcEstimate?escapeHtml(c.utcEstimate)+' UTC':'Time unavailable')+' <button class="ghost" data-focus="'+c.id+'">Inspect image</button>'
 document.querySelectorAll('#plot circle').forEach(el=>el.setAttribute('fill',el.dataset.point===c.id?'white':'#10213a'))
}
$('mapChoice').onchange=refreshMap
$('plot').addEventListener('click',e=>{
 const c=candidates.find(c=>c.id===e.target.dataset.point)
 if(c)describePoint(c)
})
function observationReport(){
 const esc=escapeHtml
 const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 const row=c=>[c.id,c.frame+1,c.utcEstimate||'—',c.x,c.y,c.sky?.ra.toFixed(7),c.sky?.dec.toFixed(7),c.snr.toFixed(2),c.source?.toFixed(3),c.status]
 const fields=['ID','Frame','UTC estimate','X','Y','RA (°)','Dec (°)','Peak / noise','Source','Review']
 const origin=synthetic?'SIMULATED DATA':frames[0].archive?'PUBLIC ARCHIVE':'LOCAL IMAGES'
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ashes Orbit | Observation report</title><style>body{max-width:1050px;margin:4% auto;padding:0 20px;color:#163149;font:15px/1.55 system-ui}small,h2{color:#096661}h1{border-bottom:3px solid #097970}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:6px;text-align:left;border-bottom:1px solid #bccbd4;overflow-wrap:anywhere}th{background:#edf6f5}section,tr{break-inside:avoid}@media print{body{padding:0;font-size:10pt}table{font-size:8pt}@page{size:landscape}}</style><body>'+
 '<small>ASHES ORBIT 0.7 · '+origin+' · '+new Date().toISOString()+'</small><h1>Observation report</h1>'+
 '<p>'+frames.length+' frames · '+candidates.length+' peaks · '+tracks.length+' tracks. Preliminary review only. Catalog coincidences do not confirm identity or discovery.</p>'+
 '<p>Threshold '+scanSettings.sigma+' σ · registration '+scanSettings.align+' · stationary-star suppression '+scanSettings.suppress+'. Display pixels start at the upper left, zero-based. Times are header estimates. Verify timing and astrometry before use.</p>'+
 table(['Frame','Source','UTC estimate','Shift (px)','Sky calibration'],frames.map((f,i)=>[i+1,f.archive||f.name,epoch(f)||'—',shifts[i].dx+', '+shifts[i].dy,f.solution?f.solution.source+' · '+f.solution.n+' stars · '+f.solution.rms.toFixed(2)+' px RMS':position(f,f.w>>1,f.h>>1)?'TAN header':'Unavailable']))+
 '<h2>Tracks in review order</h2><p>Priority combines coverage (45%), linear fit (40%) and increasing timestamps (15%). It is a review aid. Catalog offsets follow frame order.</p>'+
 tracks.map(t=>'<section><h3>'+t.id+' · '+esc(t.screen)+' · '+t.priority+'/100 · '+t.speed.toFixed(4)+' '+t.unit+' · fit RMS '+t.rms.toFixed(3)+' px</h3><p>'+esc(matchText(t))+' '+esc(t.catalog?.checkedAt||'')+'</p>'+table(fields,t.points.map(p=>row(pointFor(p))))+'</section>').join('')+
 '<h2>Unlinked peaks</h2>'+table(fields,candidates.filter(c=>!c.track).map(row))+'</body></html>'
}
$('paper').onclick=()=>download('ashes-orbit-observations.html',observationReport(),'text/html')
