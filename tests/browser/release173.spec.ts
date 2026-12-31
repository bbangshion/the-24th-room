import {expect,test,type Page} from '@playwright/test'

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'})
 await page.addInitScript(()=>{
  if(self===top){
   localStorage.setItem('24th.opened.4','1')
   localStorage.setItem('haus.v8.detail','eco')
  }
 })
})

// Compare clickable siblings inside one rail. Scrollable lists and hidden
// controls do not belong to these groups.
async function layout(page:Page,selector:string){
 const defects=await page.evaluate(async sel=>{
  await document.fonts.ready
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const faults:string[]=[]
  if(document.documentElement.scrollWidth>innerWidth+1)faults.push('page overflow')
  for(const rail of document.querySelectorAll(sel)){
   const rows=Array.from(rail.querySelectorAll<HTMLElement>(':scope > a,:scope > button')).filter(el=>el.offsetWidth&&el.offsetHeight)
   const rects=rows.map(el=>el.getBoundingClientRect())
   rows.forEach((el,i)=>{
    const r=rects[i],name=(el.textContent||el.ariaLabel||el.tagName).trim().slice(0,50)
    if(r.left< -1||r.right>innerWidth+1)faults.push(name+' outside viewport')
    if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)faults.push(name+' clipped')
    for(const other of rects.slice(i+1)){
     if(Math.min(r.right,other.right)-Math.max(r.left,other.left)>1&&Math.min(r.bottom,other.bottom)-Math.max(r.top,other.top)>1)faults.push(name+' overlaps')
    }
   })
  }
  return faults
 },selector)
 expect(defects,selector+' at '+page.viewportSize()?.width).toEqual([])
}

test('17.3 home, navigation, archive and viewer fit phone and ultrawide screens',async({page,isMobile})=>{
 const widths=isMobile?[320,390,430]:[1080,1366,1920,2560,3440]
 await page.goto('/#/home')
 await expect(page.locator('.doors24')).toBeVisible()
 await expect(page.locator('.bar17')).toHaveCount(1)
 for(const width of widths){
  await page.setViewportSize({width,height:isMobile?844:width>=2560?1440:900})
  await layout(page,'.doors24,.bar17,.header-nav,.language-switch')
 }
 await page.goto('/#/media/fancam')
 const card=page.locator('.films17 .media-grid .media-card')
 await expect(card.first()).toBeVisible()
 await layout(page,'.route-tabs,.bar17')
 if(!isMobile){
  const columns=()=>page.locator('.films17 .media-grid').first().evaluate(g=>getComputedStyle(g).gridTemplateColumns.split(' ').length)
  await expect.poll(columns).toBeGreaterThanOrEqual(7)
  await page.keyboard.press('Shift+v')
  await expect(page.locator('.edge17')).toBeVisible()
  for(const width of [1366,1080]){
   await page.setViewportSize({width,height:900})
   await layout(page,'.bar17,.head17,.language-switch')
   const [frame,edge]=await Promise.all([card.first().boundingBox(),page.locator('.side17').boundingBox()])
   expect(frame!.x+frame!.width).toBeLessThanOrEqual(edge!.x+1)
  }
 }
})

test('17.3 translated HAUS controls stay readable in every locale without WebGL',async({page,isMobile})=>{
 await page.addInitScript(()=>{Reflect.deleteProperty(window,'WebGL2RenderingContext')})
 const h=page.locator('dialog.hs')
 for(const [lang,room,option,decorate] of [['en','My room','Room settings','Decorate room'],['ja','自室','空間設定','模様替え'],['ko','내 방','공간 설정','방 꾸미기']]){
  await page.setViewportSize({width:isMobile?320:1366,height:isMobile?790:900})
  await page.emulateMedia({colorScheme:lang==='en'?'light':'dark'})
  await page.goto('/?lang='+lang+'#/home/haus/mine')
  await expect(h.locator('.hsFlat:not([aria-busy])')).toBeVisible()
  await expect(h.locator(':scope > nav button[aria-pressed=true]')).toHaveText(room)
  await expect(h.locator('footer').getByText(decorate,{exact:true})).toHaveCount(1)
  await layout(page,'.hs>header,.hs>nav,.hsLocation')
  await h.locator(':scope > header button').last().click()
  await expect(h.locator('.hsSheet header b').first()).toHaveText(option)
  await layout(page,'.hsSheet .hsRow')
 }
})

