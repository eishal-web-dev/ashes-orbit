let archiveRequest,lookup
function clearSearch(){
 lookup?.abort()
 $('matches').textContent=''
 $('search').disabled=false
}
function pointAt(x=Math.floor(frames[current].w/2),y=Math.floor(frames[current].h/2),label='Frame center'){
 const f=frames[current],p=position(f,x,y)
 clearSearch()
 $('ra').value=p?p.ra.toFixed(7):''
 $('dec').value=p?p.dec.toFixed(7):''
 $('utc').value=epoch(f)
 $('skyInfo').textContent=f.synthetic?'Simulated pixels have no sky position. Try the catalog example separately.':
 label+' · frame '+(current+1)+' · pixel ('+x+', '+y+') · '+(p?(f.solution?'TAN fit · '+f.solution.n+' stars · RMS '+f.solution.rms.toFixed(2)+' px':p.approx?'Approximate TAN coordinates only. DSS plate distortion omitted.':'TAN coordinates from FITS. Click the image to change position.'):'No supported WCS. Enter independent J2000 coordinates manually.')+(f.minutes?' Midpoint assumes 65 minutes of exposure.':f.header?.['DATE-OBS']&&!f.header?.EXPTIME&&!f.header?.['DATE-AVG']?' Start time only. Correct to midpoint.':'')
}
async function archive(isM13,survey=false){
 archiveRequest?.abort()
 const controller=archiveRequest=new AbortController()
 const names=survey?surveyFiles:isM13?[1,2,3].map(i=>'M13_blue_000'+i+'.fits'):['HorseHead.fits']
 $('loading').textContent='Downloading FITS…'
 stop()
 try{
  const list=await Promise.all(names.map(async name=>{
   const url=survey?'https://raw.githubusercontent.com/heyJatin/Astro.py/main/demo_fits/'+name:'https://raw.githubusercontent.com/astropy/astropy-data/gh-pages/tutorials/FITS-images/'+name
   const response=await fetch(url,{signal:controller.signal})
   if(!response.ok)throw Error('HTTP '+response.status)
   return {...O.fits(await response.arrayBuffer(),name),archive:url,minutes:isM13||survey?null:65}
  }))
  if(controller.signal.aborted)return
  if(survey){
   for(const [i,f] of list.entries()){
    $('loading').textContent='Matching Gaia stars · frame '+(i+1)+' / 4'
    await new Promise(resolve=>setTimeout(resolve,35))
    if(controller.signal.aborted)return
    f.solution={...solveField(f,psStars,position,refine),source:'Gaia DR3 · Pan-STARRS'}
   }
  }
  archiveRequest=null
  setSession(list,false)
  if(survey){
   $('suppress').checked=true;$('observer').value='F51';$('align').checked=true
   $('threshold').value=5;$('threshold').oninput()
   $('sessionName').textContent='Pan-STARRS 1 · asteroid field'
   $('sessionMeta').textContent='19 Nov 2020 · Gaia coordinates · F51 · run detection and inspect T01'
   $('dataBadge').textContent='ARCHIVE FITS'
   return
  }
  $('sessionName').textContent=isM13?'Messier 13 · blue band':'Horsehead Nebula · DSS'
  $('sessionMeta').textContent=isM13?'3 exposures · 5 May 2013 · pixel comparison only':'1 exposure · 22 Dec 1990 · click the image for RA and Dec'
  $('dataBadge').textContent='ARCHIVE FITS'
  $('loading').textContent=''
 }catch(err){
  if(!controller.signal.aborted)$('loading').textContent=survey?'Survey load or calibration failed. '+err.message:'Archive unavailable. Download the FITS files from the archive link and import locally.'
 }finally{if(controller===archiveRequest)$('loading').textContent=controller.signal.aborted?'':$('loading').textContent}
}
$('survey').onclick=()=>archive(false,true)
$('m13').onclick=()=>archive(true)
$('horse').onclick=()=>archive(false)
function pixel(e){
 const f=frames[current],r=sky.getBoundingClientRect(),s=Math.min(r.width/f.w,r.height/f.h)
 const shift=mode==='diff'?shifts[current]:null
 const x=Math.floor((e.clientX-r.left-(r.width-f.w*s)/2)/s)+(shift?.dx||0)
 const y=Math.floor((e.clientY-r.top-(r.height-f.h*s)/2)/s)+(shift?.dy||0)
 if(x>=0&&y>=0&&x<f.w&&y<f.h)return {x,y,p:position(f,x,y)}
}
const oldMove=sky.onmousemove
sky.onmousemove=e=>{
 const hit=pixel(e)
 if(!hit){$('coord').textContent='';return}
 oldMove(e)
 if(hit.p)$('coord').textContent='RA '+hit.p.ra.toFixed(6)+'°  Dec '+hit.p.dec.toFixed(6)+'°'+(hit.p.approx?' ~':'')
}
sky.onclick=e=>{
 const hit=pixel(e)
 if(!hit)return
 stop();pointAt(hit.x,hit.y,'Selected pixel')
 $('catalog').scrollIntoView({block:'nearest'})
}
$('example').onclick=()=>{
 stop();clearSearch()
 $('ra').value='245.0508175';$('dec').value='-19.9817206'
 $('utc').value='2020-05-31T00:00';$('observer').value='500';$('radius').value=30;updateResearch()
 $('skyInfo').textContent='Independent catalog example · expected object 2013 PW139. This position is unrelated to the displayed image.'
}
$('cone').oninput=()=>{clearSearch();$('skyInfo').textContent='Edited query · verify J2000 coordinates, UTC and MPC code.'}
$('cone').onsubmit=async e=>{
 e.preventDefault();stop();clearSearch()
 const controller=lookup=new AbortController(),out=$('matches')
 const timeout=setTimeout(()=>controller.abort('timeout'),60000)
 try{
  const url=catalogURL(+$('ra').value,+$('dec').value,$('utc').value,$('observer').value,+$('radius').value)
  $('search').disabled=true;out.textContent='Checking predicted positions…'
  const response=await fetch(url,{signal:controller.signal})
  if(!response.ok)throw Error('HTTP '+response.status)
  const raw=await response.text()
  if(controller.signal.aborted)return
  if(response.status===204){out.textContent='SkyBoT returned no objects in this radius. This does not establish a discovery.';return}
  if(!raw.trim()){out.textContent='SkyBoT returned an empty response. No identification could be verified.';return}
  const rows=JSON.parse(raw)
  if(!Array.isArray(rows)||rows.some(r=>!r.Name||!Number.isFinite(r['d (arcsec)'])))throw Error('Unexpected catalog response')
  rows.sort((a,b)=>a['d (arcsec)']-b['d (arcsec)'])
  out.textContent=rows.length?'Nearby predictions · compare motion across frames before assigning identity.':'No predictions returned in this radius. This does not establish a discovery.'
  for(const r of rows.slice(0,20)){
   const line=document.createElement('div')
   line.textContent=(r.Num?'('+r.Num+') ':'')+r.Name+' · '+r['d (arcsec)']+'″ away · '+r.Class+' · V '+(r['VMag (mag)']??'—')+' · motion (RA, Dec) '+r['dRA (arcsec/h)']+', '+r['dDEC (arcsec/h)']+' ″/h'
   out.append(line)
  }
  if(rows.length>20)out.append('Showing the nearest 20 of '+rows.length+'.')
 }catch(err){if(!controller.signal.aborted||controller.signal.reason==='timeout')out.textContent='Lookup unavailable. Check the time and observatory code or retry later. No match decision was made.'}
 finally{clearTimeout(timeout);if(lookup===controller)$('search').disabled=false}
}
function applyFit(f,solution){
 f.solution=solution
 for(const c of candidates)if(frames[c.frame]===f)c.sky=position(f,c.x,c.y)
 rebuild();draw();table();pointAt()
 $('fitStatus').textContent=solution?'Frame '+(current+1)+' · '+solution.n+' stars · RMS '+solution.rms.toFixed(2)+' px. Fit residual only. Verify independently.':'Original header restored.'
}
async function calibrate(patterns){
 stop()
 const f=frames[current],file=$('stars').files[0]
 try{
  const survey=surveyFiles.includes(f.name)
  if(!file&&!survey&&f.name!=='HorseHead.fits')throw Error('Choose a star CSV for the image field.')
  if(file?.size>2000000)throw Error('Use a CSV smaller than 2 MB.')
  const csv=file?await file.text():survey?psStars:horseStars
  if(f!==frames[current])return
  applyFit(f,{...(patterns?solveField(f,csv,position,refine):refine(f,csv,position)),source:file?.name||(survey?'Gaia DR3 Pan-STARRS':'Gaia DR3 Horsehead')})
 }catch(e){$('fitStatus').textContent=e.message}
}
$('patterns').onclick=()=>calibrate(true)
$('solve').onclick=()=>calibrate(false)
$('restore').onclick=()=>{stop();applyFit(frames[current],null)}
setSession(frames,true)
