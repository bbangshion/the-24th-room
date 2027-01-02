import {test,expect} from '@playwright/test'

test('HAUS room shortcuts, keyboard disclosure and mobile action row',async ({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('24th.opened.4','1')
    HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{
      apply(f,t,a){return a[0].startsWith('webgl')?null:Reflect.apply(f,t,a)}
    })
  })
  await page.goto('/#/home/haus/mine')
  const h=page.locator('dialog.hs')
  const actions=h.locator('#haus-actions')
  const toggle=h.locator('[aria-controls="haus-actions"]')
  const drawer=actions.getByText('비밀 서랍',{exact:true})
  const all=actions.locator(':scope > button')
  await expect(actions.getByText('방 꾸미기',{exact:true})).toBeVisible()
  const total=await all.count()
  expect(total).toBeGreaterThan(15)
  if(!await page.evaluate(()=>matchMedia('(min-width: 1024px)').matches)){
    await expect(actions.locator(':scope > button:visible')).toHaveCount(total)
    return
  }
  expect(await actions.locator(':scope > button:visible').count()).toBeLessThanOrEqual(7)
  await expect(drawer).toBeHidden()
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(actions.locator(':scope > button:visible')).toHaveCount(total)
  await drawer.focus()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(drawer).toBeHidden()
  await toggle.click()
  await expect(drawer).toBeVisible()
  await h.locator(':scope > header strong').click()
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  await toggle.click()
  await h.locator(':scope > nav button').first().click()
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  await expect(h).toHaveAttribute('data-room','lobby')
})
