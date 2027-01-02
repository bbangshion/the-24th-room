import type {Member} from '../../data/model'
// Each member has three concept photographs in the existing Andless exhibition
export const firstLook=[1,1,2,1,3,1,1,1,3,2,1,3,2,2,1,1,1,3,1,1,1,1,1,1]
export const albumPortrait=(m:Member,index:number,high=false)=>'portraits/dec26/andless-'+m.id.toLowerCase()+'-'+index+(high?'-hd':'-m')+'.webp'

export const coverKey=(m:Member)=>'wav.portrait.2061.'+m.id
export function preferredCover(m:Member):number{
  try{
    const value=localStorage.getItem(coverKey(m))
    if(value!==null&&/^[0-3]$/.test(value))return Number(value)
  }catch{/* The gallery also works in private browsing */}
  return firstLook[m.index-1]
}

// Many of the second and third prints are horizontal compositions.
// Keep the subject in both the square home grid and the 4:5 index.
const focusX:Record<string,string>={
  '2-3':'28%', '3-3':'36%', '5-3':'46%', '7-2':'100%', '9-2':'4%',
  '10-3':'98%', '11-1':'35%', '12-1':'20%', '14-3':'37%', '15-1':'55%',
  '16-3':'98%', '17-2':'31%', '19-2':'14%', '22-2':'40%', '23-2':'69%'
}
export const focusPoint=(m:Member,i:number)=>focusX[m.index+'-'+i]||'50%'
