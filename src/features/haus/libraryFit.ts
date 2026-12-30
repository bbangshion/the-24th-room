import * as T from 'three'
import { coffeeTable, shelfMount } from './roomLayout167'
import { members } from '../../data/catalog'
import { asset } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { colorOf, copyFor, symbolFor } from '../issues/Favorite'
import { fileFor, issueMember, issueWeek, order, pad } from '../issues/model'
import { shots } from '../issues/looks'
import { bronze, cream, half, ink, label, oak, plant, walnut } from './fittings'
import type { Batch } from './surfaces'
import type { SceneData } from './scene'

const pale = (id:MemberId) => new T.Color(colorOf(id)).lerp(new T.Color('#f6ead9'),.46)
const paper = '#fbf2db'
// Fixed above the writing desk wall. It never moves with the editable furniture.
function rail(b: Batch, x: number, mask: number, mount: ReturnType<typeof shelfMount>) {
  const {z:u, upper:height} = mount
  const count = order.filter((_,i)=>mask&(1<<i)).length
  b.at({x:-x, z:u, y:height, ry:half},()=>{
    b.hit('shelf',0,.183,.164,1.13,.458,.3)
    b.face(0,.115,.012,1.56,.9,'shade',ink)
    b.box(0,.193,.036,1.1,.43,.05,walnut,'timber')
    b.box(0,.18,.068,1.03,.375,.016,'#624735','timber')
    if(!count){
      b.print(0,.181,.078,.527,.109,250,54,label('W A V    E D I T I O N S','#453021','#f7dfb6'))
      for(const sign of [-1,1]) b.box(sign*.309,.182,.079,.058,.004,.004,bronze,'brass')
    }
    for(const y of [-.025,.391]) b.box(0,y,.159,1.13,.042,.292,walnut,'timber',.005)
    for(const sign of [-1,1]) b.box(.529*sign,.188,.153,.031,.382,.268,oak,'timber')
    b.box(0,.366,.255,1.01,.006,.032,'#ffe3b7','bulb')
    // Etched display rail, twin brass runners and flush catches.
    for(const y of [-.004,.373])b.box(0,y,.294,1.075,.007,.009,bronze,'brass')
    for(const x of [-.512,.512]){
      b.box(x,.186,.29,.007,.364,.009,bronze,'brass')
      b.box(x*.94,.195,.30,.01,.065,.012,bronze,'brass',.002)
    }
    b.box(0,.055,.291,1.02,.105,.003,'#c7dfeb','glass')
    b.box(0,.109,.291,1.02,.003,.004,'#af9a71','brass')
    b.face(0,.315,.08,1.18,.241,'halo','#f8b761')
    b.print(0,-.024,.307,.324,.036,161,19,label('WAV   /   '+pad(count)+'   OF   24',ink,cream))
    for(let i=0; i<24; i++) {
      b.box((i-11.5)*.041,.001,.232,.035,.005,.097,mask&(1<<i)?bronze:ink,'brass')
    }
    if(count===24) {
      // A single plate split across twenty-four rounded spines with visible seams.
      const [s,t,w,h]=b.mat.photo(asset('media/haus/mark.webp'),336,92,false,undefined,undefined,(c,W,H,img)=>{
        c.fillStyle='#151516';c.fillRect(0,0,W,H)
        const dw=H*img.naturalWidth/img.naturalHeight
        c.drawImage(img,(W-dw)/2,0,dw,H)
      })
      for(let i=0;i<24;i++)
        b.face((i-11.5)*.041,.145,.286,.039,.247,'photo','#ffffff',[s+i*w/24,t,w/24,h])
    }
  })
  if(!count)return
  const covers = new T.InstancedMesh(new T.BoxGeometry(.199,.319,.039),new T.MeshStandardMaterial({roughness:.69}),count)
  covers.name='WAV Editions'
  let instance=0
  order.forEach((id,i)=>{
    if(!(mask & (1<<i)))return
    covers.setMatrixAt(instance,new T.Matrix4().makeTranslation(-x+.185,height+.165,u-(i-11.5)*.041))
    covers.setColorAt(instance++,pale(id))
  })
  covers.castShadow=true
  covers.receiveShadow=true
  b.bindings=covers
  b.root.add(covers)
}
function mailer(b:Batch,data:SceneData) {
  const issue=issueWeek(data.today)
  b.at({x:1.14,z:-.971,y:data.exhibits.waiting ? .758 : .493,ry:-.105},()=>{
    b.contact(0,0,.53,.42,.002)
    b.at({y:.018,rx:-half,rz:-.087},()=>{
      b.hit('post',0,0,.012,.383,.278,.048)
      b.box(0,0,0,.358,.251,.032,'#bf9969','matte',.006)
      b.box(0,.103,.017,.342,.006,.003,'#a07b4a')
      b.print(-.043,.002,.018,.213,.132,158,96,(c,w,h)=>{
        c.fillStyle=paper; c.fillRect(0,0,w,h)
        c.fillStyle=ink; c.font='bold 10px sans-serif'
        c.fillText('WAV EDITIONS    /    '+pad(issue+1),11,16)
        c.font='italic 22px Georgia,serif'
        c.fillText(copyFor(issueMember(issue))[0],10,48,136)
        for(let i=0;i<31;i++) c.fillRect(10+i*4.32,62,i%3+1,20)
      })
      b.print(.124,-.064,.018,.059,.06,48,48,label('24',colorOf(issueMember(issue)),ink))
    })
  })
}
function magazine(b:Batch, id:MemberId, key:string, high:boolean) {
  const background = pale(id)
  b.hit(key,0,0,.012,.278,.363,.046)
  b.box(0,0,0,.253,.346,.033,background,'linen',.003)
  b.box(.004,0,0,.249,.341,.025,paper)
  b.box(-.122,0,.017,.007,.344,.004,bronze,'brass')
  const local=shots.find(p=>p.members[0]===id)?.image
  const medium=fileFor(id).replace('-hd.', '-m.')
  const cover=b.mat.photo(asset(local||medium),161,190,false,undefined,asset(medium),undefined,
    high && !local ? promote=>{b.promote=()=>promote(asset(fileFor(id)))}:undefined)
  b.face(.002,.009,.0176,.222,.246,'photo','#fff9f6',cover)
  b.print(0,-.141,.018,.224,.048,169,36,(c,w,h)=>{
    c.fillStyle='#'+background.getHexString(); c.fillRect(0,0,w,h)
    c.fillStyle=ink; c.textAlign='left'; c.font='italic 24px Georgia,serif'
    c.fillText(copyFor(id)[0],3,26,w-38)
    c.font='20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
    c.fillText(symbolFor(id),w-30,25)
  })
  b.print(0,.153,.018,.209,.026,136,18,label(key==='monthly'?'WAV    MONTHLY':'WAV    EDITIONS','#'+background.getHexString(),ink))
}

