// Features of a positive residual relative to its local background.
function shapeFeatures(p,w,h,x,y){
 if(x<4||y<4||x>=w-4||y>=h-4)return null
 const edge=[]
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)
  if(Math.max(Math.abs(i),Math.abs(j))===4)edge.push(p[(y+j)*w+x+i])
 const bg=edge.sort((a,b)=>a-b)[16],peak=p[y*w+x]-bg
 if(!(peak>0))return null
 let total=0,xx=0,yy=0,xy=0,asym=0,neg=0
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const a=(p[(y+j)*w+x+i]-bg)/peak,b=(p[(y-j)*w+x-i]-bg)/peak,v=Math.max(0,a)
  total+=v;xx+=v*i*i;yy+=v*j*j;xy+=v*i*j;asym+=Math.abs(a-b);neg+=Math.max(0,-a)
 }
 const f=[1/total,Math.hypot(xx-yy,2*xy)/(xx+yy||1),asym/total,neg/total,(xx+yy)/total]
 return f.every(Number.isFinite)?f:null
}
function scorePatch(f,model){
 if(!f)return null
 const z=f.reduce((s,x,i)=>s+(x-model.mean[i])/model.std[i]*model.coef[i],model.bias)
 return 1/(1+Math.exp(-z))
}
function screenPeaks(frames,peaks,shifts,engine,model,reverseShift){
 for(const [k,f] of frames.entries()){
  const list=peaks.filter(c=>c.frame===k)
  if(!list.length)continue
  const s=k?shifts[k]:reverseShift
  const diff=engine.difference(k?frames[0]:frames.at(-1),f,s)
  for(const c of list)c.shape=scorePatch(shapeFeatures(diff.p,f.w,f.h,c.x-s.dx,c.y-s.dy),model)
 }
}
if(typeof module!=='undefined')module.exports={shapeFeatures,scorePatch,screenPeaks}
