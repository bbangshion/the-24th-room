import { test, expect, type Page } from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    localStorage.setItem('24th.opened.4','1')
    HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{
      apply(f,t,a){return a[0].startsWith('webgl')?null:Reflect.apply(f,t,a)}
    })
  })
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+09:00'))
})
async function open(page:Page,id:string){
  await page.goto('/#/home/haus/hall?panel=press&member='+id)
  const desk=page.getByTestId('print-studio')
  await expect(desk).toHaveAttribute('data-member',id)
  const unseal=desk.getByTestId('unseal')
  if(await unseal.count())await unseal.click()
  await expect(desk.locator('.prTicks')).toBeVisible()
  return desk
}
test('weekly insert is positive, uncropped and opens the chosen photo without losing the leaf',async({page,isMobile},info)=>{
  if(isMobile)await page.setViewportSize({width:393,height:800})
  if(!process.env.WAV_PROOF){
    await page.route('**/media/wav-weekly/catalog.json',r=>r.fulfill({json:[1,2,3].map(n=>'andless-s12-'+n)}))
    await page.route('**/media/wav-weekly/*.jpg',r=>r.abort())
  }
  const desk=await open(page,'S12')
  await desk.locator('.prTicks button').nth(4).click()
  const strip=desk.locator('.prStrip'), frames=strip.locator('img')
  await expect(frames).toHaveCount(3)
  await expect.poll(()=>frames.evaluateAll(els=>els.map(e=>(e as HTMLImageElement).naturalWidth))).toEqual([1199,1199,1199])
  for(let i=0;i<3;i++){
    await expect(frames.nth(i)).toHaveCSS('filter','none')
    await expect(frames.nth(i)).toHaveCSS('object-fit','contain')
    await expect(frames.nth(i)).toHaveAttribute('src',new RegExp('andless-s12-'+(i+1)+(process.env.WAV_PROOF?'[.]jpg':'-hd[.]webp')+'$'))
  }
  const fits=()=>desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+2)
  expect(await fits()).toBe(true)
  await page.evaluate(()=>document.fonts.ready)
  if(process.env.WAV_PROOF)await page.screenshot({path:info.outputPath('YeonJi.png'),scale:'device'})
  await strip.getByRole('button').nth(1).click()
  const glass=desk.locator('.prGlass')
  await expect(glass.locator('output')).toHaveText('1199 × 800')
  await expect(glass.locator('img')).toHaveAttribute('src',/andless-s12-2/)
  if(process.env.WAV_PROOF)await page.screenshot({path:info.outputPath('Viewer.png'),scale:'device'})
  await glass.getByText('2×',{exact:true}).click()
  await expect(glass.getByText('2×',{exact:true})).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('ArrowRight')
  await expect(glass.locator('img')).toHaveAttribute('src',/andless-s12-3/)
  await expect(glass.getByText('1×',{exact:true})).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Escape')
  await expect(glass).toHaveCount(0)
  await expect(strip).toBeVisible()
  const flip=desk.locator('.prFilmFoot button')
  await flip.click()
  await expect(flip).toHaveAttribute('aria-pressed','true')
  await flip.click()
  await expect(frames).toHaveCount(3)
  if(isMobile){
    await page.setViewportSize({width:320,height:628})
    await expect.poll(fits).toBe(true)
    await strip.getByRole('button').first().click()
    await page.setViewportSize({width:740,height:360})
    await expect(glass).toBeVisible()
    await expect.poll(()=>glass.evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1)).toBe(true)
    if(process.env.WAV_PROOF)await page.screenshot({path:info.outputPath('Wide.png')})
    await glass.getByRole('button',{name:'닫기'}).click()
  }
})
test('weekly cover, plate and contact sheet keep the same frame when the masters index is offline',async({page})=>{
  await page.route('**/media/wav-weekly/catalog.json',r=>r.fulfill({status:503}))
  const desk=await open(page,'S21')
  const glass=desk.locator('.prGlass')
  for(const [n,selector] of [[0,'.prPortrait'],[2,'[data-leaf="2"] .prPlate'],[6,'.prContact']] as const){
    await desk.locator('.prTicks button').nth(n).click()
    const btn=desk.locator(selector+' button').first()
    await expect.poll(()=>btn.locator('img').evaluate((im:HTMLImageElement)=>im.naturalWidth)).toBeGreaterThan(1000)
    const source=await btn.locator('img').getAttribute('src')
    await btn.click()
    await expect(glass.locator('img')).toHaveAttribute('src',source!)
    await glass.getByRole('button',{name:'닫기'}).click()
    await expect(btn).toBeVisible()
  }
})

if(process.env.WAV_PROOF)test('proof all twenty-four issues and full photo upgrade on request',async({page})=>{
  const desk=await open(page,'S12')
  for(let i=0;i<24;i++){
    await desk.locator('.prBar button').first().click()
    await desk.locator('[data-book="'+i+'"]').click()
    if(await desk.getByTestId('unseal').count())await desk.getByTestId('unseal').click()
    await desk.locator('.prTicks button').nth(2).click()
    const image=desk.locator('[data-leaf="2"] .prPlate img')
    await expect.poll(()=>image.evaluate((im:HTMLImageElement)=>Math.max(im.naturalWidth,im.naturalHeight))).toBeGreaterThanOrEqual(1199)
    await image.click()
    const full=desk.locator('.prGlass img')
    await expect.poll(()=>full.evaluate((im:HTMLImageElement)=>Math.max(im.naturalWidth,im.naturalHeight))).toBeGreaterThanOrEqual(1199)
    if(i>=2)await expect(full).toHaveAttribute('src',/wav-weekly\/.*[.]jpg$/)
    const {default:sharp}=await import('sharp')
    const expected=await sharp('public/'+(await full.getAttribute('src'))!.split('media/').pop()!.replace(/^wav-/, 'media/wav-')).metadata()
    await expect.poll(()=>full.evaluate((im:HTMLImageElement)=>[im.naturalWidth,im.naturalHeight])).toEqual([expected.width,expected.height])
    await desk.locator('.prGlass .prGlassBar button').first().click()
  }
})

