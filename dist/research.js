// Source likeness in an original 13x13 image patch.
function sourceVector(f,x,y){
 const {w,h,p}=f
 if(x<6||y<6||x>=w-6||y>=h-6)return null
 const rim=[],core=[],mid=[]
 for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
  const d=i*i+j*j,v=p[(y+j)*w+x+i]
  if(!Number.isFinite(v))return null
  if(d>=25)rim.push(v)
  else (d<=4?core:mid).push(v)
 }
 const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
 const bg=median(rim),scale=Math.max(1e-6,1.4826*median(rim.map(v=>Math.abs(v-bg))))
 const contrast=a=>Math.asinh((median(a)-bg)/scale)
 return [contrast(core),contrast(mid),core.filter(v=>v>bg+2*scale).length/core.length,Math.asinh((Math.max(...core)-bg)/scale)]
}
function sourceScore(vector,model){
 if(!vector)return null
 const z=vector.reduce((s,v,i)=>s+model.weights[i]*(v-model.means[i])/model.std[i],model.bias)
 return 1/(1+Math.exp(-z))
}
function screenTrack(t,points,code,radius){
 if(!t.timed||!points.every(p=>p.sky&&p.utcEstimate))return 'Needs calibration'
 if(t.lookupFailed)return 'Retry catalog'
 if(!t.catalog||t.catalog.code!==code||t.catalog.radius!==radius)return 'Needs catalog'
 if(t.catalog.matches.length)return 'Catalog candidate'
 if(t.points.length<4||t.rms>.8||points.some(c=>c.source==null||c.source<.5))return 'Inspect residuals'
 return 'Follow up'
}
if(typeof module!=='undefined')module.exports={sourceVector,sourceScore,screenTrack}
