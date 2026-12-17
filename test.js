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
