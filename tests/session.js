// Exercise the real session handlers with an in-memory IndexedDB stand-in.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const elements={}
for(const [,id] of fs.readFileSync('dist/index.html','utf8').matchAll(/id="([^"]+)"/g))
 elements[id]={value:'',oninput(){}}
const $=id=>elements[id]
$('savedList').replaceChildren=function(...items){this.value=items[0]?.value||''}
$('savedList').add=()=>{}
const records=new Map()
const db={close(){},transaction(){
 const tx={objectStore:()=>({
  add(v,k){records.set(k,structuredClone(v));return {}},
  get(k){return {result:structuredClone(records.get(k))}},
  getAllKeys(){return {result:[...records.keys()]}},
  delete(k){records.delete(k);return {}}
 })}
 queueMicrotask(()=>tx.oncomplete())
 return tx
}}
const ctx={$,indexedDB:{open(){const req={result:db};queueMicrotask(()=>req.onsuccess());return req}},
 Option:function(label,value){this.value=value},confirm:()=>true,
 document:{querySelector:()=>({}),querySelectorAll:()=>[]},
 setSession(f,d){ctx.frames=f;ctx.synthetic=d},table(){},setFrame(){},rebuild(){ctx.rebuilt=true},
 frames:[{w:2,h:1,p:new Float32Array([42,NaN]),solution:{n:12}}],current:0,synthetic:false,
 candidates:[{status:'Rejected'}],shifts:[],scanSettings:{sigma:5},scanDone:true,mode:'frame',zoom:2,selected:null}
vm.runInNewContext(fs.readFileSync('dist/sessions.js','utf8'),ctx)
async function test(){
 $('observer').value='F51'
 await $('saveLab').onclick()
 assert.equal(records.size,1)
 ctx.frames[0].p[0]=0
 ctx.candidates[0].status='Unreviewed'
 $('observer').value='500'
 ctx.confirm=()=>false
 await $('openLab').onclick()
 assert.equal(ctx.frames[0].p[0],0)
 ctx.confirm=()=>true
 await $('openLab').onclick()
 assert.equal(ctx.rebuilt,true)
 assert.deepEqual(ctx.frames[0].p,new Float32Array([42,NaN]))
 assert.equal(ctx.frames[0].solution.n,12)
 assert.equal(ctx.candidates[0].status,'Rejected')
 assert.equal($('observer').value,'F51')
 await $('deleteLab').onclick()
 assert.equal(records.size,0)
 assert.equal(ctx.frames[0].p[0],42)
 console.log('Passed save, cancel, restore and delete checks with simulated storage')
}
test().catch(e=>{console.error(e);process.exitCode=1})
