'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { compare, summarize, evaluate, synthetic, validate, residualScan } = require('../validate-motion')
const { fourFrameScan } = require('../dist/field')
const { surveyFiles } = require('../dist/objects')
const track = x => Array.from({length:4}, () => ({x,y:10}))
const truth = x => ({xy: Array.from({length:4}, () => [x,10])})
assert.deepEqual(compare([track(4),track(2)], [truth(3),truth(6)]),
  {matched:2,missed:0,unmatched:0})
assert.equal(compare([track(1),track(2)], [truth(2)]).unmatched,1)
const broken = track(3)
broken[3].x += 3
assert.equal(compare([broken],[truth(3)]).missed,1)
assert.equal(summarize([],true).linked.precision,null)
assert.equal(summarize([],true).linked.labelledRecall,null)

// Exercise the actual FITS parser, including the display row flip.
function fits({w,h,p,header}) {
  const cards = {SIMPLE:'T',BITPIX:-32,NAXIS:2,NAXIS1:w,NAXIS2:h,
    'DATE-AVG':"'"+header['DATE-AVG']+"'"}
  const data = Buffer.alloc(2880+2880*Math.ceil(p.length*4/2880))
  data.fill(32,0,2880)
  data.write(Object.entries(cards).map(([k,v])=>
    (k.padEnd(8)+'= '+String(v).padStart(20)).padEnd(80)).join('')+'END')
  p.forEach((v,i)=>data.writeFloatBE(v,2880+4*((h-1-Math.floor(i/w))*w+i%w)))
  return data
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'orbit-'))
try {
  const seq = synthetic(101,14,15)
  const files = seq.frames.map((frame,i)=>{
    const file = i+'.fits'
    fs.writeFileSync(path.join(dir,file),fits(frame))
    return file
  })
  const run = (names=files, labels=seq.labels,scan=residualScan)=>{
    const file=path.join(dir,'test.json')
    fs.writeFileSync(file,JSON.stringify({provenance:'synthetic test', sequences:[{files:names,labels}]}))
    return validate(file,scan).overall
  }
  for (const scan of [fourFrameScan,residualScan]) {
    const result = run(files,seq.labels,scan)
    assert.deepEqual(result.linked.matched, evaluate(seq,scan).linked.matched)
  }
  const full = run()
  assert.equal(full.linked.matched,1)
  assert.equal(full.linked.precision,null)
  assert.equal(run(files,[]).linked.unmatched,1)
  assert.throws(()=>run([surveyFiles[0],...files.slice(1)]),/Excluded/)
  assert.throws(()=>run([files[1],...files.slice(1)]),/Repeated/)
  assert.throws(()=>run([...files].reverse()),/increasing/)
  assert.throws(()=>run(files,[...seq.labels,...seq.labels]),/duplicate/)
  assert.throws(()=>run(files,[{id:'bad',xy:[[1,2]]}]),/Invalid/)
  console.log('Motion benchmark checks passed')
} finally {
  fs.rmSync(dir,{recursive:true,force:true})
}
