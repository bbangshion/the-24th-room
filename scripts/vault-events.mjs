// Build the same event calendar used by the React route without running UI side effects.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
const { outputFiles } = await build({
  entryPoints: ['src/features/archive/programCalendar.ts'],
  platform: 'node',
  bundle: true,
  write: false,
  format: 'esm',
  plugins: [
    {
      name: 'calendar',
      setup(b) {
        b.onResolve({ filter: /i18n\/records$/ }, () => ({ path: 'names', namespace: 'calendar' }))
        b.onResolve({ filter: /app\/routes$/ }, () => ({ path: 'links', namespace: 'calendar' }))
        b.onLoad({ filter: /.*/, namespace: 'calendar' }, () => ({
          contents: 'export const href=()=>"",memberNames=()=>""',
        }))
      },
    },
  ],
})
const { programs } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const { events } = JSON.parse(readFileSync('public/data/latest.json'))
const { fans, live, air, applications } = programs('ko', events)
const rows = [
  ...events,
  ...fans.map((e) => ({ ...e, type: 'fansign' })),
  ...live,
  ...air,
  ...applications.map((e) => ({
    ...e,
    type: e.id.endsWith('1') ? 'deadline' : 'opening',
    parent: e.id.slice(6, e.id.lastIndexOf('-')),
  })),
]
process.stdout.write(JSON.stringify(rows))
