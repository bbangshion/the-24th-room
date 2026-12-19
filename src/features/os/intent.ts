// Character n-gram centroid classifier. Train locally to keep queries off the network.
const examples={
 photo:['사진','포토','사진 찾아줘','화보 사진','멤버 사진','photos','photo','pictures','pics','写真','フォト'],
 signal:['시그널','시그널 출연','signal','signal episodes','SIGNAL LIVE','시그널 보여줘','シグナル','シグナルの動画'],
 fancam:['팬 직캠','직캠','개인 직캠','직켐','직캠 찾아줘','fancam','fan cams','member fancam','チッケム','ファンカム'],
}
function vector(input:string){
 const bag=new Map<string,number>()
 for(const word of input.toLowerCase().normalize('NFKC').split(/[^\p{L}]+/u)){
   if(word.length<2)continue
   for(const length of [2,3,4]){
     for(let at=0;at<=word.length-length;at++){
       const key=word.slice(at,at+length)
       bag.set(key,(bag.get(key)??0)+1)
     }
   }
 }
 const norm=Math.hypot(...bag.values())||1
 bag.forEach((v,k)=>bag.set(k,v/norm))
 return bag
}
export function trainIntent(){
 const model=Object.entries(examples).map(([key,items])=>({key,center:vector(items.join(' '))}))
 return (query:string)=>{
   const q=vector(query)
   let best='',score=.098
   for(const {key,center} of model){
     let dot=0
     for(const [token,value] of q)dot+=(center.get(token)??0)*value
     if(dot>score){best=key;score=dot}
   }
   return best
 }
}
