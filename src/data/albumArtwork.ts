import type {Film196} from './musicIndex196'

// The Korean single shares the EP's artwork. Use its existing URL so cached
// copies of the old single image cannot be served for this release.
export function albumArtwork(id:string):string {
  const key=id==='baby-flower'?'love-pop-pt1':id
  return 'media/albums/'+key+'.webp'
}

// The two editions must also work with a stale catalogue in an open tab.
export function filmArtwork({id,album}:Pick<Film196,'id'|'album'>):string {
  if(id==='6q8UMVXhXsE')return albumArtwork('baby-flower')
  if(id==='QYJROwbyeHQ')return albumArtwork('baby-flower-jp')
  return album?albumArtwork(album):'media/hero-640.webp'
}
