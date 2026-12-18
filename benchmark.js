const {linkMotion}=require('./dist/tracks')
const assert=require('node:assert/strict')
const groups=new Map()
for(const line of require('node:fs').readFileSync(__dirname+'/tests/gaia.csv','utf8').trim().split(/\r?\n/).slice(1)){
 const [id,t,ra,dec,transit]=line.split(',')
 assert.ok(transit&&Number.isFinite(+t + +ra + +dec))
 const key=id+'/'+transit
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push({t:+t,ra:+ra,dec:+dec})
}
let full=0,partial=0,miss=0,short=0
for(const seq of groups.values()){
 if(seq.length<3){short++;continue}
 seq.sort((a,b)=>a.t-b.t)
 const a=seq[0],scale=3600/.03
 const points=seq.map((p,i)=>({frame:i,id:i,x:(p.ra-a.ra)*Math.cos(a.dec*Math.PI/180)*scale,y:(p.dec-a.dec)*scale}))
 // Preserve relative time intervals only. This arbitrary origin is not an observation date.
 const epochs=seq.map(p=>new Date(Math.round((p.t-a.t)*86400000)).toISOString().slice(0,-1))
 const paths=linkMotion(points,points.map(()=>({dx:0,dy:0})),epochs)
 if(paths.some(t=>t.timed&&t.points.length===seq.length))full++
 else if(paths.length)partial++
 else miss++
}
console.log({full,partial,miss,short})
assert.deepEqual([full,partial,miss,short],[35,2,5,2])
