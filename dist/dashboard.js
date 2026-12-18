function updateResearch(){
 $('research').hidden=!scanDone
 if(!scanDone)return
 const code=$('observer').value.trim().toUpperCase(),radius=+$('radius').value
 for(const t of tracks){
  t.screen=screenTrack(t,t.points.map(pointFor),code,radius)
  $('stage'+t.id).textContent=t.screen
 }
 const num=s=>tracks.filter(t=>t.screen===s).length
 const checked=num('Catalog candidate')+num('Follow up')+num('Inspect residuals')
 const reviewed=candidates.filter(c=>c.status!=='Unreviewed').length
 const linked=candidates.filter(c=>c.track).length
 const stats=[['Linked peaks',linked+' / '+candidates.length],['Tracks checked',checked+' / '+tracks.length],['Catalog candidates',num('Catalog candidate')],['Follow up',num('Follow up')],['Peaks reviewed',reviewed+' / '+candidates.length]]
 $('stats7').innerHTML=stats.map(([k,v])=>'<div><b>'+v+'</b><span>'+k+'</span></div>').join('')
 const counts=frames.map((_,i)=>candidates.filter(c=>c.frame===i))
 const max=Math.max(1,...counts.map(a=>a.length))
 $('bars7').innerHTML=counts.map((list,i)=>{
  const n=list.filter(c=>c.track).length
  return '<button data-frame="'+i+'" class="bar7"><span>F'+fmt(i+1)+'</span><span class="rail7"><i style="width:'+100*list.length/max+'%"></i><em style="width:'+100*n/max+'%"></em></span><span>'+n+' / '+list.length+'</span></button>'
 }).join('')
 const pending=tracks.filter(t=>t.screen==='Follow up')
 $('queue7').innerHTML=pending.length?'Inspect unmatched tracks '+pending.map(t=>'<button class="ghost" data-focus="'+t.points[0].id+'">'+t.id+'</button>').join(' '):'No tracks currently meet the follow-up criteria.'
}
function resetAdes(){
 const list=synthetic?[]:tracks.filter(eligibleTrack)
 $('xmlTrack').innerHTML=list.map(t=>'<option>'+t.id+'</option>').join('')
 $('xmlSave').disabled=!list.length
 $('xmlStatus').textContent=list.length?'Verify the times, station, calibration and detector before exporting.':'Requires a timed, calibrated track from real images.'
 $('withContext').checked=false
 $('withContext').disabled=!!frames[0]?.archive
 $('contextFields').hidden=true
 $('xmlCat').value=frames.every(f=>f.solution?.source?.startsWith('Gaia DR3'))?'Gaia3':''
 $('xmlMode').value=frames[0]?.archive&&surveyFiles.includes(frames[0].name)?'CCD':''
}
$('withContext').onchange=()=>{$('contextFields').hidden=!$('withContext').checked}
$('xmlSave').onclick=()=>{
 try{
  const t=tracks.find(t=>t.id===$('xmlTrack').value)
  if(synthetic||!t||!eligibleTrack(t))throw Error('Choose a real, calibrated track.')
  const code=$('observer').value.trim().toUpperCase()
  if(frames[0].archive&&surveyFiles.includes(frames[0].name)&&code!=='F51')throw Error('Use F51 for these Pan-STARRS observations.')
  const context=$('withContext').checked&&!frames[0].archive?Object.fromEntries(['submitter','measurer','design','aperture','detector'].map(k=>[k,$('xml'+k).value.trim()])):null
  const xml=adesXML(t.points.map(pointFor),{code,mode:$('xmlMode').value,cat:$('xmlCat').value.trim(),context})
  download('ashes-orbit-'+t.id+'-draft.xml',xml,'application/xml')
  $('xmlStatus').textContent='Generated '+t.points.length+' observations for '+t.id+' · '+code+' · local draft only.'
 }catch(e){$('xmlStatus').textContent=e.message}
}
for(const key of ['observer','radius'])$(key).addEventListener('input',updateResearch)
