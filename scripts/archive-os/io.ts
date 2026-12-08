import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')

export async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8')) as unknown
}

export async function optionalJson(path: string): Promise<unknown> {
  try { return await readJson(path) }
  catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}

export async function atomic(path: string, bytes: string | Uint8Array) {
  await mkdir(dirname(path), { recursive: true })
  const stage = path + '.' + randomUUID() + '.new'
  try {
    await writeFile(stage, bytes, { flag: 'wx', mode: 0o644 })
    await rename(stage, path)
  } finally {
    await rm(stage, { force: true })
  }
}

export const serialize = (value: unknown) => JSON.stringify(value) + '\n'

export async function readBytes(response: Response, limit: number): Promise<Buffer> {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('Unexpected response')
  }
  const reader = response.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) return Buffer.concat(parts, size)
      size += chunk.value.byteLength
      if (size > limit) throw new Error('Response exceeds limit')
      parts.push(chunk.value)
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function fetchJson(url: URL, auth?: string, fetcher: typeof fetch = fetch, limit = 2_000_000): Promise<unknown> {
  const headers = new Headers({ accept: 'application/json' })
  if (auth) headers.set('authorization', 'Bearer ' + auth)
  const response = await fetcher(url, { headers, redirect: 'error', signal: AbortSignal.timeout(12_000) })
  return JSON.parse((await readBytes(response, limit)).toString('utf8')) as unknown
}
