// Linear motion in the registered pixel plane, using elapsed time when available.
function linkMotion(points,shifts,epochs){
 const times=epochs.map(t=>t?Date.parse(t+'Z')/1000:NaN)
 const timed=times.every((t,i)=>Number.isFinite(t)&&(!i||t>times[i-1]))
 const groups=epochs.map(()=>[])
 for(const c of points){
  if(c.status==='Rejected')continue
  const s=shifts[c.frame]
  groups[c.frame].push({id:c.id,frame:c.frame,x:c.x-s.dx,y:c.y-s.dy,t:timed?times[c.frame]-times[0]:c.frame})
 }
 function fit(seq){
  const n=seq.length,mean=k=>seq.reduce((a,p)=>a+p[k],0)/n
  const t=mean('t'),x=mean('x'),y=mean('y')
  const den=seq.reduce((a,p)=>a+(p.t-t)**2,0)
  const slope=(k,m)=>seq.reduce((a,p)=>a+(p[k]-m)*(p.t-t),0)/den
  const vx=slope('x',x),vy=slope('y',y)
  const distance=p=>Math.hypot(p.x-x-vx*(p.t-t),p.y-y-vy*(p.t-t))
  const rms=Math.sqrt(seq.reduce((a,p)=>a+distance(p)**2,0)/n)
  return {vx,vy,rms,distance}
 }
 const proposals=[]
 for(let i=0;i<groups.length-2;i++)for(const a of groups[i])for(const b of groups[i+1]){
  const step=Math.hypot(a.x-b.x,a.y-b.y)
  if(step<1||step>120)continue
  const seq=[a,b]
  let model=fit(seq)
  for(let j=i+2;j<groups.length;j++){
   let best=null,min=2.5
   for(const p of groups[j]){
    const d=model.distance(p)
    if(d<min){best=p;min=d}
   }
   if(!best)break
   seq.push(best);model=fit(seq)
  }
  if(seq.length<3||model.rms>1.2||Math.hypot(seq.at(-1).x-a.x,seq.at(-1).y-a.y)<3)continue
  const {vx,vy,rms}=model
  proposals.push({points:seq,vx,vy,rms,speed:Math.hypot(vx,vy),unit:timed?'px/s':'px/frame',timed})
 }
 proposals.sort((a,b)=>b.points.length-a.points.length||a.rms-b.rms)
 const used=new Set(),accepted=[]
 for(const p of proposals){
  if(p.points.some(q=>used.has(q.id)))continue
  p.points.forEach(q=>used.add(q.id))
  accepted.push({...p,id:'T'+String(accepted.length+1).padStart(2,'0')})
 }
 return accepted
}
function commonObjects(first,last){
 const key=r=>r.Num?'#'+r.Num:r.Name
 const index=new Map(last.map(r=>[key(r),r]))
 return first.filter(r=>index.has(key(r))).map(r=>({name:r.Name,number:r.Num||null,startArcsec:r['d (arcsec)'],endArcsec:index.get(key(r))['d (arcsec)']})).sort((a,b)=>a.startArcsec+a.endArcsec-b.startArcsec-b.endArcsec)
}
if(typeof module!=='undefined')module.exports={linkMotion,commonObjects}
// For a three-image series, also measure the reference against the last image.
function measureSequence(frames,sigma,align,engine){
 const result=engine.detect(frames,sigma,align)
 if(frames.length===3){
  const back=engine.detect([frames[2],frames[0]],sigma,align)
  const extra=back.candidates.map((p,i)=>({...p,frame:0,id:'R-'+String(i+1).padStart(3,'0')}))
  result.reverseShift=back.shifts[1]
  result.candidates.push(...extra)
 }
 return result
}
if(typeof module!=='undefined')module.exports.measureSequence=measureSequence
