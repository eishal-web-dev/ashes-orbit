// Run with node check-m13.js <directory containing the three original Astropy M13_blue FITS files>
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {linkMotion,measureSequence}=require('./dist/tracks')
const {epoch}=require('./dist/astro')
const O=require('./dist/engine')
const images=[1,2,3].map(i=>{
 const file='M13_blue_000'+i+'.fits',data=fs.readFileSync(path.join(process.argv[2]||'.',file))
 return O.fits(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),file)
})
function run(frames){
 const {candidates,shifts}=measureSequence(frames,5,true,O)
 const tracks=linkMotion(candidates,shifts,frames.map(epoch))
 console.log(candidates.length,'peaks',tracks.length,'tracks',shifts)
 return {tracks,shifts}
}
const base=run(images)
const copies=images.map((f,i)=>{
 const p=f.p.slice(),x=200+[0,12,23][i]+base.shifts[i].dx,y=200+base.shifts[i].dy
 for(let j=-5;j<=5;j++)for(let k=-5;k<=5;k++)p[(y+j)*f.w+x+k]+=550*Math.exp(-(j*j+k*k)/4)
 return {...f,p}
})
const recovered=run(copies).tracks.find(t=>t.points.every((p,i)=>Math.hypot(p.x-[200,212,223][i],p.y-200)<=1))
assert.ok(recovered?.timed)
console.log('Injected source recovered',recovered)
