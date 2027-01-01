import {test,expect} from '@playwright/test'
import covers from '../data/albumArtwork202.json' with {type:'json'}

const expected=Object.fromEntries(Object.entries(covers).flatMap(([key,row])=>
  row.videos.map(id=>[id,key+'.webp'])))
const kr='6q8UMVXhXsE',jp='QYJROwbyeHQ'

test('20.2 MV and Live Parts render the reviewed covers on both lists and poster fallback',async({page})=>{
  await page.route(/^https:/,r=>r.abort())
  for(const [tab,attr] of [['mv','data-mv'],['parts','data-part-film']]){
    await page.goto('/#/media/'+tab+'?video='+kr)
    const rows=page.locator('['+attr+']')
    await expect(rows).toHaveCount(20)
    const loaded=await rows.evaluateAll(async (nodes,attr)=>{
      return Promise.all(nodes.map(async row=>{
        const image=row.querySelector('img')!
        image.loading='eager'
        await image.decode()
        if(!image.naturalWidth||image.naturalWidth!==image.naturalHeight)throw Error(image.src)
        return [row.getAttribute(attr),new URL(image.currentSrc).pathname.split('/media/albums/').pop()]
      }))
    },attr)
    expect(Object.fromEntries(loaded)).toEqual(expected)
    const poster=page.locator('.mv196-open .mv196-cover')
    await expect(poster).toHaveAttribute('src',/\/media\/albums\/love-pop-pt1\.webp$/)
    if(tab==='parts'){
      for(const id of [jp,kr]){
        await page.locator('[data-part-film="'+id+'"]').click()
        await expect(poster).toHaveAttribute('src',new RegExp('/media/albums/'+expected[id].replace('.','\\.')+'$'))
        await expect(page.locator('.p200-focus')).toHaveAttribute('data-selected',id)
      }
    }
  }
})
