// Run from the repository root with the directory of the four Pan-STARRS FITS images.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {fits}=require('./dist/engine'),{surveyFiles}=require('./dist/objects')
const {fieldPeaks,psStars,solveField}=require('./dist/field'),{refine}=require('./dist/solve')
const {position}=require('./dist/astro'),{separation}=require('./dist/match')
const {sourceVector,sourceScore}=require('./dist/research')
const stars=psStars.trim().split(/\r?\n/).slice(1).map(l=>{const [ra,dec]=l.split(',').map(Number);return {ra,dec}})
const train=[],test=[],sets=[new Set(),new Set()]
for(const [k,name] of surveyFiles.entries()){
 const data=fs.readFileSync(path.join(process.argv[2]||'.',name))
 const f=fits(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),name)
 f.solution=solveField(f,psStars,position,refine)
 const {peaks}=fieldPeaks(f),seen=new Set()
 for(const {x,y} of peaks.slice(0,350)){
  const sky=position(f,x,y)
  const id=stars.findIndex(s=>separation(s,sky)<1.2)
  if(id<0||seen.has(id)||((k===3)!==(id%3===0)))continue
  const pos=sourceVector(f,x,y),neg=sourceVector(f,x+32,y)
  if(!pos||!neg||peaks.some(q=>(q.x-x-32)**2+(q.y-y)**2<100))continue
  seen.add(id)
  sets[+(k===3)].add(id)
  const pool=k===3?test:train
  pool.push({v:pos,y:1},{v:neg,y:0})
 }
}
assert.ok(train.length>=40&&test.length>=6)
const avg=fn=>train.reduce((a,e)=>a+fn(e),0)/train.length
const means=train[0].v.map((_,i)=>avg(e=>e.v[i]))
const std=means.map((m,i)=>Math.sqrt(avg(e=>(e.v[i]-m)**2))||1)
const model={means,std,weights:means.map(()=>0),bias:0}
for(let iter=0;iter<90;iter++)for(const e of train){
 const err=.01*(e.y-sourceScore(e.v,model))
 model.bias+=err
 model.weights=model.weights.map((w,i)=>.9999*w+err*(e.v[i]-means[i])/std[i])
}
const correct=test.filter(e=>+(sourceScore(e.v,model)>=.5)===e.y).length
console.log({stars:sets.map(s=>s.size),train:train.length,test:test.length,correct})
fs.writeFileSync('dist/survey-model.js','const surveyModel='+JSON.stringify(model)+'\nif(typeof module!=="undefined")module.exports=surveyModel\n')
