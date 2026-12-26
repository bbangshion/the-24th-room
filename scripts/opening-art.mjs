// Pass the local directory containing the Divine02 101Z originals as S01.webp … S24.webp.
import sharp from 'sharp'
import {join} from 'node:path'
const edits={2:[1.7,.14,0],3:[1.06,.35,.05],6:[1.04,.5,.035],7:[1.04,.5,.04],9:[2.24,.55,.04],10:[1.11,.3,0],11:[1.04,.5,.015],14:[1.85,.47,0],18:[1.02,.5,.113],19:[1.04,.5,.04],24:[2,.35,0]}
const frames=[]
for(let n=1;n<=24;n++){
  const src=sharp(join(process.argv[2],'S'+String(n).padStart(2,'0')+'.webp'))
  const {width,height}=await src.metadata()
  const [zoom,focus,down]=edits[n]||[1.04,.5,0]
  const w=Math.floor(width/zoom)
  const input=await src.extract({left:Math.floor((width-w)*focus),top:Math.floor(height*down),width:w,height:w}).resize(256,256).png().toBuffer()
  frames.push({input,left:256*((n-1)%6),top:256*Math.floor((n-1)/6)})
}
const sheet=await sharp({create:{width:1536,height:1024,channels:3,background:'#222124'}}).composite(frames).png().toBuffer()
for(const hd of [true,false]){
  await sharp(sheet).resize(hd?1536:648).webp({quality:hd?88:80,effort:6}).toFile('src/features/home/divine02-101z'+(hd?'-hd':'')+'.webp')
}
