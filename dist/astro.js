// Equatorial TAN projection. Display pixels start at the upper left.
function position(f,x,y){
 const h=f.solution?.header||f.header
 if(!h||x<0||y<0||x>=f.w||y>=f.h)return null
 const n=(key,fallback=NaN)=>h[key]==null?fallback:Number(h[key].replace(/[dD]/,'E'))
 if(h.CTYPE1!=='RA---TAN'||h.CTYPE2!=='DEC--TAN'||[1,2].some(i=>!/^deg$/i.test(h['CUNIT'+i]||'deg'))||
 !/^(ICRS|FK5)$/i.test(h.RADESYS||h.RADECSYS||'ICRS')||n('EQUINOX',2000)!==2000||
 n('LONPOLE',180)!==180||Object.keys(h).some(k=>/^(PV[12]_|CPDIS|A_ORDER|B_ORDER|D2IM)/.test(k)))return null
 const cd=Object.keys(h).some(k=>/^CD[12]_[12]$/.test(k))
 if(!cd&&(n('CROTA2',0)||n('CROTA1',0)))return null
 const m=(i,j)=>cd?n('CD'+i+'_'+j,0):n('CDELT'+i)*n('PC'+i+'_'+j,Number(i===j))
 const a=m(1,1),b=m(1,2),c=m(2,1),d=m(2,2)
 if(!(a*d-b*c)||Math.abs(n('CRVAL2'))>90)return null
 const u=x+1-n('CRPIX1'),v=f.h-y-n('CRPIX2'),rad=Math.PI/180
 const xi=(a*u+b*v)*rad,eta=(c*u+d*v)*rad,dec0=n('CRVAL2')*rad
 const t=Math.cos(dec0)-eta*Math.sin(dec0)
 const ra=(n('CRVAL1')+Math.atan2(xi,t)/rad+360)%360
 const dec=Math.atan2(Math.sin(dec0)+eta*Math.cos(dec0),Math.hypot(t,xi))/rad
 return Number.isFinite(ra+dec)?{ra,dec,approx:!!h.AMDX1}:null
}
function epoch(f){
 const h=f.header||{}
 if(h.TIMESYS&&h.TIMESYS!=='UTC')return ''
 const raw=h['DATE-AVG']||h['DATE-OBS']
 let ms=NaN
 if(raw&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z?$/.test(raw))ms=Date.parse(raw.replace(/Z$/,'')+'Z')
 else if(!raw&&h['MJD-OBS'])ms=(Number(h['MJD-OBS'])-40587)*86400000
 if(!h['DATE-AVG'])ms+=500*(f.minutes!=null?f.minutes*60:Number(h.EXPTIME||0))
 return Number.isFinite(ms)&&Math.abs(ms)<8.64e15?new Date(ms).toISOString().slice(0,-1):''
}
function catalogURL(ra,dec,time,code,radius){
 const jd=Date.parse(time+'Z')/86400000+2440587.5
 if(!time||!Number.isFinite(jd)||jd<2411320||jd>2473540||!/^([A-Z0-9]{3})$/.test(code)||!(ra>=0&&ra<360&&dec>=-90&&dec<=90&&radius>=1&&radius<=1200))throw Error('Check coordinates, UTC time, observatory code and radius.')
 return 'https://ssp.imcce.fr/webservices/skybot/api/conesearch.php?'+new URLSearchParams({'-ep':jd,'-ra':ra,'-dec':dec,'-rs':radius,'-mime':'json','-output':'basic','-observer':code,'-filter':120,'-objFilter':'100','-refsys':'EQJ2000','-from':'AshesOrbit'})
}
if(typeof module!=='undefined')module.exports={position,epoch,catalogURL}
