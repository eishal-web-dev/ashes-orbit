// ADES 2022 optical exchange format. Generates a local file only.
function adesXML(points,opts){
 const {code,cat,mode,context}=opts
 if(!/^[A-Z0-9]{3}$/.test(code)||code==='500')throw Error('Enter the observing station in Known asteroid search. Geocentric code 500 cannot describe this telescope.')
 if(!/^[A-Za-z0-9_.]{1,8}$/.test(cat)||!['CCD','CMO'].includes(mode))throw Error('Enter the catalog code and detector mode used for this field.')
 if(!points.length)throw Error('Choose a calibrated track.')
 function field(k,v,max=100){
  const s=String(v??'').trim()
  if(!s||s.length>max||/[\x00-\x1f]/.test(s))throw Error('Check the '+k+' field.')
  return '<'+k+'>'+s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</'+k+'>'
 }
 const station=field('stn',code)
 let data=points.map(p=>{
  if(!/^T\d{2,6}$/.test(p.track)||!p.sky||!Number.isFinite(p.sky.ra)||!Number.isFinite(p.sky.dec)||p.sky.ra<0||p.sky.ra>=360||Math.abs(p.sky.dec)>90||!p.utcEstimate||!Number.isFinite(Date.parse(p.utcEstimate+'Z')))throw Error('Each observation requires a track, valid sky coordinates and UTC.')
  const ra=p.sky.ra.toFixed(7)
  return '<optical>'+field('trkSub','A'+p.track)+field('mode',mode)+station+field('obsTime',new Date(p.utcEstimate+'Z').toISOString())+field('ra',+ra===360?'0.0000000':ra)+field('dec',p.sky.dec.toFixed(7))+field('astCat',cat)+'</optical>'
 }).join('\n')
 if(context){
  if(!(Number(context.aperture)>0&&/^\d+(\.\d+)?$/.test(context.aperture)))throw Error('Enter a positive telescope aperture in metres.')
  const metadata='<observatory>'+field('mpcCode',code)+'</observatory><submitter>'+field('name',context.submitter)+'</submitter><measurers>'+field('name',context.measurer)+'</measurers><telescope>'+field('design',context.design,35)+field('aperture',context.aperture,6)+field('detector',context.detector,25)+'</telescope>'
  data='<obsBlock><obsContext>'+metadata+'</obsContext>\n<obsData>\n'+data+'\n</obsData></obsBlock>'
 }
 return '<?xml version="1.0" encoding="UTF-8"?>\n<ades version="2022">\n'+data+'\n</ades>\n'
}
if(typeof module!=='undefined')module.exports={adesXML}
