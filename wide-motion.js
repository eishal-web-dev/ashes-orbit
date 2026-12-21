// Experimental point-source scan. No target positions or ephemerides are used.
'use strict'
const { fieldPeaks } = require('./dist/field')
const median = a => a.sort((x,y)=>x-y)[a.length >> 1]

function centre(f, peak) {
  if (peak.x<6 || peak.y<6 || peak.x>=f.w-6 || peak.y>=f.h-6) return null
  const pixels = [], rim = []
  for (let j=-6;j<=6;j++) for (let i=-6;i<=6;i++) {
    const value = f.p[(peak.y+j)*f.w+peak.x+i]
    if (!Number.isFinite(value)) continue
    if (i*i+j*j>=25) rim.push(value)
    else pixels.push({i,j,value})
  }
  if (rim.length<40) return null
  const bg = median(rim)
  let x=0,y=0,total=0
  for (const {i,j,value} of pixels) {
    const weight = Math.max(0,value-bg)
    x+=i*weight
    y+=j*weight
    total+=weight
  }
  return total>0 ? {...peak,x:peak.x+x/total,y:peak.y+y/total} : null
}

// Find a consensus translation among bright peaks, ignoring isolated movers.
// The field peak picker enforces separation >4 px, so within 1.5 px of
// a fixed shift check for unique reference and destination indices.
function translation(ref, next) {
  const offsets=[]
  for (const a of ref) for (const b of next) {
    const dx=b.x-a.x, dy=b.y-a.y
    if (Math.max(Math.abs(dx),Math.abs(dy))<=128) offsets.push({dx,dy,a,b})
  }
  let best=[]
  for (const d of offsets) {
    const support=offsets.filter(q=> (q.dx-d.dx)**2+(q.dy-d.dy)**2<=1.5**2)
    if (support.length>best.length) best=support
  }
  if (best.length<5 || new Set(best.map(x=>x.a)).size!==best.length ||
      new Set(best.map(x=>x.b)).size!==best.length) throw Object.assign(new Error('Insufficient distinct registration stars'),{code:'INSUFFICIENT_STARS'})
  return {dx:median(best.map(p=>p.dx)),dy:median(best.map(p=>p.dy)),support:best.length}
}

function wideScan(frames,sigma) {
  const lists=frames.map(f=>fieldPeaks(f).peaks.filter(p=>p.snr>=sigma)
    .slice(0,60).map(p=>centre(f,p)).filter(Boolean))
  const shifts=lists.map((list,i)=>i?translation(lists[0],list):{dx:0,dy:0})
  const candidates=[]
  // Keep the pixel indices integral for raw-patch scoring. Link with the
  // rounded centroids and subpixel registration from the centroids.
  lists.forEach((list,frame)=>list.forEach(p=>{
    candidates.push({frame,x:Math.round(p.x),y:Math.round(p.y),snr:p.snr,id:'W'+candidates.length})
  }))
  return {candidates,shifts}
}
module.exports = {wideScan,translation}
