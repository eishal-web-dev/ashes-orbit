'use strict'
const assert=require('node:assert/strict')
const {translation,wideScan}=require('../wide-motion')
const {evaluate,synthetic}=require('../validate-motion')
const ref=[[10,10],[55,18],[90,94],[100,26],[80,31],[62,76]].map(([x,y])=>({x,y}))
const next=ref.map(p=>({x:p.x+37.25,y:p.y-10.125}))
next[5].x+=8
assert.deepEqual(translation(ref,next),{dx:37.25,dy:-10.125,support:5})
assert.throws(()=>translation(ref,next.slice(0,4)),{code:'INSUFFICIENT_STARS'})
assert.throws(()=>translation(ref,Array(6).fill(next[0])),{code:'INSUFFICIENT_STARS'})
assert.deepEqual(evaluate(synthetic(101,4,50),wideScan).linked,{matched:1,missed:0,unmatched:0})
assert.deepEqual(evaluate(synthetic(101,0,0),wideScan).linked,{matched:0,missed:0,unmatched:0})
console.log('Wide motion checks passed')
