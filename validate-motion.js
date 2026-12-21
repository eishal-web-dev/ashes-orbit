// Run with Node.js 18+. No downloads, model fitting, or observation submissions.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const engine = require('./dist/engine')
const { epoch } = require('./dist/astro')
const { fourFrameScan, fieldPeaks } = require('./dist/field')
const { linkMotion } = require('./dist/tracks')
const { sourceScore, sourceVector } = require('./dist/research')
const model = require('./dist/survey-model')
const { surveyFiles } = require('./dist/objects')
const settings = { sigma: 5, radiusPx: 2, minimumScore: 0.5, maximumRmsPx: 0.8 }
const digest = data => createHash('sha256').update(data).digest('hex')

// A detection must agree in all four original image planes. Use augmenting
// paths so two nearby labels cannot count a prediction twice, even in a tie.
function compare(tracks, labels) {
  const edges = tracks.map(track => labels.flatMap(({ xy }, i) =>
    xy.every(([x,y], k) => Math.hypot(track[k].x-x, track[k].y-y) <= settings.radiusPx) ? [i] : []))
  const owner = new Map()
  function assign(i, seen) {
    for (const j of edges[i]) {
      if (seen.has(j)) continue
      seen.add(j)
      if (!owner.has(j) || assign(owner.get(j), seen)) {
        owner.set(j, i)
        return true
      }
    }
    return false
  }
  tracks.forEach((_, i) => assign(i, new Set()))
  return { matched: owner.size, missed: labels.length-owner.size, unmatched: tracks.length-owner.size }
}

// Experimental comparator only. Align first, then remove stationary flux
// using a leave-one-out median. Keep coordinates in the original frame.
function residualScan(frames, sigma) {
  const {w,h} = frames[0]
  const shifts = frames.map((f,k) => k ? engine.align(frames[0],f) : {dx:0,dy:0})
  const candidates = []
  frames.forEach((f,k) => {
    const {dx,dy} = shifts[k]
    const p = new Float32Array(w*h).fill(NaN)
    const [a,b,c] = frames.map((g,i) => ({p:g.p, offset:shifts[i].dy*w+shifts[i].dx}))
      .filter((_,i) => i!==k)
    for (let y=6;y<h-6;y++) for (let x=6;x<w-6;x++) {
      const j = y*w+x, target = j+dy*w+dx
      const u=a.p[j+a.offset], v=b.p[j+b.offset], z=c.p[j+c.offset]
      const median = Math.max(Math.min(u,v), Math.min(Math.max(u,v),z))
      p[j] = f.p[target]-median
    }
    let count=0
    for (const peak of fieldPeaks({w,h,p}).peaks) {
      if (peak.snr<sigma) break
      const {x,y} = peak
      if (x<12 || y<12 || x>=w-12 || y>=h-12) continue
      candidates.push({...peak,x:x+dx,y:y+dy,frame:k,id:'R'+candidates.length})
      if (++count===30) break
    }
  })
  return {shifts,candidates}
}

function evaluate({ frames, labels }, scan=fourFrameScan) {
  const times = frames.map(epoch)
  if (!times.every((t,i) => t && (!i || Date.parse(t+'Z') > Date.parse(times[i-1]+'Z'))))
    throw Error('Four strictly increasing UTC exposure midpoints required')
  const { shifts, candidates } = scan(frames, settings.sigma, true, engine)
  const linked = linkMotion(candidates, shifts, times)
  const raw = new Map(candidates.map(c => [c.id,c]))
  const full = linked.filter(t => t.points.length === 4)
  const pixels = t => t.points.map(p => raw.get(p.id))
  const geometry = full.filter(t => t.rms <= settings.maximumRmsPx)
  const scored = geometry.filter(t => pixels(t).every(({frame,x,y}) => {
    const value = sourceScore(sourceVector(frames[frame], x, y), model)
    return value !== null && value >= settings.minimumScore
  }))
  return {
    peaks: candidates.length, partialTracks: linked.length-full.length,
    linked: compare(full.map(pixels), labels),
    geometry: compare(geometry.map(pixels), labels),
    scored: compare(scored.map(pixels), labels)
  }
}

function summarize(rows, exhaustive) {
  const summary = { sequences: rows.length }
  for (const name of ['peaks','partialTracks'])
    summary[name] = rows.reduce((n,r) => n+r[name],0)
  for (const stage of ['linked','geometry','scored']) {
    const total = key => rows.reduce((n,r) => n+r[stage][key],0)
    const tp = total('matched'), fn = total('missed'), extra = total('unmatched')
    summary[stage] = { matched: tp, missed: fn, unmatched: extra,
      labelledRecall: tp+fn ? tp/(tp+fn) : null,
      precision: exhaustive && tp+extra ? tp/(tp+extra) : null }
  }
  return summary
}

