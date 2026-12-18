// Heliocentric ecliptic coordinates in AU, fixed two-body elements.
function orbitalPoint(el,days){
 const r=Math.PI/180,M=(el.ma+days*el.n)*r
 let E=M
 for(let k=0;k<9;k++)E-=(E-el.e*Math.sin(E)-M)/(1-el.e*Math.cos(E))
 const u=el.a*(Math.cos(E)-el.e),v=el.a*Math.sqrt(1-el.e**2)*Math.sin(E)
 const w=el.w*r,i=el.i*r,o=el.om*r
 const X=u*Math.cos(w)-v*Math.sin(w),Y=u*Math.sin(w)+v*Math.cos(w)
 return [X*Math.cos(o)-Y*Math.cos(i)*Math.sin(o),X*Math.sin(o)+Y*Math.cos(i)*Math.cos(o),Y*Math.sin(i)]
}
function startOrrery(){
 const select=$('bodyName'),day=$('orbitDay'),tilt=$('orbitTilt')
 select.innerHTML=elementsDB.map((e,k)=>'<option value="'+k+'">'+e.name+'</option>').join('')
 const stars=Array.from({length:130},(_,k)=>'<circle cx="'+(k*131.519%800)+'" cy="'+(k*k*0.738%430)+'" r="'+(.4+k%4*.18)+'" fill="#a1b5cd" opacity=".42"/>').join('')
 const date=jd=>new Date((jd-2440587.5)*86400000).toISOString().slice(0,10)
 function update(){
  const el=elementsDB[+select.value],days=+day.value,a=+tilt.value*Math.PI/180
  const project=([x,y,z])=>[400+59*x,215-59*(y*Math.cos(a)+z*Math.sin(a))]
  const path=(fn,color,width,dash='')=>'<path d="M'+Array.from({length:241},(_,j)=>project(fn(j/240)).map(v=>v.toFixed(2)).join(',')).join(' L')+' Z" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
  const p=orbitalPoint(el,days),[x,y]=project(p)
  $('orbitMap').innerHTML=stars+[1,2,3].map(n=>path(t=>[n*Math.cos(2*Math.PI*t),n*Math.sin(2*Math.PI*t),0],'#344965',1,'4 5')).join('')+
   path(t=>orbitalPoint(el,t*360/el.n),'#63e4db',2)+
   '<circle cx="400" cy="215" r="18" fill="#ffc35b" opacity=".12"/><circle cx="400" cy="215" r="8" fill="#ffcc71"/><text x="414" y="219" fill="#ffdc98">Sun</text>'+
   '<circle cx="'+x+'" cy="'+y+'" r="14" fill="#71fff0" opacity=".18"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="white"/><text fill="#bafff7" text-anchor="'+(x>400?'end':'start')+'" x="'+(x+(x>400?-13:13))+'" y="'+(y+5)+'">'+el.name+'</text>'
  $('orbitReadout').textContent=date(el.epoch+days)+' · '+Math.hypot(...p).toFixed(3)+' AU from Sun · '+el.per.toFixed(1)+' day period · '+el.i.toFixed(2)+'° inclination'
  $('orbitSource').href='https://ssd-api.jpl.nasa.gov/sbdb.api?sstr='+el.name.split(' ')[0]+'&full-prec=true'
  $('tiltVal').textContent=tilt.value+'°'
 }
 select.onchange=()=>{day.max=Math.round(elementsDB[+select.value].per);day.value=0;update()}
 day.oninput=tilt.oninput=update
 select.onchange()
}
if(typeof module!=='undefined')module.exports={orbitalPoint}
else startOrrery()
