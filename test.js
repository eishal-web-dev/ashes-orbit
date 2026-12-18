const assert=require('node:assert/strict')
const {position,epoch,catalogURL}=require('./dist/astro')
const {demo,detect}=require('./dist/engine')
const header={CTYPE1:'RA---TAN',CTYPE2:'DEC--TAN',CRPIX1:'446',CRPIX2:'447',CRVAL1:'85.27497',CRVAL2:'-2.458265',CD1_1:'-0.0002802651',CD1_2:'3.159D-07',CD2_1:'2.767E-07',CD2_2:'0.0002798187','DATE-OBS':'1990-12-22T13:49:00'}
const f={header,w:891,h:893,minutes:65}
// Astropy WCS reference for the linear TAN header without the DSS plate terms.
for(const [x,y,ra,dec] of [[0,0,85.399932,-2.33358364],[445,446,85.27497,-2.458265],[800,492,85.17536885,-2.4710347]]){
 const p=position(f,x,y)
 assert.ok(Math.abs(p.ra-ra)<1e-8&&Math.abs(p.dec-dec)<1e-8)
}
assert.equal(epoch(f),'1990-12-22T14:21:30.000')
assert.equal(position({...f,header:{...header,CTYPE1:'RA---TAN-SIP'}},0,0),null)
assert.equal(position(demo()[0],10,10),null)
assert.equal(detect(demo()).candidates.length,6)
assert.ok(catalogURL(245,-20,'2020-05-31T00:00','500',30).includes('-ep=2459000.5'))
console.log('Passed coordinate, time, catalog request and detection checks')
const {linkMotion,commonObjects,measureSequence}=require('./dist/tracks')
const series=demo()
for(const n of [3,4]){
 const r=measureSequence(series.slice(0,n),5,true,require('./dist/engine'))
 const run=()=>linkMotion(r.candidates,r.shifts,Array(n).fill(''))
 const tracks=run()
 assert.equal(tracks.length,2)
 assert.deepEqual(tracks.map(t=>[t.vx,t.vy]).sort(),[[-13,7],[17,-10]])
 assert.ok(tracks.every(t=>t.points.length===3&&!t.timed))
 r.candidates[0].status='Rejected'
 assert.equal(run().length,1)
}
const shifted=[0,1,2].map((frame,i)=>({id:i,frame,x:[10,21,32][i],y:15}))
const offsets=[0,1,2].map(dx=>({dx,dy:0}))
const ts=['00','10','20'].map(s=>'2020-01-01T00:00:'+s)
assert.equal(linkMotion(shifted,offsets,ts)[0].speed,1)
assert.equal(linkMotion(shifted.map(p=>({...p,x:10+p.frame})),offsets,ts).length,0)
const obj=(Name,d)=>({Name,'d (arcsec)':d})
assert.deepEqual(commonObjects([obj('A',1),obj('B',2)],[obj('B',3)]).map(o=>o.name),['B'])
console.log('Passed track linking, review exclusion, registration and catalog intersection checks')
const {screenPeaks,shapeFeatures,scorePatch}=require('./dist/screen')
const model=require('./dist/model'),engine=require('./dist/engine')
const sampleFrames=demo(),sample=require('./dist/tracks').measureSequence(sampleFrames,5,true,engine)
screenPeaks(sampleFrames,sample.candidates,sample.shifts,engine,model,sample.reverseShift)
assert.equal(sample.candidates.length,6)
assert.ok(sample.candidates.every(p=>p.shape>.5))
const spike=new Float32Array(81)
spike[40]=1
assert.ok(scorePatch(shapeFeatures(spike,9,9,4,4),model)<.5)
assert.equal(shapeFeatures(spike,9,9,1,1),null)
console.log('Passed shape screening checks')
const {orbitalPoint}=require('./dist/orbits')
for(const el of require('./dist/objects').elementsDB){
 const start=orbitalPoint(el,0),end=orbitalPoint(el,360/el.n)
 assert.ok(Math.hypot(...start.map((v,k)=>v-end[k]))<1e-8)
 assert.ok(Math.abs(Math.hypot(...orbitalPoint(el,-el.ma/el.n))-el.a*(1-el.e))<1e-8)
}
console.log('Passed orbit closure and perihelion checks')
const {priority,projectField,allPositions,separation}=require('./dist/match')
const candidate=(Num,d)=>({Num,Name:'test '+Num,'d (arcsec)':d})
const groups=[[candidate(1,3),candidate(2,1)],[candidate(1,4)],[candidate(1,2),candidate(2,0)]]
assert.deepEqual(allPositions(groups,5).map(m=>m.number),[1])
assert.deepEqual(allPositions(groups,3),[])
assert.throws(()=>allPositions([[{}]],5))
assert.equal(priority({points:[1,2,3],rms:0,timed:true},3),100)
const pair=[{ra:359.999,dec:0},{ra:.001,dec:0}]
assert.ok(Math.abs(separation(...pair)-7.2)<.001)
const {xy}=projectField(pair)
assert.ok(xy[0].x>xy[1].x)
console.log('Passed all-frame match, priority and RA wrap checks')
