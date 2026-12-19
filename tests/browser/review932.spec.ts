import {test,expect} from '@playwright/test'
test('Member filters recover after inspecting untagged recordings',async({page})=>{
 await page.goto('/#/home/os/channel?member=S21')
 const filter=page.getByLabel('전체에서 멤버 미태그만')
 await filter.check()
 await expect(page.locator('.osScreen')).toBeVisible()
 await filter.uncheck()
 await expect(page.locator('select').filter({has:page.locator('option[value="S21"]')}).first()).toHaveValue('S21')
})
test('Incomplete Gravity totals do not imply a percentage',async({page})=>{
 await page.goto('/#/archive/gravity')
 await page.getByLabel('Gravity 검색').fill('Two Big WAVes')
 await page.locator('.gravity-card').filter({hasText:'멤버 배치'}).locator('.text-link').press('Enter')
 const dialog=page.getByRole('dialog')
 await expect(dialog.getByText(/후보 합계와 총계/)).toHaveCount(7)
 await expect(dialog.locator('.vote-number b')).toHaveCount(0)
})