function table(b:Batch,id:MemberId,high:boolean) {
  // Keep the existing album, journal, hall exit and central walking lane clear.
  const x=-1.259,z=-1.13
  b.at({x,z,ry:.42},()=>{
    b.contact(0,0,1.08,.75,.018)
    b.hit('',0,.337,0,.735,.674,.407,true)
    for(const side of [-1,1]){
      b.box(.29*side,.34,0,.037,.62,.314,walnut,'timber',.009)
      b.box(.29*side,.04,0,.042,.041,.318,bronze,'brass')
    }
    b.box(0,.184,0,.57,.029,.32,oak,'timber')
    b.box(0,.654,0,.742,.046,.408,walnut,'timber',.014)
    b.box(0,.634,.01,.72,.008,.381,bronze,'brass')
    b.box(0,.681,0,.7,.008,.37,pale(id),'linen',.003)
    b.box(-.131,.748,-.073,.165,.119,.084,oak,'timber')
    b.contact(-.129,0,.41,.28,.687)
    b.at({x:-.126,y:.868,z:.031,rx:-.42},()=>magazine(b,id,'press',high))
    b.at({x:.174,y:.69,z:0},()=>{
      b.contact(0,0,.32,.27,.001)
      if(id==='S21'){
        b.lathe(0,.012,0,.084,.024,cream)
        b.lathe(0,.123,0,.008,.214,bronze,'brass')
        b.line([[-.109,.122,.025],[-.116,.2,.025],[0,.274,.025],[.116,.2,.025],[.109,.122,.025]],.014,'#e699bb')
        for(const d of [-1,1]){
          b.oval(.096*d,.107,.026,.067,.119,.101,'#e384a8')
          b.oval(.072*d,.107,.026,.044,.107,.094,'#ecd2ce','linen')
        }
        b.line([[.087,.126,.063],[.115,.082,.091],[.098,.061,.105]],.003,bronze,'brass')
        b.oval(.098,.036,.105,.045,.055,.043,'#e54851')
        for(const d of [-1,1]) b.oval(.098+.008*d,.06,.105,.025,.008,.021,'#698555')
      } else if(id==='S12'){
        b.box(0,.071,0,.209,.135,.076,'#242634','matte',.018)
        b.box(0,.12,0,.207,.04,.078,'#ccc6c0','brass',.005)
        b.at({x:-.02,y:.067,z:.063,rx:half},()=>{
          b.lathe(0,0,0,.052,.062,ink)
          b.lathe(0,.032,0,.043,.008,bronze,'brass')
          b.lathe(0,.038,0,.035,.006,'#193a5e','brass')
        })
        b.lathe(.086,.049,.104,.033,.099,'#d19938')
        b.lathe(.086,.103,.104,.035,.013,ink)
      } else if(id==='S19'){
        plant(b,.029,.002,-.041,.54)
        b.at({x:-.042,y:.083,z:.064,rx:-.32},()=>{
          b.box(0,0,0,.124,.165,.028,ink)
          b.print(0,0,.015,.11,.151,64,90,(c,w,h)=>{
            c.fillStyle='#162320';c.fillRect(0,0,w,h)
            c.font='32px sans-serif'; c.fillText(symbolFor(id),13,46)
            c.fillStyle=cream;c.font='10px serif';c.fillText('MIDNIGHT',5,76)
          })
        })
      } else if(id==='S20'){
        b.box(0,.086,0,.239,.161,.175,'#c38043','linen',.051)
        for(let j=-1;j<=1;j++) b.oval(j*.071,.153,0,.104,.089,.178,'#e9ad6d','linen')
        b.box(0,.084,.087,.201,.132,.019,'#ffe0a8','linen',.009)
        b.at({x:-.054,y:.024,z:.124,rx:-1.33,rz:.24},()=>{
          b.box(0,0,0,.089,.114,.007,paper)
          b.face(0,.01,.004,.081,.081,'photo',paper,b.mat.photo(asset(fileFor(id).replace('-hd.','.')),60,60))
        })
      } else {
        b.at({ry:-.2,rx:-.1,y:.109},()=>{
          b.box(0,0,0,.167,.215,.043,pale(id),'linen',.01)
          b.print(0,.009,.022,.15,.191,75,96,(c,w,h)=>{
            c.fillStyle=paper;c.fillRect(0,0,w,h)
            c.fillStyle=ink;c.font='38px sans-serif';c.textAlign='center'
            c.fillText(symbolFor(id),w/2,55)
            c.font='italic 12px serif';c.fillText(copyFor(id)[0],w/2,80,w-4)
          })
        })
      }
    })
  })
  b.readingPoint=new T.Vector3(x,.86,z)
}
export function readingCorner(b:Batch,data:SceneData,x:number,z:number) {
  if(data.theme)table(b,data.theme.memberId,data.high)
  else if(data.room==='entry'){
    if(!((data.bindings??0)&(1<<24)))mailer(b,data)
    if(data.postal&&!data.postal.received){
      // The monthly envelope has a separate pocket beside the entry keypad.
      // Its tap surface no longer crosses the parcel or the weekly mailer.
      b.at({x:1.298,z:-z,y:1.294},()=>{
        b.box(0,0,.044,.352,.394,.046,walnut,'timber',.01)
        b.box(0,-.165,.112,.348,.017,.119,bronze,'brass')
        b.box(0,-.136,.167,.348,.055,.008,oak,'timber')
        b.at({z:.118,y:.004,rx:-.145},()=>{
          b.hit('monthly',0,0,0,.322,.366,.081)
          b.box(0,0,0,.246,.313,.028,'#c79f6f','linen',.004)
          b.box(0,.119,.016,.235,.004,.003,bronze,'brass')
          b.print(0,.03,.016,.194,.093,139,66,label('WAV   '+data.today.slice(0,7),paper,ink))
          b.box(-.071,-.098,.015,.048,.05,.003,bronze,'brass')
        })
      })
    }
  }
  else if(data.room==='mine'){
    const shelf=data.postal?.spines?.slice(-12)
    const mount=shelfMount(!!shelf?.length)
    rail(b,x,(data.bindings??0)&0xffffff,mount)
    if(shelf?.length)b.at({x:-x,z:mount.z,y:mount.lower,ry:half},()=>{
      b.hit('shelf',0,.1795,.16,1.13,.401,.30)
      b.box(0,.185,.048,1.1,.37,.065,'#6b4a34','timber')
      b.box(0,.374,.207,1.01,.006,.021,'#ffe1ae','bulb')
      b.face(0,.314,.082,1.16,.251,'halo','#f9b969')
      b.box(0,0,.156,1.13,.042,.30,walnut,'timber')
      for(const s of [-1,1])b.box(s*.53,.19,.152,.034,.38,.276,oak,'timber')
      b.print(0,0,.309,.344,.032,178,17,label('MONTHLY   /   '+shelf.at(-1)!.slice(0,4),ink,paper))
      shelf.forEach((key,i)=>{
        const p=(i-5.5)*.082
        b.box(p,.173,.176,.075,.304,.192,pale(key.slice(8) as MemberId),'linen')
        b.box(p,.052,.273,.07,.006,.003,bronze,'brass')
        b.print(p,.276,.274,.06,.038,30,19,label(key.slice(5,7),cream,ink))
      })
    })
  }
  else if(data.room==='lounge'){
    const issue=data.deskNo??issueWeek(data.today)
    const monthlyId=data.postal?.recipient
    const t = coffeeTable
    b.at(t.frame, () => {
      if(monthlyId)b.at({...t.books,y:t.surface+.068+.0165,rx:-half,ry:.069},()=>{
        magazine(b,monthlyId,'monthly',false)
        b.box(-.078,-.163,.021,.014,.067,.002,bronze,'brass')
      })
      b.at({...t.weekly,y:t.surface+.0165,rx:-half},()=>{
        magazine(b,issueMember(issue),'post',data.high)
        if(issue!==issueWeek(data.today)||((data.bindings??0)&(1<<24))){
          b.box(.072,-.158,.02,.014,.086,.0018,'#9e3643','linen')
          b.box(.072,-.194,.021,.015,.005,.002,bronze,'brass')
        }
      })
      const born=members.find(m=>m.birth.slice(-5)===data.today.slice(-5))
      if(born)b.at({...t.gift,y:t.surface},()=>{
        const color=born.color||'#ecd2b4'
        b.contact(0,0,.225,.16,.002)
        b.box(0,.046,0,.136,.089,.099,color,'linen',.004)
        b.box(0,.094,0,.144,.014,.107,paper,'linen',.003)
        b.box(-.04,.053,0,.012,.103,.109,bronze,'brass')
        for(const sign of [-1,1])b.oval(-.039+.018*sign,.111,0,.021,.008,.01,bronze,'brass')
        b.print(.015,.049,.051,.095,.046,150,70,label('HBD   '+born.ko,paper,ink))
      })
    })
  }
}
