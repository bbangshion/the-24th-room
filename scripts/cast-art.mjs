// Regenerate after replacing the curated member portraits. The face sheet is one lazy request.
import sharp from 'sharp'
import portraits from '../content/current-portraits.json' with {type:'json'}
const frames=[]
for(let i=0;i<24;i++){
  const {slug,focus:[x,y]}=portraits['S'+String(i+1).padStart(2,'0')]
  const photo=sharp('public/portraits/current/'+slug+'.webp')
  const {width,height}=await photo.metadata()
  const size=Math.min(height,Math.round(width*.83))
  const start=(p,total)=>Math.max(0,Math.min(total-size,Math.round(total*p/100-size/2)))
  const input=await photo.extract({left:start(x,width),top:start(y+(i===2?12:i===5||i===10?5:0),height),width:size,height:size}).resize(112,112).png().toBuffer()
  frames.push({input,left:i%6*112,top:Math.floor(i/6)*112})
}
await sharp({create:{width:672,height:448,channels:3,background:'#211f1c'}}).composite(frames).webp({quality:89,effort:6}).toFile('src/components/cast.webp')
