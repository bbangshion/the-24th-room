import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  // Preserve the old 8-page edition when the monthly index cannot be fetched.
  if(!process.env.WAV162_SCREEN)await page.route('**/data/monthly164.json',r=>r.fulfill({status:503,body:''}))
  await page.addInitScript(()=>{
    localStorage.setItem('24th.opened.4','1')
    HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{
      apply(f,t,a){return a[0].startsWith('webgl')?null:Reflect.apply(f,t,a)}
    })
  })
  await page.clock.setFixedTime(new Date('2026-12-30T16:00:00+09:00'))
})
test('16.2 a tagged solo cut, monthly note, year, HQ images and local restore',async({page:p},info)=>{
  await p.route('**/data/monthly164.json',r=>r.fulfill({status:503,body:''}))
  await p.goto('/#/home/editions?member=S21')
  const styles=p.getByTestId('style-index')
  await expect(styles).toBeVisible()
  await styles.getByRole('button',{name:'핑크 헤어',exact:true}).click()
  await expect(styles.locator('.vxShot').first()).toBeVisible()
  await styles.locator('.vxGrid select').first().selectOption('pick')
  await styles.getByRole('button',{name:'내가 고른 컷',exact:true}).click()
  await expect(styles.locator('.vxShot')).toHaveCount(1)
  if(process.env.WAV162_SCREEN)await styles.screenshot({path:info.outputPath('style.png')})
  await styles.locator('.vxShot').first().click()
  await expect.poll(()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wav16.months.device')||'{}').months?.['2026-12']?.people?.S21)).toBe(1)
  await p.goto('/#/my?volume=2026-12')
  const book=p.getByTestId('personal-issue')
  await expect(book.locator('.pvTitle')).toContainText('김채원')
  await expect(book.locator('nav button')).toHaveCount(8)
  await expect.poll(()=>book.locator('.pvOpen img').evaluate((im:HTMLImageElement)=>im.naturalWidth)).toBeGreaterThan(0)
  await book.locator('.pvOpen').click()
  await expect(book.locator('dialog')).toBeVisible()
  await book.locator('dialog button').click()
  await expect(book.locator('dialog')).toBeHidden()
  if(process.env.WAV162_SCREEN)await book.screenshot({path:info.outputPath('issue.png')})
  await book.locator('nav button').nth(6).click()
  await book.getByRole('textbox').fill('12월의 채원이')
  await book.getByRole('combobox').selectOption('2026')
  await expect(book.locator('.pvTitle')).toContainText('김채원')
  await book.locator('nav button').nth(6).click()
  await expect(book.getByRole('textbox')).toHaveValue('')
  await book.getByRole('combobox').selectOption('2026-12')
  await book.locator('nav button').nth(6).click()
  await expect(book.getByRole('textbox')).toHaveValue('12월의 채원이')
  expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
  await book.locator('nav button').first().click()
  for(const mode of [0,1]){
    const pending=p.waitForEvent('download',{timeout:60000})
    await book.locator('.pvSave button').nth(mode).click()
    const download=await pending
    const raw=await readFile(await download.path())
    if(mode){
      expect(raw.readUInt32LE(0)).toBe(0x04034b50)
      expect(raw.readUInt16LE(raw.length-12)).toBe(8)
    }else{
      expect(raw.readUInt32BE(16)).toBe(2400)
      expect(raw.readUInt32BE(20)).toBe(3000)
    }
    if(process.env.WAV162_SCREEN)await download.saveAs(info.outputPath(download.suggestedFilename()))
  }
  await p.evaluate(()=>localStorage.setItem('wav15.haus.press.v1.device',JSON.stringify({0:{marks:[2],opened:true,bound:false,page:2,notes:{2:'내 책갈피'}}})))
  const waiting=p.waitForEvent('download')
  await p.locator('.backup-section button').first().click()
  const filename=await (await waiting).path()
  const data=JSON.parse((await readFile(filename)).toString())
  expect(data.personal.books['0'].notes['2']).toBe('내 책갈피')
  expect(data.data).not.toHaveProperty('personal')
  await p.evaluate(()=>{localStorage.removeItem('wav15.haus.press.v1.device');localStorage.removeItem('wav16.months.device')})
  await p.reload()
  await p.locator('.backup-section input[type=file]').setInputFiles({name:'WAV.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await p.getByRole('button',{name:'현재 기록에 합치기',exact:true}).click()
  await expect.poll(()=>p.evaluate(()=>localStorage.getItem('wav15.haus.press.v1.device'))).toContain('내 책갈피')
  await expect(book.locator('.pvTitle')).toContainText('김채원')
  await p.goto('/#/home/haus/mine?panel=shelf')
  const shelf=p.getByTestId('bookcase')
  await shelf.locator('.pvShelf a[href*="2026-12"]').click()
  await expect(book).toBeVisible()
})
test('16.2 Seoul weather is optional and the manual setting still works',async({page})=>{
  let count=0
  await page.route('https://api.open-meteo.com/**',r=>{
    count++
    return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{current:{time:Date.parse('2026-12-30T07:00:00Z')/1000,
      temperature_2m:7.3,weather_code:61,precipitation:0.9,is_day:1}}})
  })
  await page.goto('/#/home/haus/lounge?panel=seoul')
  const button=page.getByTestId('seoul-weather')
  await expect(button).toBeVisible()
  expect(count).toBe(0)
  await button.click()
  await expect(page.getByText(/7\.3 °C/)).toBeVisible()
  const toggle=page.getByRole('button',{name:'창가에 비',exact:true})
  await expect(toggle).toHaveAttribute('aria-pressed','true')
  await toggle.click()
  await expect(button).toHaveAttribute('aria-pressed','false')
  await expect(toggle).toHaveAttribute('aria-pressed','false')
})

test('16.2 photo editions for all members have distinct pages and keep the personal journal separate',async({page:p},info)=>{
  test.setTimeout(260000)
  const total=process.env.WAV162_SCREEN?16:8
  await p.goto('/#/my?volume=2026-12')
  const issue=p.getByTestId('personal-issue')
  await issue.getByRole('button',{name:'멤버 화보',exact:true}).click()
  const choose=issue.locator('.pvMode select')
  await expect(choose.locator('option')).toHaveCount(24)
  const ids=await choose.locator('option').evaluateAll(rows=>rows.map(row=>(row as HTMLOptionElement).value))
  for(const id of ids){
    await choose.selectOption(id)
    await expect(issue.locator('nav button')).toHaveCount(total)
    await expect(issue.locator('textarea')).toHaveCount(0)
    if(process.env.WAV162_SCREEN){
      const pics=await issue.evaluate(async(el)=>{
        const sources:string[]=[]
        for(const button of el.querySelectorAll('nav button')){
          ;(button as HTMLButtonElement).click()
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
          let img=el.querySelector<HTMLImageElement>('.pvOpen img')
          for(let n=0;n<7&&img;n++){
            try{await img.decode();break}catch{
              await new Promise(done=>setTimeout(done,60))
              img=el.querySelector<HTMLImageElement>('.pvOpen img')
            }
          }
          if(!img?.naturalWidth)throw Error('Missing '+button.textContent+' '+img?.src)
          sources.push(img.src)
        }
        return sources
      })
      expect(new Set(pics).size,id).toBe(total)
    }
  }
  await choose.selectOption('S21')
  await expect(issue.locator('.pvTitle')).toContainText('김채원')
  if(process.env.WAV162_SCREEN){
    await expect(issue.locator('.pvBody')).toContainText('1467 × 2200')
    await issue.screenshot({path:info.outputPath('photobook.png')})
    const download=p.waitForEvent('download',{timeout:60000})
    await issue.locator('.pvSave button').nth(1).click()
    const rendered=await download
    expect(rendered.suggestedFilename()).toBe('WAV-202612-S21-HQ.zip')
    await rendered.saveAs(info.outputPath(rendered.suggestedFilename()))
    const pending=p.waitForEvent('download',{timeout:70000})
    await issue.locator('.pvSave button').nth(2).click()
    const pdf=await pending
    expect(pdf.suggestedFilename()).toBe('WAV-202612-S21.pdf')
    await pdf.saveAs(info.outputPath(pdf.suggestedFilename()))
  }
  await issue.getByRole('button',{name:'내 기록',exact:true}).click()
  await issue.locator('nav button').nth(6).click()
  await expect(issue.getByRole('textbox')).toBeVisible()
  await expect(issue.getByRole('textbox')).toHaveValue('')
})