test('17.3 HAUS releases its canvas on freeze and restores the desk camera and rate',async({page,isMobile})=>{
 await page.goto('/#/home/haus/mine')
 const h=page.locator('dialog.hs'),ready=h.locator('.hsCanvas[data-ready]'),stats=h.locator('.hsStats')
 await expect(h.locator('.hsCanvas[data-ready],.hsFlat:not([aria-busy])')).toHaveCount(1)
 if(!await ready.count()){
  await expect(h.locator('.hsFlat')).toContainText('2D')
  await expect(h.getByRole('button',{name:'내 방 책장'})).toBeVisible()
  return
 }
 await h.locator(':scope > header button').last().click()
 const rate=h.locator('.rates173')
 await expect(rate.getByText('120 FPS')).toBeVisible({visible:!isMobile})
 const choice=isMobile?30:120
 await rate.getByText(choice+' FPS',{exact:true}).click()
 await expect(ready).toHaveAttribute('data-rate',String(choice))
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('haus.rate173'))).toBe(String(choice))
 await h.getByText('성능 표시 OFF',{exact:true}).click()
 await h.locator('.hsSheet header button').first().click()
 await h.getByRole('button',{name:'책상 보기',exact:true}).click()
 await expect(stats).toHaveAttribute('data-yaw','1.571')
 const coords=()=>stats.evaluate(el=>[el.dataset.x,el.dataset.z,el.dataset.yaw,el.dataset.pitch])
 const before=await coords()
 await page.evaluate(()=>document.dispatchEvent(new Event('freeze')))
 await expect(h.locator('.hsCanvas canvas')).toHaveCount(0)
 await page.evaluate(()=>{document.dispatchEvent(new Event('resume'));window.dispatchEvent(new Event('pageshow'))})
 await expect(ready.locator('canvas')).toHaveCount(1)
 await expect(ready).toHaveAttribute('data-rate',String(choice))
 await expect(stats).toHaveAttribute('data-yaw','1.571')
 expect(await coords()).toEqual(before)
 await expect(ready.locator('canvas')).toHaveCSS('filter','none')
 await expect(ready.locator('canvas')).toHaveCSS('opacity','1')
})

test('17.3 keyboard guard, camera keys and immersive view preserve the loaded frames',async({page,isMobile})=>{
 let loads=0
 await page.route('https://www.youtube-nocookie.com/embed/**',route=>{
  ++loads
  return route.fulfill({contentType:'text/html',body:'<body>player fixture</body>'})
 })
 await page.goto('/#/home/replay')
 const input=page.locator('.stage17 input[type=search]')
 await expect(input).toBeVisible()
 await input.focus()
 await page.keyboard.press('Shift+d')
 await expect(page).toHaveURL(/home\/replay/)
 await input.fill('')
 await input.blur()
 await page.keyboard.press('Shift+/')
 if(isMobile){
  await expect(page.locator('.keys173:visible,.guide173:visible,.screen173 .expand173:visible')).toHaveCount(0)
  return
 }
 await expect(page.locator('.guide173')).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(page.locator('.guide173')).toHaveCount(0)
 await page.keyboard.press('l')
 await expect(page.locator('.screen173 .line17 strong')).toContainText('0:05')
 await page.locator('.wall17 .gold17').click()
 const frames=page.locator('.players17 iframe')
 await expect(frames.nth(1)).toBeVisible()
 await expect.poll(()=>loads).toEqual(await frames.count())
 const n=loads
 await page.keyboard.press('2')
 await expect(page.locator('.players17 article').nth(1)).toHaveAttribute('data-main','true')
 await page.keyboard.press('Shift+f')
 await expect(page.locator('.screen173[data-focus173]')).toBeVisible()
 await page.locator('.screen173 .expand173').click()
 await expect(page.locator('[data-focus173]')).toHaveCount(0)
 await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(false)
 await page.evaluate(()=>{Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true})})
 await page.keyboard.press('Shift+f')
 await expect(page.locator('header.site-header')).toHaveAttribute('inert','')
 await page.keyboard.press('Escape')
 await expect(page.locator('header.site-header')).not.toHaveAttribute('inert','')
 await expect(frames).toHaveCount(n)
 expect(loads).toBe(n)
 await page.keyboard.press('Shift+t')
 await expect(page.locator('.calendar17')).toBeVisible()
})

test('17.3 a split player stays mounted while expanding, folding and returning to search',async({page,isMobile})=>{
 await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<body>player fixture</body>'}))
 await page.goto('/#/archive/search?q=김채원')
 const filter=page.locator('.archive-filters select').first()
 await filter.selectOption('video')
 const result=page.locator('button.result-row').first()
 await expect(result).toBeVisible()
 await filter.blur()
 await page.keyboard.press('Shift+v')
 if(isMobile){
  await expect(page.locator('.side17')).toHaveCount(0)
  await layout(page,'.act17,.language-switch')
  return
 }
 const panel=page.locator('.side17')
 await expect(panel).toBeVisible()
 await result.click()
 const frame=panel.locator('iframe')
 await expect(frame).toBeVisible()
 const token=await frame.evaluateHandle(el=>el)
 await page.keyboard.press('Shift+f')
 await expect(panel).toHaveAttribute('data-focus173','')
 await expect.poll(()=>panel.evaluate(p=>Math.abs(innerWidth-p.clientWidth))).toBeLessThanOrEqual(2)
 await panel.locator('.expand173').click()
 await expect(panel).not.toHaveAttribute('data-focus173','')
 await panel.locator('.head17 button').first().click()
 await expect(panel).toHaveAttribute('data-mini','true')
 expect(await token.evaluate(el=>el===document.querySelector('.side17 iframe'))).toBe(true)
 await token.dispose()
 await panel.locator('.head17 button').last().click()
 await expect(panel).toHaveCount(0)
 await expect(filter).toHaveValue('video')
})
