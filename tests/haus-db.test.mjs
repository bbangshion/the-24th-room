import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
test('HAUS daily claims and guestbook access', async () => {
  const db = new PGlite()
  const one = '00000000-0000-4000-8000-000000000001',
    two = '00000000-0000-4000-8000-000000000002'
  const migration = await readFile(
    new URL('../supabase/migrations/20261228143000_haus.sql', import.meta.url),
    'utf8',
  )
  try {
    await db.exec(
      "create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('request.user_id')::uuid$$;",
    )
    await db.query('insert into auth.users values ($1),($2)', [one, two])
    await db.exec(migration)
    const as = async (id) => db.query("select set_config('request.user_id',$1,false)", [id])
    await as(one)
    await db.exec('set role authenticated')
    const hunt = async (spot = null, token = null) =>
      (await db.query('select public.haus_hunt($1,$2) as r', [spot, token])).rows[0].r
    const book = async (action, text = null, id = null) =>
      (await db.query('select public.haus_book($1,$2,$3,$4) as r', [action, one, text, id])).rows[0].r
    let state = await hunt()
    await assert.rejects(() => hunt('invalid', state.token))
    const n = Date.parse(state.date) / 86400000
    for (const id of ['news', n % 2 ? 'screen' : 'stick', ['albums', 'desk', 'tickets'][n % 3]]) {
      await new Promise((r) => setTimeout(r, 450))
      const old = state.token
      state = await hunt(id, old)
      await assert.rejects(() => hunt(id, old))
    }
    assert.ok(state.reward)
    assert.equal((await hunt()).reward, state.reward)
    const list = await book('write', 'hello')
    await assert.rejects(() => book('write', 'spam'))
    await as(two)
    assert.equal((await book('delete', null, list[0].id)).length, 1)
    assert.equal((await book('report', null, list[0].id)).length, 0)
    await as(one)
    await book('delete', null, list[0].id)
    await db.exec('set role anon')
    await assert.rejects(() => hunt())
  } finally {
    await db.close()
  }
})
