import {asset} from '../../data/DataSyncService'
import type {SceneData} from './scene'
import type {Batch} from './surfaces'
import {ink,cream,bronze,walnut,oak,half,label,plant,books,door,rug,pendant,sideboard,lamp,windowBay} from './fittings'
import {records,recordCover} from './collection'
import type {Annex} from './annex17'
const pine='#284039',plum='#623740'
export function friend(b:Batch,asleep=false){
 const fur='#b57949',belly='#efd3a7',black='#32201d'
 b.oval(0,.124,0,.211,.243,.175,fur,'linen')
 b.oval(0,.118,.039,.153,.187,.124,belly,'linen')
 for(const d of [-1,1]){
  b.oval(d*.106,.358,0,.117,.113,.079,fur,'linen')
  b.oval(d*.106,.357,.024,.083,.074,.046,'#e6b298','linen')
  b.at({x:d*.117,y:.143,rz:.46*d},()=>b.oval(0,0,0,.079,.156,.082,fur,'linen'))
  b.oval(d*.082,.046,.079,.104,.108,.127,fur,'linen')
  b.oval(d*.082,.046,.131,.072,.064,.033,belly,'linen')
 }
 b.oval(0,.282,.006,.292,.241,.225,fur,'linen')
 for(const d of [-1,1]){
  b.oval(d*.056,.296,.106,asleep?.034:.022,asleep?.006:.026,.017,black)
  if(!asleep)b.oval(d*.056+.003,.3,.113,.005,.006,.005,cream,'bulb')
  b.oval(d*.087,.27,.093,.038,.018,.013,'#d29481','linen')
  b.oval(d*.034,.19,.086,.065,.04,.03,'#914439','linen')
 }
 b.oval(0,.259,.112,.116,.077,.051,belly,'linen')
 b.oval(0,.269,.135,.033,.021,.015,black)
 b.oval(0,.191,.097,.025,.025,.023,bronze,'brass')
}
export function annexRoom(b:Batch,room:Annex,data:SceneData,x:number,z:number){
 const panel=room==='private'?plum:room==='atelier'?'#897565':pine
 function frame(u:number,y:number,v:number,w:number,h:number,url?:string){
  b.box(u,y,v,w+.063,h+.063,.046,ink,'timber')
  b.box(u,y,v+.023,w+.039,h+.039,.009,cream)
  if(url){
   // Keep the whole print, including the edges of a landscape image.
   // An unavailable remote original must not be replaced by a different member.
   const mark=asset('media/haus/mark.webp')
   const texture=b.mat.photo(url,Math.round(240*w/h),240,false,undefined,mark,(ctx,W,H,img)=>{
    const ratio=Math.min(W/img.naturalWidth,H/img.naturalHeight)
    const sw=img.naturalWidth*ratio,sh=img.naturalHeight*ratio
    ctx.fillStyle=img.src===mark?'#000000':'#f0e8da'
    ctx.fillRect(0,0,W,H)
    ctx.drawImage(img,(W-sw)/2,(H-sh)/2,sw,sh)
   })
   b.face(u,y,v+.03,w,h,'photo','#ffffff',texture)
  }else b.print(u,y,v+.03,w,h,120,146,label('24',panel,bronze))
 }
 function lampPair(){
  for(const d of [-1,1]){
   b.box(1.853*d,1.48,.201,.093,.62,.072,bronze,'brass')
   b.box(1.853*d,1.48,.252,.052,.51,.034,'#ffe1aa','bulb')
   b.face(1.853*d,1.48,.266,.79,1.92,'halo','#ffd988')
  }
 }
 if(room==='roof'){
  // Freestanding parapet, four skyline panels, wet acrylic and planted corners.
  b.at({rx:-half},()=>b.face(0,0,0,2*x,2*z,'planks',data.rain?'#674942':'#9e7658'))
  b.at({y:5.1,rx:half},()=>b.face(0,0,0,x*2.01,z*2.01,'matte',data.day?'#aecdda':'#141a28'))
  for(let j=0;j<4;j++){
   const w=j%2?z:x
   b.at({x:[0,-x,0,x][j],z:[-z,0,z,0][j],ry:j*half},()=>{
    b.face(0,2.56,-.01,2*w+.03,5.13,'seoul')
    if(data.rain)b.face(0,2.56,0,2*w,5.1,'droplets')
    b.box(0,.172,.048,w*2,.345,.1,ink)
    b.box(0,.98,.065,w*2,.058,.06,walnut,'timber')
    for(let i=-5;i<=5;i++)b.box(i*(w-.1)/5,.652,.066,.026,.64,.027,ink)
    b.line([[-w,2.4,.044],[0,2.08,.048],[w,2.4,.044]],.008,ink)
    for(let i=-5;i<=5;i++){
     const u=i/6,h=2.08+.32*u*u
     b.lathe(u*w,h-.045,.047,.012,.084,ink)
     b.oval(u*w,h-.113,.047,.069,.085,.069,'#ffdfa4','bulb')
     b.face(u*w,h-.113,.1,.5,.5,'halo','#ffe0a2')
    }
   })
  }
  b.hit('curate17',0,1.5,-z+.08,3.38,1.34,.095)
  b.at({z:z-.13,ry:Math.PI},()=>door(b,'lobby','LOBBY',walnut,true,'01'))
  for(const d of [-1,1]){
   b.at({x:d*1.92,z:-.32,ry:-d*half},()=>{
    b.box(0,.386,0,1.54,.098,.43,oak,'timber',.018)
    for(const side of [-1,1])b.box(side*.645,.174,0,.072,.348,.34,ink)
    b.box(0,.619,-.218,1.54,.394,.051,walnut,'timber')
    b.hit('',0,.4,0,1.56,.82,.52,true)
   })
   plant(b,1.84*d,0,-1.83,1.31);b.hit('',1.84*d,.42,-1.83,.5,.84,.5,true)
  }
  b.print(0,.55,-z+.111,1.07,.194,270,50,label('SEOUL    /    SKY GARDEN'))
  return
 }
 b.at({z,ry:Math.PI},()=>door(b,'lobby','LOBBY','#896039',true,'01'))
 b.at({z:-z},()=>{
  b.box(0,1.284,.051,2*x-.04,2.47,.085,panel,'timber')
  for(const d of [-1,1])for(let i=0;i<12;i++)b.box(d*(x-.07-i*.057),1.28,.119,.033,2.44,.063,room==='private'?plum:walnut,room==='private'?'linen':'timber')
  lampPair()
  b.box(0,2.39,.122,3.39,.017,.04,'#ffdeb0','bulb')
  if(room==='vinyl'){
   sideboard(b,0,.388,2.47,.725,'curate17')
   b.print(0,2.09,.128,1.55,.146,325,32,label('THE 24TH   /   LISTENING ROOM',pine))
   const current=records.find(r=>r.id===data.vinyl)??records.at(-1)!
   const rack=records.filter(r=>r!==current).slice(-4)
   rack.splice(2,0,current)
   rack.forEach((r,i)=>{
    const u=(i-2)*.575
    frame(u,1.583,.141,.469,.469,recordCover(r.id))
    b.hit('album-'+r.id,u,1.583,.19,.521,.521,.079)
   })
   for(const d of [-1,1]){
    b.box(.96*d,.974,.378,.343,.498,.276,walnut,'timber',.018)
    b.box(.96*d,.974,.524,.309,.461,.026,ink)
    for(const j of [0,1])b.at({x:d*.96,y:j?1.089:.892,z:.548,rx:half},()=>{
     b.lathe(0,0,0,j?.058:.115,.025,'#151415')
     b.lathe(0,.014,0,j?.023:.048,.018,j?bronze:'#5d524e','brass')
    })
   }
   b.box(0,.767,.404,.796,.084,.417,ink,'matte',.023)
   b.lathe(-.098,.824,.406,.195,.032,'#131316')
   for(let i=0;i<9;i++)b.lathe(-.098,.841+i*.00035,.406,.187-i*.012,.0006,i%2?'#26252a':'#17171a')
   b.lathe(-.098,.849,.406,.059,.008,'#c99261','brass')
   b.lathe(-.098,.856,.406,.008,.017,cream,'brass')
   b.print(0,.755,.615,.468,.044,260,26,label(current.title,ink,cream))
   b.line([[.26,.82,.27],[.26,.868,.27],[.154,.86,.42],[.047,.847,.46]],.012,bronze,'brass')
   b.hit('curate17',0,1,.405,2.34,.51,.438)
  }else if(room==='atelier'){
   sideboard(b,0,.378,2.874,.754,'curate17')
   for(let i=0;i<3;i++){
    const shot=data.selection17?.[i]||data.exhibits.wall[i]?.url
    const url=shot||data.exhibits.portraits[['S12','S21','S19'][i]]||data.exhibits.rotation
    const draw=()=>frame((i-1)*.758,1.61,.158,.582,.8,url)
    if(shot)b.inGroup(b.privateLayer,draw);else draw()
   }
   b.hit('curate17',0,1.585,.185,2.32,1.01,.11)
   lamp(b,-1.1,.754,.381);books(b,.939,.754,.381,4)
   for(let i=0;i<5;i++)b.box(-.08+i*.01,.761+.01*i,.415,.54,.008,.285,i===4?cream:walnut)
   b.print(0,2.212,.129,1.04,.12,248,32,label('PRINT    /    STUDIO'))
  }else if(room==='storage'){
   sideboard(b,0,.37,3.08,.701,'curate17')
   for(let i=0;i<7;i++){
    const u=(i-3)*.409
    frame(u,1.604,.16,.295,.436,data.exhibits.frames[i]?.url)
    b.box(u,1.301,.205,.22,.036,.009,bronze,'brass')
   }
   b.print(0,2.061,.152,1.534,.163,307,32,label('COLLECTION    /    OBJECTS',pine))
   b.hit('curate17',0,1.6,.197,3.04,.904,.128)
   for(let i=0;i<6;i++)frame((i-2.5)*.362,.904,.386,.281,.281,data.selection17?.[i]||recordCover(records.at(-1-i)!.id))
   b.hit('curate17',0,.917,.407,2.51,.368,.13)
  }else{
   b.box(0,1.471,.164,3.364,1.924,.083,ink)
   b.print(0,1.471,.212,3.216,1.809,684,385,(c,w,h)=>{
    const grad=c.createRadialGradient(w*.5,h*.44,5,w*.5,h*.44,w*.68)
    grad.addColorStop(0,'#45454a');grad.addColorStop(1,'#08080c')
    c.fillStyle=grad;c.fillRect(0,0,w,h);c.fillStyle='#f4dfb8';c.textAlign='center'
    c.font='italic 62px serif';c.fillText('After Hours',w/2,h*.49)
    c.font='16px sans-serif';c.fillText('T H E   2 4 T H     /     P R I V A T E   C I N E M A',w/2,h*.63)
   })
   b.hit('curate17',0,1.47,.24,3.27,1.84,.11)
   sideboard(b,0,.371,2.27,.405,'curate17')
  }
 })
 if(room==='atelier'){
  b.at({x:-x,z:-.04,ry:half},()=>{
   frame(0,1.415,.078,.96,1.33,data.exhibits.portraits[data.decor.poster.member||'S21']||data.exhibits.rotation)
   b.hit('poster17',0,1.416,.122,1.1,1.44,.095)
  })
 }else if(room!=='private')b.at({x:-x,z:-.05,ry:half},()=>windowBay(b,1.97))
 if(room==='storage')b.at({x,z:.3,ry:-half},()=>{
  b.box(0,1.317,.041,1.81,1.24,.068,walnut,'timber')
  for(let i=0;i<6;i++)b.print((i%2-.5)*.808,1.674-Math.floor(i/2)*.35,.087,.719,.254,171,60,label('ADMIT  0'+(i+1),i%2?'#e1c6a1':'#c2c7b0',ink))
  b.hit('tickets',0,1.32,.104,1.81,1.26,.094)
 })
 if(room==='private'){
  for(const s of [-1,1])b.at({x:x*s,ry:-s*half},()=>{
   for(let i=-3;i<=3;i++)b.box(i*.601,1.305,.061,.556,2.331,.102,i%2?plum:'#45232e','linen',.043)
  })
  for(const d of [-1,1]){
   b.box(d*1.127,.278,.482,1.07,.475,.886,plum,'linen',.087)
   b.box(d*1.127,.711,.867,1.07,.794,.208,plum,'linen',.083)
   b.hit('curate17',d*1.127,.55,.51,1.08,1.12,.957,true)
   b.contact(d*1.127,.504,1.42,1.24)
  }
 }else{
  pendant(b,1.53,.62,2.202,.84)
  plant(b,1.833,0,-1.17,1.22);b.hit('',1.833,.455,-1.17,.43,.91,.43,true)
  b.at({x:1.884,z:1.57},()=>{sideboard(b,0,0,.681,.576);books(b,-.15,.576,0,3);lamp(b,.144,.576,-.021)})
 }
 rug(b,0,.035,2.46,2.21,room==='private'?'#703845':room==='atelier'?'#a66c45':'#517466')
}
