// Stable across releases so only the active shards need to be fetched.
export function objektBucket(id:string) {
  let hash=0
  for(let i=0;i<id.length;i++) hash=(Math.imul(hash,31)+id.charCodeAt(i))>>>0
  return 'data/objekt-cards/'+(hash%128).toString(16).padStart(2,'0')+'.json'
}
