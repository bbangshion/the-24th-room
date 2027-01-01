import type { Photo } from '../../data/model.ts'
export type PhotoGroup='all'|'officialX'|'cosmoRoom'|'concept'|'editorial'|'behind'|'stage'|'social'|'fan'|'post'|'other'|'polaroid'|'blog'|'press'
export function photoGroups(p:Photo):PhotoGroup[] {
  if(p.origin==='imbc-press')return ['press']
  const isPost=/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/[a-z0-9_]+\/status\/\d+/i.test(p.source)
  let group:PhotoGroup
  switch(p.collection){
    case 'concept':case 'editorial':case 'stage':case 'fan':case 'behind':group=p.collection;break
    case 'sns':case 'twitter':case 'x-post':case 'instagram':case 'polaroid':case 'official':group='social';break
    default:group=p.origin==='official-profile'||p.id.startsWith('portrait-s')?'concept':
      isPost||p.source.includes('instagram.com/')?'social':'other'
  }
  const groups:PhotoGroup[]=[group]
  if(isPost)groups.push('post')
  if(p.origin==='cosmo-room'&&isPost)groups.push('cosmoRoom')
  if(isPost&&/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/triplescosmos\/status\//i.test(p.source))groups.push('officialX')
  if(p.collection==='polaroid')groups.push('polaroid')
  if(p.origin==='official-blog')groups.push('blog')
  return groups
}
