// A separate parentless data branch prevents rebuilds and races with Sync and Publish.
// Reject unexpected branch contents and rely on GitHub's normal fast-forward check.
import { writeFileSync, readFileSync } from 'node:fs'
import { validBulletin } from '../../src/features/pulse15/metrics.ts'
const repo = 'bbangshion/the-24th-room',
  branch = 'wav15-live',
  file = 'snapshot.json'
if (process.env.GITHUB_REPOSITORY !== repo || process.env.GITHUB_REF !== 'refs/heads/main')
  throw Error('Wrong source')
async function git(path, body, missing = false) {
  const res = await fetch('https://api.github.com/repos/' + repo + '/git/' + path, {
    headers: {
      authorization: 'Bearer ' + process.env.GH_TOKEN,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(14000),
    ...(body ? { method: path.startsWith('refs/') ? 'PATCH' : 'POST', body: JSON.stringify(body) } : {}),
  })
  if (missing && res.status === 404) return null
  if (!res.ok) throw Error('Live branch API returned ' + res.status)
  return res.json()
}
const [, , mode, dir] = process.argv
const rev = dir + '/live15-rev'
const ref = (await git('ref/heads/' + branch, undefined, true))?.object?.sha ?? ''
if (mode === 'read') {
  let old = null
  if (ref) {
    const tip = await git('commits/' + ref)
    const tree = await git('trees/' + tip.tree.sha)
    if (
      tree.truncated ||
      tree.tree.length !== 1 ||
      tree.tree[0].path !== file ||
      tree.tree[0].type !== 'blob' ||
      tree.tree[0].size > 196001
    )
      throw Error('Reserved live branch already in use')
    const blob = await git('blobs/' + tree.tree[0].sha)
    old = JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8'))
    if (!validBulletin(old)) throw Error('Unrecognized prior snapshot')
  }
  writeFileSync(rev, ref)
  writeFileSync(dir + '/live15-prior.json', JSON.stringify(old))
} else if (mode === 'write') {
  if (readFileSync(rev, 'utf8') !== ref) throw Error('Branch moved. Retry on next interval.')
  const content = readFileSync(dir + '/live15-public.json', 'utf8')
  if (Buffer.byteLength(content) > 196001 || !validBulletin(JSON.parse(content)))
    throw Error('Snapshot rejected')
  if (content.trim() === readFileSync(dir + '/live15-prior.json', 'utf8')) {
    console.log('Already current')
    process.exit(0)
  }
  const tree = await git('trees', { tree: [{ path: file, mode: '100644', type: 'blob', content }] })
  const commit = await git('commits', {
    tree: tree.sha,
    parents: ref ? [ref] : [],
    message: 'Refresh public observations',
  })
  if (ref) await git('refs/heads/' + branch, { sha: commit.sha, force: false })
  else await git('refs', { ref: 'refs/heads/' + branch, sha: commit.sha })
  console.log('Updated ' + branch + '/' + file)
} else throw Error('Expected read or write')
