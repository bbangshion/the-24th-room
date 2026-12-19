import selection from '../../content/current-portraits.json'

// Keep display portraits separate from the historical ASSEMBLE24 catalogue.
export function currentPortrait(id:string){
  const entry=selection[id as keyof typeof selection]
  if(!entry?.slug)throw new Error('Unknown portrait member')
  const {slug,released,focus}=entry
  const base='portraits/current/'+slug
  const edition=slug.slice(-4).toUpperCase()
  return {
    high:base+'.webp', image:base+'-small.webp',
    source:'https://objekt.top/?artist=triples&search='+slug,
    credit:'tripleS · Divine02 '+edition,
    released,focus,
  }
}
