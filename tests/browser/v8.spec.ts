import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { invite } from '../../src/features/daily/codec'
import { dailyPlan, dayInSeoul } from '../../supabase/functions/_shared/daily'

const base='https://abcdefghijklmnopqrst.supabase.co'
const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'content-type'}
const root=base+'/functions/v1/super-task'
async function connect(page:Page) {
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:base}}))
  await page.route(base+'/functions/v1/archive-pulse**',r=>r.fulfill({status:503,headers:cors}))
  await page.route(base+'/functions/v1/objekt-sync**',r=>r.fulfill({status:503,headers:cors}))
}
const widthOK=async (page:Page)=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)

for(const level of ['normal','advanced'] as const)test('WAV Daily · '+level+' · play, resume, finish, export and retain',async({page},info)=>{
  const fixed=Date.parse('2026-12-13T02:00:00Z')
  await page.clock.setFixedTime(fixed)
  const day=dayInSeoul(fixed)
  const plan=dailyPlan(day,level)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await connect(page)
  let submits=0
  await page.route(root+'**',async route=>{
    const req=route.request()
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
    if(level==='normal')return route.fulfill({status:429,headers:cors,json:{error:'limited'}})
    if(req.method()==='GET')return route.fulfill({headers:cors,json:{day,level,me:null,top:[],total:0}})
    const input=req.postDataJSON()
    expect(input.level).toBe(level)
    if(input.action==='start')return route.fulfill({headers:cors,json:{day,level,ticket:'a'.repeat(64)}})
    submits++
    expect(input.picks).toEqual(plan.map(q=>q.answer))
    expect(input).not.toHaveProperty('score')
    expect(input.nickname).toBe('WAV')
    return route.fulfill({headers:cors,json:{day,level,me:{rank:1,score:100,percentile:100},top:[{nickname:'WAV',rank:1,score:100}],total:1}})
  })
  await page.goto('/#/lab/daily?challenge='+encodeURIComponent(invite(day,level)))
  await expect(page.locator('.daily-levels button[aria-pressed=true]')).toContainText(level.toUpperCase())
  await widthOK(page)
  await page.locator('.daily-main > .primary').click()
  const question=page.locator('.daily-question')
  for(const [i,q] of plan.entries()){
    if(i===2)await page.reload()
    await expect(question.locator('.daily-line')).toContainText('0'+(i+1)+' / 05')
    if(i===0){
      await expect.poll(()=>question.locator('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0)
      await question.screenshot({path:info.outputPath('portrait.png')})
    }
    await widthOK(page)
    const buttons=question.locator('.daily-choices button')
    await expect(buttons).toHaveCount(q.choices.length)
    for(const index of q.answer)await buttons.nth(index).click()
    if(i===1&&level==='advanced')await page.evaluate(async()=>{
      // Hold the cross-tab lock until reload. A completed tap must survive navigation.
      if(navigator.locks)await new Promise<void>(resolve=>{
        void navigator.locks.request('the-24th-archive.daily.1',async()=>{
          resolve()
          await new Promise<void>(release=>setTimeout(release,9000))
        })
      })
    })
    await question.locator('.primary').click()
  }
  await expect(page.locator('.daily-result h3')).toContainText('100 / 100')
  await expect(page.locator('.daily-result details')).toHaveCount(5)
  await widthOK(page)
  expect(submits).toBe(0)
  if(level==='advanced'){
    await page.locator('.daily-board input').fill('WAV')
    await page.locator('.daily-board button').click()
    await expect(page.locator('.daily-rank')).toContainText('100')
    expect(submits).toBe(1)
  }else{
    await expect(page.locator('.daily-board')).toContainText('지금은 순위를 볼 수 없지만 퀴즈는 계속 풀 수 있어요')
  }
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:15000}),page.locator('.daily-result .primary').click()])
  const path=info.outputPath('story.png')
  await download.saveAs(path)
  const png=await readFile(path)
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1080,1920])
  await page.reload()
  await expect(page.locator('.daily-result h3')).toContainText('100 / 100')
  await expect(page.locator('.daily-levels')).toHaveCount(0)
  await expect(page.locator('.daily-board [role=status]')).toContainText(level==='normal'?'지금은 순위를 볼 수 없지만 퀴즈는 계속 풀 수 있어요':'아직 등록된 점수가 없어요')
  expect(errors).toEqual([])
})

