const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const O=require('./dist/engine'),{surveyFiles}=require('./dist/objects')
const {solveField,fourFrameScan,psStars}=require('./dist/field')
const {refine}=require('./dist/solve'),{epoch,position}=require('./dist/astro'),{linkMotion}=require('./dist/tracks')
const frames=surveyFiles.map(name=>{
 const data=fs.readFileSync(path.join(process.argv[2]||'.',name))
 const f=O.fits(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),name)
 f.solution=solveField({...f,header:{}},psStars,position,refine)
 console.log(f.solution.n,'stars',f.solution.rms,'px')
 return f
})
const {shifts,candidates}=fourFrameScan(frames,5,true,O)
const tracks=linkMotion(candidates,shifts,frames.map(epoch))
console.log(candidates.length,'peaks',tracks.length,'tracks')
for(const t of tracks)console.log(t.points.map(p=>[p.x,p.y]))
// SkyBoT F51, 2020-11-19 12:46:17.390 and 13:40:50.588 UTC, asteroid 64254
const ref=[[15*(4+46/60+4.3213/3600),19+37/60+48.534/3600],[15*(4+46/60+1.4641/3600),19+37/60+1.868/3600]]
assert.ok(tracks.some(t=>t.points.length===4&&ref.every(([ra,dec],i)=>{
 const c=candidates.find(c=>c.id===t.points[i*3].id)
 const sky=position(frames[c.frame],c.x,c.y)
 const err=3600*Math.hypot((sky.ra-ra)*Math.cos(dec*Math.PI/180),sky.dec-dec)
 console.log(err,'arcsec from prediction')
 return err<2
})))
const {snapshot}=require('./dist/match')
assert.equal(tracks.length,2)
for(const [i,t] of tracks.entries()){
 const obs=t.points.map(p=>{
  const c=candidates.find(c=>c.id===p.id)
  return {utcEstimate:epoch(frames[p.frame]),sky:position(frames[p.frame],c.x,c.y)}
 })
 const matches=snapshot(obs,30)
 console.log(t.id,matches)
 assert.equal(matches[0].number,[64254,351338][i])
 assert.equal(matches[0].offsets.length,4)
 assert.ok(matches[0].offsets.every(d=>d<1))
}
const {sourceScore,sourceVector}=require('./dist/research')
const surveyModel=require('./dist/survey-model')
for(const t of tracks)for(const p of t.points){
 const c=candidates.find(c=>c.id===p.id)
 assert.ok(sourceScore(sourceVector(frames[c.frame],c.x,c.y),surveyModel)>=.5)
}
console.log('Passed source screening on eight positions in two known tracks')
