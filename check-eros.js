'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {fits} = require('./dist/engine')
const {evaluate,residualScan} = require('./validate-motion')
const {wideScan} = require('./wide-motion')
const {fourFrameScan} = require('./dist/field')

// ID, display x and y from independent peak measurements, upstream Git blob ID.
const rows = [
  [2068,509,528,'562e463e067a6ae03a9e4e19f4ca706fe3870ad1'],
  [2069,511,527,'4d25717522140664b004fa5e415a156e4f1ccd6d'],
  [2070,514,527,'8b33c8f20fa71c4443849f5dc86de20d093f66ef'],
  [2071,515,527,'ed2216f2c7bfe8ba2d55633e879568be26222dba'],
  [2073,519,526,'5fd3444082a7078f3c1759746e1da1c64973ef47'],
  [2078,550,525,'47a056b936b7e0b727c5c6cc9082efa3dc623535'],
  [2079,550,525,'5c7036eb4e29ebd08da08ba1c1e818581652ec45'],
  [2080,549,527,'4237d333c877885ab509d9201dcbfd085be1af28'],
  [2081,546,526,'985fb1c3051435e540678363cb8ea91f47a0ac57'],
  [2083,546,526,'efa380c638ebd459a9e91f4cd902600347022a7a'],
  [2086,560,525,'3d464b3508e7f8a41403a4344efb48cbee64d2d5'],
  [2087,559,526,'72ca9ce73033d92e3b15f0ddf751e80361ba3dae'],
  [2088,556,527,'2e78629ec4c8006fa2482e8959fb7acd0f7e1b42'],
  [2089,553,527,'daeb47bc71f71f21ad4df4ff5f636bb60d9a60ca'],
  [2149,600,494,'39b8e0d6b2bce54645602e2be6f5a35418476739'],
  [2150,595,493,'50b069ad7c70a4c4f2aef0ce07e1f4671b34a869'],
  [2151,594,493,'b8f8b198cde28a908f1b7a4c7f17747b6c168504'],
  [2152,591,492,'89d7ecddc96a87af4c0e6d9b7c8cf2cb630b86e4'],
  [2154,589,495,'211f8e0db89ab8520e2a0fda52b10f729b4ddb26'],
  [2155,586,495,'f46fdf9c1931d4d82562b7be54590664f5d60354'],
  [2156,588,495,'731d32110cb3746cece5e81557279c3000ae7b53'],
  [2157,587,495,'c29689f8388a8ddf3deac390aeba83fb08f85a23']
]
const source = 'https://raw.githubusercontent.com/lfinnerty/PDP-Asteroid-Orbits/1959ce5a4c65f873f3865a531c345e4f605b4fce/pdp_asteroids/imagedata/'
const dir=process.argv[2] || '.'
function readFrame([id,x,y,hash]) {
  const name='d'+id+'_os_bs_ff_bp_crj.fits'
  const data=fs.readFileSync(path.join(dir,name))
  const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
  if (actual!==hash) throw Error('Unexpected file contents: '+name)
  const f=fits(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),name)
  // This dataset's notes identify DATE-BEG as UT. Check both endpoints.
  const h=f.header, start=Date.parse(h['DATE-BEG']+'Z'), end=Date.parse(h['DATE-END']+'Z')
  if (!Number.isFinite(start+end+Number(h.EXPTIME)) || end<=start || Math.abs(end-start-1000*h.EXPTIME)>100)
    throw Error('Exposure timing mismatch: '+name)
  h['DATE-AVG']=new Date((start+end)/2).toISOString()
  return [id,{frame:f,xy:[x,y]}]
}
function run() {
  const byId=new Map(rows.map(readFrame))
  const sets=[2068,2078,2086,2149,2154].map(n=>[n,n+1,n+2,n+3])
  sets.push([2068,2073,2078,2083],[2149,2152,2154,2157])
  for (const [index,ids] of sets.entries()) {
    const frames=ids.map(i=>byId.get(i).frame)
    const labels=[{id:'433 Eros',xy:ids.map(i=>byId.get(i).xy)}]
    const result={ids,group:index<5?'consecutive':'exploratory'}
    for (const [key,scan] of Object.entries({current:fourFrameScan,residual:residualScan,wide:wideScan})) {
      try {
        let shifts
        result[key]=evaluate({frames,labels},(...args)=>{
          const output=scan(...args)
          shifts=output.shifts
          return output
        })
        const [a,,,b]=labels[0].xy
        result[key].registeredSpanPx=Math.hypot(b[0]-a[0]-shifts[3].dx,b[1]-a[1]-shifts[3].dy)
        result[key].shifts=shifts
      } catch (err) {
        if (err.code!=='INSUFFICIENT_STARS') throw err
        result[key]={unavailable:err.message}
      }
    }
    console.log(JSON.stringify(result))
  }
}
if (dir==='--urls') {
  for (const [id] of rows) console.log(source+'d'+id+'_os_bs_ff_bp_crj.fits')
} else run()
