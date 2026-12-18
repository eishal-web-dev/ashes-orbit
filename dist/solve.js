const horseStars=`
ra,dec,phot_g_mean_mag
85.26113423574488,-2.3051789287472055,7.4612837
85.32228904501524,-2.5272771374056866,10.834861
85.23376683639593,-2.400661212793601,11.820606
85.31021191284566,-2.4932037335039903,11.916841
85.20667389395763,-2.482275473838559,12.004049
85.21294385639024,-2.3501509323958487,12.26025
85.35209624192929,-2.376725024315395,12.373761
85.3665595136791,-2.3279328000767983,12.566968
85.14373483705893,-2.506211666663341,12.712246
85.19616210920768,-2.413591729312996,12.739394
85.17631000097445,-2.5462471102274877,13.220233
85.30447935815849,-2.486810712058055,13.498101
85.18573386942141,-2.5102363343209784,13.734333
85.3588389892533,-2.5391581839970248,14.062487
85.29480738338393,-2.59388884936687,14.108361
85.16381035652618,-2.446158659105801,14.263845
85.19194590708385,-2.4676729986275685,14.355429
85.28102557154244,-2.549394141366547,14.462237
`
// Guided local TAN solution, starting from the original header.
function refine(f,csv,project){
 const original={...f,solution:null},cx=f.w>>1,cy=f.h>>1,R=Math.PI/180
 const origin=project(original,cx,cy)
 if(!origin)throw Error('A supported initial TAN header is required.')
 const sin=Math.sin(origin.dec*R),cos=Math.cos(origin.dec*R)
 function plane({ra,dec}){
  const a=(ra-origin.ra)*R,d=dec*R,k=sin*Math.sin(d)+cos*Math.cos(d)*Math.cos(a)
  if(k<=0)return [NaN,NaN]
  return [Math.cos(d)*Math.sin(a)/(k*R),(cos*Math.sin(d)-sin*Math.cos(d)*Math.cos(a))/(k*R)]
 }
 const [A,C]=plane(project(original,cx+1,cy)),[B,D]=plane(project(original,cx,cy+1)),det=A*D-B*C
 const at=(x,y)=>f.p[y*f.w+x]
 const seen=new Set()
 let pairs=[]
 for(const line of csv.trim().split(/\r?\n/).slice(0,5001)){
  const [ra,dec]=line.split(',').map(v=>v.trim())
  if(!ra||!dec||!(+ra>=0&&+ra<360&&Math.abs(+dec)<=90))continue
  const [u,v]=plane({ra:+ra,dec:+dec})
  const X=Math.round(cx+(D*u-B*v)/det),Y=Math.round(cy+(A*v-C*u)/det)
  if(!(X>=10&&Y>=10&&X<f.w-10&&Y<f.h-10))continue
  let x=X,y=Y
  const edge=[]
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
   if(Math.max(Math.abs(i),Math.abs(j))===7)edge.push(at(X+i,Y+j))
   if(at(X+i,Y+j)>at(x,y)){x=X+i;y=Y+j}
  }
  const bg=edge.sort((a,b)=>a-b)[28],mad=edge.map(e=>Math.abs(e-bg)).sort((a,b)=>a-b)[28]
  const id=y*f.w+x
  if(seen.has(id)||Math.hypot(x-X,y-Y)>6||!(at(x,y)>bg+5*mad))continue
  seen.add(id)
  let sx=0,sy=0,m=0
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const z=Math.max(0,at(x+i,y+j)-bg)
   sx+=z*i;sy+=z*j;m+=z
  }
  if(m>0)pairs.push({x:x+sx/m,y:y+sy/m,u,v})
 }
 for(let round=0;round<4;round++){
  const n=pairs.length
  if(n<8)throw Error('Need at least eight consistent star matches. Check field and header.')
  const mean=fn=>pairs.reduce((s,p)=>s+fn(p),0)/n
  const x=mean(p=>p.x),y=mean(p=>p.y),u=mean(p=>p.u),v=mean(p=>p.v)
  const xx=mean(p=>(p.x-x)**2),yy=mean(p=>(p.y-y)**2),xy=mean(p=>(p.x-x)*(p.y-y)),den=xx*yy-xy*xy
  if(!(den>(f.w*f.h*.005)**2))throw Error('Stars are too concentrated for a reliable fit.')
  function slope(key){
   const i=mean(p=>(p.x-x)*p[key]),j=mean(p=>(p.y-y)*p[key])
   return [(i*yy-j*xy)/den,(j*xx-i*xy)/den]
  }
  const [a,b]=slope('u'),[c,d]=slope('v'),k=a*d-b*c
  if(!(Math.hypot(a-A,b-B,c-C,d-D)<.04*Math.sqrt(Math.abs(det))))throw Error('Scale or orientation inconsistent.')
  const x0=x-(d*u-b*v)/k,y0=y-(a*v-c*u)/k
  for(const p of pairs)p.err=Math.hypot(p.x-x0-(d*p.u-b*p.v)/k,p.y-y0-(a*p.v-c*p.u)/k)
  const keep=pairs.filter(p=>p.err<=2)
  if(keep.length<n){pairs=keep;continue}
  const rms=Math.sqrt(mean(p=>p.err**2))
  if(!(rms<=1.2))break
  const h={CTYPE1:'RA---TAN',CTYPE2:'DEC--TAN',CRPIX1:x0+1,CRPIX2:f.h-y0,CRVAL1:origin.ra,CRVAL2:origin.dec,CD1_1:a,CD1_2:-b,CD2_1:c,CD2_2:-d}
  return {n,rms,header:Object.fromEntries(Object.entries(h).map(([key,val])=>[key,String(val)]))}
 }
 throw Error('Unstable star fit. Original coordinates retained.')
}
if(typeof module!=='undefined')module.exports={refine,horseStars}
