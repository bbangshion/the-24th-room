import {expect,type Page} from '@playwright/test'

// Mobile keeps the scrollable row. Desktop exposes secondary actions on demand.
export async function allHausActions(page:Page){
  if(!await page.evaluate(()=>matchMedia('(min-width: 1024px)').matches)) return
  const trigger=page.locator('dialog.hs > footer [aria-controls="haus-actions"]')
  await expect(trigger).toBeVisible()
  if(await trigger.getAttribute('aria-expanded')==='false') await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded','true')
}