// Reuse identical background, noise and registration shifts across each
// seed's speed/brightness grid and its negative control.
function synthetic(seed, speed, peak) {
  let state = seed
  const rand = () => (state = (Math.imul(state,1664525)+1013904223) >>> 0) / 4294967296
  const noise = () => Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
  for (let k=0;k<8;k++) rand() // discard correlated initial draws from adjacent seeds
  const w = 112, h = 112
  const stars = Array.from({length: 22}, () => [8+96*rand(),8+96*rand(),12+50*rand()])
  const angle = rand()*2*Math.PI, xy = []
  const frames = [[0,0],[2,-1],[-1,1],[1,2]].map(([dx,dy],i) => {
    const p = Float32Array.from({length:w*h}, () => 100+noise())
    function spot(x,y,amplitude) {
      for (let j=Math.floor(y)-5;j<=y+5;j++)
        for (let k=Math.floor(x)-5;k<=x+5;k++)
          p[j*w+k] += amplitude*Math.exp(-((k-x)**2+(j-y)**2)/(2*1.3**2))
    }
    for (const [x,y,a] of stars) spot(x+dx,y+dy,a)
    for (let j=0;j<4;j++) spot(10+92*rand(),10+92*rand(),10)
    const x = 56+dx+(i-1.5)*speed*Math.cos(angle)
    const y = 56+dy+(i-1.5)*speed*Math.sin(angle)
    xy.push([x,y])
    if (peak) spot(x,y,peak)
    return {w,h,p,header:{'DATE-AVG':'2020-01-01T00:0'+i+':00'}}
  })
  return {frames,labels:peak ? [{id:'injected',xy}] : []}
}

function simulate(scan, start) {
  const trials = []
  for (let seed=start;seed<start+20;seed++) {
    for (const speed of [2,6,14]) for (const peak of [3,7,15])
      trials.push({seed,speed,peak,...evaluate(synthetic(seed,speed,peak),scan)})
    trials.push({seed,speed:0,peak:0,...evaluate(synthetic(seed,0,0),scan)})
  }
  const groups = [...new Set(trials.map(r => r.speed+'/'+r.peak))]
  return { mode:'synthetic', settings, overall:summarize(trials,true),
    bySpeedAndPeak:Object.fromEntries(groups.map(g =>
      [g,summarize(trials.filter(r => r.speed+'/'+r.peak===g),true)])), trials }
}

function loadSequence(dir, item, seen) {
  const { files, labels } = item
  if (!Array.isArray(files) || files.length!==4 || !Array.isArray(labels))
    throw Error('Each sequence needs four files and an explicit labels array')
  const hashes = []
  const frames = files.map(file => {
    if (surveyFiles.includes(path.basename(file))) throw Error('Excluded development exposure: '+file)
    const data = fs.readFileSync(path.resolve(dir,file))
    const f = engine.fits(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),file)
    if (!f.p.some(Number.isFinite)) throw Error('No finite pixels in '+file)
    const hash = digest(new Uint8Array(f.p.buffer))
    if (seen.has(hash)) throw Error('Repeated exposure: '+file)
    seen.add(hash)
    hashes.push(hash)
    return f
  })
  const {w,h} = frames[0]
  if (w<25 || h<25 || frames.some(f => f.w!==w || f.h!==h))
    throw Error('Expected equal frame sizes at least 25 pixels on each side')
  const ids = new Set()
  for (const {id,xy} of labels) {
    if (typeof id!=='string' || !id.trim() || ids.has(id) || !Array.isArray(xy) || xy.length!==4 ||
        !xy.every(v => Array.isArray(v) && v.length===2 && v.every(Number.isFinite) &&
          v[0]>=0 && v[0]<w && v[1]>=0 && v[1]<h)) throw Error('Invalid or duplicate label: '+id)
    ids.add(id)
  }
  return { frames, labels, hashes }
}

function validate(file, scan=fourFrameScan) {
  const manifest = JSON.parse(fs.readFileSync(file,'utf8'))
  if (!Array.isArray(manifest.sequences) || !manifest.sequences.length ||
      typeof manifest.provenance!=='string' || !manifest.provenance.trim())
    throw Error('Document provenance and provide at least one sequence')
  const seen = new Set()
  const trials = manifest.sequences.map((item,i) => {
    const data = loadSequence(path.dirname(file),item,seen)
    return { index:i, pixelHashes:data.hashes, ...evaluate(data,scan) }
  })
  return { mode:'local FITS', settings, provenance:manifest.provenance,
    manifestHash:digest(JSON.stringify(manifest)), overall:summarize(trials,false), trials }
}
module.exports = { compare, evaluate, summarize, synthetic, validate, residualScan }
if (require.main===module) {
  const file = process.argv[2]
  const run = scan => file && file!=='--development' ? validate(file,scan) :
    simulate(scan, file ? 101 : 201)
  const report = { current:run(fourFrameScan), experimental:run(residualScan) }
  console.log(JSON.stringify(report,null,2))
}
