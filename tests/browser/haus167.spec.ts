import {test, expect, type Page} from '@playwright/test'

const house = (page: Page) => page.locator('dialog.hs')
const press = (page: Page, name: string) => house(page).getByRole('button', { name, exact: true }).first().click()
const close = (page: Page) => house(page).locator('.hsSheet header button').first().click()

test.beforeEach(async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce', colorScheme: 'dark'})
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4','1')
    if(localStorage.getItem('wav15.haus.v1.device')) return
    localStorage.setItem('wav15.haus.v1.device',JSON.stringify({
      room:{userId:'device', themeId:'oak', exhibitSlotIds:Array(6).fill(''),unlockedFurnitureIds:['basic'],featuredObjektId:'',updatedAt:''},
      wall:{slots:[],favoriteMemberIds:[]},
      stick:{userId:'device',held:true,concert:true,colorMemberId:'S21',autoColorEnabled:false,unlockedSkinIds:['Oak'],skinId:'Oak'}
    }))
    localStorage.setItem('wav16.monthly.shelf.1', JSON.stringify({'2026-12.S12':{page:0,title:'',order:[],bound:true,opened:true,touched:1}}))
  })
})

test('16.7 keeps a saved concert lightstick on without filtering the lobby or the room', async ({page}) => {
  await page.goto('/#/home/haus/lobby')
  const h = house(page)
  const scene = h.locator('.hsCanvas[data-ready] canvas, .hsFlat:not([aria-busy])').first()
  await expect(h).toHaveAttribute('data-concert','true')
  await expect(h.locator('.hsWand')).toBeVisible()
  await expect(scene).toHaveCSS('filter','none')
  await expect(scene).toHaveCSS('opacity','1')
  await press(page,'내 방')
  await expect(scene).toHaveCSS('filter','none')
  if(await h.locator('.hsCanvas[data-ready]').count()) {
    await press(page, '3D 설정')
    await press(page,'영화 감상')
    await press(page,'기본 조명')
    await expect(h.getByRole('button',{name:'자연스러운 빛'})).toHaveAttribute('aria-pressed','true')
    await press(page,'응원봉 내려놓기')
    await close(page)
    await page.reload()
    await expect(h).toHaveAttribute('data-concert','false')
    await expect(h.locator('.hsWand')).toHaveCount(0)
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('wav15.haus.v1.device')!).stick)
    expect([s.colorMemberId,s.held,s.concert]).toEqual(['S21',false,false])
  }
})

test('16.7 protects the sill and offers a nearby reversible placement on the 2D layout',async ({page})=>{
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f,t,a) {return a[0].startsWith('webgl') ? null : Reflect.apply(f,t,a)}
    })
  })
  await page.goto('/#/home/haus/mine')
  const h = house(page)
  await expect(h.locator('.hsFlat')).toHaveCSS('filter','none')
  await press(page,'방 꾸미기')
  await press(page,'아래 5cm')
  await expect(h.locator('.hr [role=status]')).toContainText('창틀')
  await press(page,'가까운 빈자리로 이동')
  await expect(h.locator('.hr [role=status]')).not.toContainText('창틀')
  await press(page,'되돌리기')
  await press(page,'다시 실행')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('wav15.haus.v1.device')!).decor)
  expect(await saved()).toBeUndefined()
  await press(page,'적용')
  expect((await saved()).layout.bed.z).toBeLessThan(1.974)
  await page.reload()
  await press(page,'방 꾸미기')
  await expect(h.locator('.hr [role=status]')).not.toContainText('창틀')
  await expect(h.locator('.hrMap>i')).toHaveCount(3)
})