test('Archive • palette and paged search, arrow focus and route to the selected record',async({page})=>{
  await page.goto('/#/archive/search')
  const input=page.locator('.archive-search input')
  await input.fill('S08 ASSEMBLE24 데님 콘셉트')
  await expect(page.locator('#hit-0')).toContainText(/ASSEMBLE24/i,{timeout:12000})
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant','hit-0')
  await input.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('Control+k')
  const field=page.locator('input[role=combobox]')
  await field.fill('S21 Andless 2026-10-21 전후 음방 직캠')
  await expect(page.getByRole('option').first()).toContainText('엠카운트다운')
  await field.press('Enter')
  await expect(page).toHaveURL(/video=xmU3jQzACEs/)
})

test('Base • 7d, partial failure, BaseScan and a keyboard-driven edition chart',async({page},info)=>{
  await connect(page)
  const hour=3600000,end=Math.floor(Date.now()/60000)*60000
  const start=end-168*hour
  const tx='0x'+'e'.repeat(64)
  const points=Object.fromEntries([168,24,1,0].map(h=>{
    const n={minted:168-h,spun:0,sent:168-h}
    return [end-h*hour,{n,m:{S21:n},s:{Divine02:n}}]
  }))
  let reads=0
  await page.route(root+'**',route=>{
    const edition=new URL(route.request().url()).searchParams.get('edition')
    const range={schema:8,since:start,through:end}
    if(edition)return route.fulfill({headers:cors,json:{...range,edition,bins:[[0,5,0,3],[85,11,6,0],[167,9,0,1]]}})
    reads++
    return route.fulfill({headers:cors,json:reads===1?{...range,points,alerts:[{ms:end-7200000,tx,metric:'sent',units:10,edition:'divine02-s21-101z'}]}:[]})
  })
  await page.clock.install()
  await page.goto('/#/objekt/live')
  const market=page.locator('.market-view').first()
  await expect(market.locator('dd').first()).toHaveText('+1')
  await market.locator('.market-windows button').last().click()
  await expect(market.locator('dd').first()).toHaveText('+168')
  await expect(market.locator('.sweeps a')).toContainText('채원 Divine02 101Z')
  await expect(market.locator('.sweeps a')).toHaveAttribute('href','https://basescan.org/tx/'+tx)
  await widthOK(page)
  await market.screenshot({path:info.outputPath('market.png')})
  await page.clock.fastForward(61000)
  await expect(market).toContainText('마지막 확인 기록')
  await expect(market.locator('dd').first()).toHaveText('+168')
  await page.goto('/#/objekt/catalog')
  // The arrivals strip sits above the grid. Wait for the catalogue to
  // replace its fallback before targeting a card on touch WebKit.
  await expect(page.getByTestId('objekt-arrivals')).toBeVisible()
  const firstCard=page.locator('.objekt-card .media-hit').first()
  await firstCard.scrollIntoViewIfNeeded()
  await expect(firstCard).toBeInViewport()
  if (info.project.use.hasTouch) await firstCard.tap()
  else await firstCard.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const chart=page.locator('.trace')
  await expect(chart.locator('output')).toContainText('+1')
  await chart.getByRole('slider').press('Home')
  await expect(chart.locator('output')).toContainText('+3')
  await widthOK(page)
})

test('Daily • light mode, translated prompts and a single attempt across tabs',async({page,context})=>{
  await page.goto('/#/lab/daily')
  await page.getByRole('button',{name:'라이트 모드',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await page.getByRole('button',{name:'English',exact:true}).click()
  await expect(page.locator('.daily-main h2')).toHaveText('Daily 24 Challenge')
  const second=await context.newPage()
  await second.goto('/#/lab/daily')
  await expect(second.locator('.daily-levels')).toBeVisible()
  await second.locator('.daily-levels button').last().click()
  await second.locator('.daily-main > .primary').click()
  await expect(page.locator('.daily-question .daily-choices button')).toHaveCount(6)
  await page.bringToFront()
  await page.getByRole('button',{name:'日本語',exact:true}).click()
  await expect(page.locator('.daily-main h2')).toHaveText('今日の24人チャレンジ')
  await page.locator('.daily-choices button').first().click()
  await page.locator('.daily-question .primary').click()
  await second.bringToFront()
  await expect(second.locator('.daily-question .daily-line')).toContainText('02 / 05')
  await widthOK(second)
  await second.close()
})
