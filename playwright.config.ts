import { defineConfig, devices } from '@playwright/test'

const actions=process.env.GITHUB_ACTIONS === 'true'
const chrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
export default defineConfig({
  testDir: './tests/browser', workers: 1, retries: actions?1:0, timeout: 125_000, expect: {timeout: 30_000},
  reporter: actions ? [['list'],['github'],['./tests/browser/ci-summary.ts']] : 'list',
  use: { actionTimeout:30_000, baseURL:'http://127.0.0.1:4173', serviceWorkers:'block',
    // Only the preview server is reachable. Third-party feeds are fulfilled by test fixtures.
    proxy:{server:'http://127.0.0.1:1',bypass:'127.0.0.1,localhost'},
    launchOptions:chrome?{executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']}:undefined },
  projects: [
    { name:'desktop', use:{...devices['Desktop Chrome'],viewport:{width:1440,height:980}} },
    { name:'mobile', use:{...devices['Pixel 7'],browserName:'chromium'} },
    ...(process.env.ARCHIVE_TEST_WEBKIT ? [{name:'webkit',testMatch:['**/polish183.spec.ts','**/direct182.spec.ts','**/integration181.spec.ts','**/layout155.spec.ts','**/haus180.spec.ts','**/haus176.spec.ts','**/release173.spec.ts','**/credits13.spec.ts','**/entrance122.spec.ts','**/v6.spec.ts','**/v7.spec.ts','**/archive-os.spec.ts','**/archive-pulse.spec.ts','**/media74.spec.ts','**/objekt-minute.spec.ts','**/v8.spec.ts','**/platform83.spec.ts','**/wav9.spec.ts'], use:{...devices['iPhone 13'],launchOptions:{}}}] : []),
  ],
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort', url:'http://127.0.0.1:4173', reuseExistingServer:true },
})