test('16.7 desk view targets the monitor, handset and bound monthly shelf separately', async ({page}) => {
  await page.goto('/#/home/haus/mine')
  const h = house(page), canvas = h.locator('.hsCanvas canvas')
  await expect(h.locator('.hsCanvas[data-ready],.hsFlat:not([aria-busy])')).toHaveCount(1)
  if (!await canvas.count()) {
    await expect(h.locator('.hsFlat')).toContainText('2D')
    await expect(h.getByRole('button',{name:'내 방 책장'})).toBeVisible()
    return
  }
  await press(page,'3D 설정')
  await press(page,'성능 표시 OFF')
  await press(page,'응원봉 내려놓기')
  await close(page)
  await press(page,'책상 보기')
  const stats=h.locator('.hsStats')
  await expect(stats).toHaveAttribute('data-yaw','1.571')
  await expect(canvas).toHaveCSS('opacity','1')
  const box=(await canvas.boundingBox())!
  const camera=await stats.evaluate(o=>({x:Number(o.dataset.x),z:Number(o.dataset.z),pitch:Number(o.dataset.pitch)}))
  const tapPoint=async(u:number,y:number,z:number)=>{
    // Project the local wall coordinate onto a camera looking along world -X.
    const d=camera.x+2.06-z, h=y-1.6, a=camera.pitch
    const depth=d*Math.cos(a)+h*Math.sin(a)
    const factor=box.height/(2*Math.tan((box.width<box.height?67:61)*Math.PI/360)*depth)
    await canvas.click({position:{x:box.width/2+(u+camera.z)*factor,y:box.height/2-(h*Math.cos(a)-d*Math.sin(a))*factor}})
  }
  await tapPoint(0.021,1.164,0.246)
  await expect(h.getByRole('searchbox',{name:'화면 검색'})).toBeVisible()
  await close(page)
  await tapPoint(-0.432,0.861,0.318)
  await expect(h.locator('.hsSheet header')).toContainText('제작자 휴대폰')
  await close(page)
  await tapPoint(0.12,1.73,0.25)
  await expect(page.getByTestId('monthly-shelf')).toBeVisible()
  await expect(page.getByTestId('monthly-shelf').locator('.mySpines button')).toHaveCount(1)
})

test('16.7 desk preview tracks draft rotation without modifying stored furniture', async ({page})=>{
  await page.goto('/#/home/haus/mine')
  const h=house(page)
  await expect(h.locator('.hsCanvas[data-ready],.hsFlat:not([aria-busy])')).toHaveCount(1)
  await press(page,'방 꾸미기')
  await h.getByLabel('가구 선택').selectOption('desk')
  await press(page,'90° 회전')
  if (await h.getByRole('button',{name:'미리보기'}).count()) {
    await press(page,'미리보기')
    await expect(h.locator('.hrPreview').getByRole('button',{name:'책상',exact:true})).toHaveAttribute('aria-pressed','true')
    await expect(h.locator('.hsCanvas canvas')).toHaveCSS('opacity','1')
    await expect(h.locator('.hrPreview .hsSheet')).toBeVisible()
    expect(await h.locator('.hrPreview .hsSheet').evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThan(3)
    await press(page,'편집 계속')
  }
  await close(page)
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('wav15.haus.v1.device')!).decor)).toBeUndefined()
})

test('16.7 closing album details repeatedly keeps the visitor in the gallery', async ({page})=>{
  await page.goto('/#/home/haus/gallery')
  const h=house(page)
  for (const method of ['escape','native','escape']) {
    await press(page,'음반 목록')
    await h.locator('[data-release="access"]').click()
    await expect(h.locator('.hpAlbum')).toBeVisible()
    if (method==='native') {
      // Simulate a system Back for which preventing cancel has no effect.
      await h.evaluate(el=>{
        el.dispatchEvent(new Event('cancel',{cancelable:false}))
        ;(el as HTMLDialogElement).close()
      })
    } else await page.keyboard.press('Escape')
    await expect(h.locator('.hsSheet')).toHaveCount(0)
    await expect(h).toBeVisible()
    await expect(h).toHaveAttribute('data-room','gallery')
  }
})
