// SkyBoT F51, 490 arcsec cone at (71.5108,19.5794), UTC midpoints.
const surveyPredictions={
 "2020-11-19T12:46:17.390": [
  {
   "Name": "2001 TX168",
   "Num": 64254,
   "ra": 71.51800541666667,
   "dec": 19.630148333333334
  },
  {
   "Name": "2014 BT33",
   "Num": 517226,
   "ra": 71.50524291666667,
   "dec": 19.494052500000002
  },
  {
   "Name": "2004 XR163",
   "Num": 351338,
   "ra": 71.44679041666667,
   "dec": 19.643552777777778
  },
  {
   "Name": "2011 FG75",
   "Num": 835292,
   "ra": 71.60151791666667,
   "dec": 19.520926666666664
  },
  {
   "Name": "2016 PB64",
   "Num": null,
   "ra": 71.57832375,
   "dec": 19.682470833333333
  },
  {
   "Name": "2014 DF115",
   "Num": 517255,
   "ra": 71.64710375,
   "dec": 19.57936638888889
  },
  {
   "Name": "2013 CS268",
   "Num": null,
   "ra": 71.43584083333333,
   "dec": 19.69114638888889
  }
 ],
 "2020-11-19T13:04:27.692": [
  {
   "Name": "2001 TX168",
   "Num": 64254,
   "ra": 71.51402041666667,
   "dec": 19.625840833333335
  },
  {
   "Name": "2014 BT33",
   "Num": 517226,
   "ra": 71.50208875,
   "dec": 19.493931111111113
  },
  {
   "Name": "2004 XR163",
   "Num": 351338,
   "ra": 71.44367583333333,
   "dec": 19.6435225
  },
  {
   "Name": "2011 FG75",
   "Num": 835292,
   "ra": 71.59832875,
   "dec": 19.520456666666664
  },
  {
   "Name": "2016 PB64",
   "Num": null,
   "ra": 71.5746475,
   "dec": 19.682805555555557
  },
  {
   "Name": "2014 DF115",
   "Num": 517255,
   "ra": 71.64397666666666,
   "dec": 19.578895833333334
  },
  {
   "Name": "2013 CS268",
   "Num": null,
   "ra": 71.43279583333333,
   "dec": 19.691248055555555
  }
 ],
 "2020-11-19T13:22:38.149": [
  {
   "Name": "2001 TX168",
   "Num": 64254,
   "ra": 71.51007666666666,
   "dec": 19.621511944444446
  },
  {
   "Name": "2014 BT33",
   "Num": 517226,
   "ra": 71.49893916666666,
   "dec": 19.493806111111113
  },
  {
   "Name": "2004 XR163",
   "Num": 351338,
   "ra": 71.44055416666667,
   "dec": 19.643485833333333
  },
  {
   "Name": "2011 FG75",
   "Num": 835292,
   "ra": 71.59514416666667,
   "dec": 19.519983055555553
  },
  {
   "Name": "2016 PB64",
   "Num": null,
   "ra": 71.57097499999999,
   "dec": 19.683136944444446
  },
  {
   "Name": "2014 DF115",
   "Num": 517255,
   "ra": 71.64085291666666,
   "dec": 19.5784225
  },
  {
   "Name": "2013 CS268",
   "Num": null,
   "ra": 71.42970041666666,
   "dec": 19.69133
  }
 ],
 "2020-11-19T13:40:50.588": [
  {
   "Name": "2001 TX168",
   "Num": 64254,
   "ra": 71.50610041666665,
   "dec": 19.617185555555555
  },
  {
   "Name": "2014 BT33",
   "Num": 517226,
   "ra": 71.49578958333333,
   "dec": 19.4936775
  },
  {
   "Name": "2004 XR163",
   "Num": 351338,
   "ra": 71.43744125,
   "dec": 19.643450555555557
  },
  {
   "Name": "2011 FG75",
   "Num": 835292,
   "ra": 71.59195958333333,
   "dec": 19.519505
  },
  {
   "Name": "2016 PB64",
   "Num": null,
   "ra": 71.56730166666667,
   "dec": 19.683465555555557
  },
  {
   "Name": "2014 DF115",
   "Num": 517255,
   "ra": 71.63772875000001,
   "dec": 19.577945
  }
 ]
}
function deltaRA(a,b){return (a-b+540)%360-180}
function separation(a,b){
 const r=Math.PI/180
 const d=Math.sin((a.dec-b.dec)*r/2)**2+Math.cos(a.dec*r)*Math.cos(b.dec*r)*Math.sin(deltaRA(a.ra,b.ra)*r/2)**2
 return 7200*Math.asin(Math.sqrt(Math.min(1,d)))/r
}
function allPositions(groups,radius){
 if(!groups.length||groups.some(g=>!Array.isArray(g)))throw Error('Invalid response')
 const key=r=>r.Num?'#'+r.Num:String(r.Name).trim().toUpperCase()
 const maps=groups.map(g=>{
  const m=new Map()
  for(const row of g){
   const d=row?.['d (arcsec)']
   if(!row?.Name||!Number.isFinite(d)||d<0)throw Error('Invalid prediction')
   if(d<=radius&&(!m.has(key(row))||m.get(key(row))['d (arcsec)']>d))m.set(key(row),row)
  }
  return m
 })
 const result=[]
 for(const [id,row] of maps[0]){
  if(!maps.every(m=>m.has(id)))continue
  const offsets=maps.map(m=>m.get(id)['d (arcsec)'])
  result.push({number:row.Num||null,name:row.Name,offsets,rms:Math.sqrt(offsets.reduce((n,v)=>n+v*v,0)/offsets.length)})
 }
 return result.sort((a,b)=>a.rms-b.rms)
}
function snapshot(points,radius){
 const groups=points.map(p=>{
  const rows=surveyPredictions[p.utcEstimate]
  if(!rows||separation(p.sky,{ra:71.5108,dec:19.5794})+radius>490)throw Error('Outside saved catalog coverage')
  return rows.map(r=>({...r,'d (arcsec)':separation(p.sky,r)}))
 })
 return allPositions(groups,radius)
}
function priority(t,total){
 // Registration quality and coverage are independent of catalog identity.
 return Math.round(100*(.45*t.points.length/total+.4*Math.max(0,1-t.rms/1.2)+.15*Number(t.timed)))
}
function projectField(points){
 const ref=points[0],cos=Math.cos(ref.dec*Math.PI/180)
 const offsets=points.map(p=>({x:-3600*deltaRA(p.ra,ref.ra)*cos,y:3600*(ref.dec-p.dec)}))
 const xs=offsets.map(p=>p.x),ys=offsets.map(p=>p.y)
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
 const scale=Math.min(620/Math.max(1,right-left),235/Math.max(1,bottom-top))
 return {scale,xy:offsets.map(p=>({x:370+(p.x-(left+right)/2)*scale,y:155+(p.y-(top+bottom)/2)*scale}))}
}
if(typeof module!=='undefined')module.exports={separation,allPositions,priority,projectField,snapshot}
