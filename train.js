const {shapeFeatures,scorePatch}=require('./dist/screen')
let seed=41
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function sample(i){
 const type=i%4,positive=type===0,p=[],sx=0.9+rand()*1.1,sy=sx*(0.87+rand()*.26),theta=rand()*Math.PI
 const dx=rand()*.6-.3,dy=rand()*.6-.3,noise=rand()*.14
 for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
  const a=(x-dx)*Math.cos(theta)+(y-dy)*Math.sin(theta),b=(y-dy)*Math.cos(theta)-(x-dx)*Math.sin(theta)
  const g=(u,v,d=0)=>Math.exp(-.5*(((a-d)/u)**2+(b/v)**2))
  const val=positive?g(sx,sy):type===1?g(.48,.48):type===2?g(3,.75):g(sx,sy)-.92*g(sx,sy,2)
  p.push(val+noise*(rand()+rand()+rand()-1.5))
 }
 return {x:shapeFeatures(p,9,9,4,4),y:+positive}
}
const examples=Array.from({length:4000},(_,i)=>sample(i)).filter(e=>e.x)
const train=examples.slice(0,3000),test=examples.slice(3000)
const avg=f=>train.reduce((a,v)=>a+f(v),0)/train.length
const mean=train[0].x.map((_,i)=>avg(e=>e.x[i])),std=mean.map((m,i)=>Math.sqrt(avg(e=>(e.x[i]-m)**2)))
const model={mean,std,bias:0,coef:mean.map(()=>0)}
for(let pass=0;pass<70;pass++)for(const {x,y} of train){
 const d=.015*(y-scorePatch(x,model))
 model.bias+=d
 model.coef=model.coef.map((v,k)=>v*.99998+d*(x[k]-mean[k])/std[k])
}
console.log('Held-out synthetic patches',test.length,'misclassified',test.filter(e=>(scorePatch(e.x,model)>=.5)!==!!e.y).length)
require('fs').writeFileSync('dist/model.js','const shapeModel='+JSON.stringify(model)+';if(typeof module!=="undefined")module.exports=shapeModel\n')
