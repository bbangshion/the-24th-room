import { createHmac } from 'node:crypto'
import { mediaBase, object, supabaseOrigin, storageBase } from '../../src/data/archiveLive.ts'
import type { HttpsUrl } from '../../src/types/archive-os.ts'
import { readBytes, sha256 } from './io.ts'

interface Credentials {
  readonly region?: string
  readonly account: string
  readonly bucket: string
  readonly key: string
  readonly secret: string
  readonly publicBase: HttpsUrl
}

export function r2Credentials(env: NodeJS.ProcessEnv): Credentials | null {
  const { ARCHIVE_R2_ACCOUNT_ID: account, ARCHIVE_R2_BUCKET: bucket, ARCHIVE_R2_ACCESS_KEY_ID: key,
    ARCHIVE_R2_SECRET_ACCESS_KEY: secret, ARCHIVE_R2_PUBLIC_BASE: publicBase } = env
  if (!account && !bucket && !key && !secret && !publicBase) return null
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !bucket || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)
    || !key || !/^[a-z0-9]{16,128}$/i.test(key) || !secret || !mediaBase(publicBase)) {
    throw new Error('Incomplete R2 configuration')
  }
  return {account,bucket,key,secret,publicBase}
}

export function supabaseStorageCredentials(env:NodeJS.ProcessEnv):Credentials|null {
  const {ARCHIVE_SUPABASE_BUCKET:bucket,ARCHIVE_SUPABASE_REGION:region,
    ARCHIVE_SUPABASE_ACCESS_KEY_ID:key,ARCHIVE_SUPABASE_SECRET_ACCESS_KEY:secret}=env
  if (!bucket && !region && !key && !secret) return null
  const origin=(env.ARCHIVE_SUPABASE_URL || env.ARCHIVE_PULSE_BASE)?.trim().replace(/\/+$/,'')
  const publicBase=origin+'/storage/v1/object/public/'+bucket
  if (!supabaseOrigin(origin) || !storageBase(publicBase) || !bucket || !region ||
      !/^[a-z]{2}(?:-[a-z]+){1,3}-\d+$/.test(region) || !key || !/^[a-zA-Z0-9_-]{8,128}$/.test(key) || !secret) {
    throw new Error('Incomplete Supabase Storage configuration')
  }
  return {account:new URL(origin).hostname.split('.')[0],region,bucket,key,secret,publicBase}
}

const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest()

export function signedR2Request(config: Credentials, method: 'GET' | 'HEAD' | 'PUT' | 'DELETE', key: string,
  now: Date, body?: Buffer, extra?: Record<string, string>) {
  if (!/^archive-os\/[a-z0-9._/-]{1,200}$/i.test(key) || key.split('/').some(segment => !segment || segment === '.' || segment === '..')) {
    throw new Error('Invalid R2 object key')
  }
  const region = config.region ?? 'auto'
  const host = config.account + (config.region ? '.storage.supabase.co' : '.r2.cloudflarestorage.com')
  const path = (config.region ? '/storage/v1/s3/' : '/') + config.bucket + '/' + key
  const date = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const shortDate = date.slice(0, 8)
  const contentHash = sha256(body ?? '')
  const headers = new Headers(extra)
  headers.set('host', host)
  headers.set('x-amz-date', date)
  headers.set('x-amz-content-sha256', contentHash)
  const names = [...headers.keys()].sort()
  const signed = names.join(';')
  const lines = names.map(name => name + ':' + headers.get(name)!.trim().replace(/\s+/g, ' ')).join('\n')
  const canonical = [method,path,'',lines,'',signed,contentHash].join('\n')
  const scope = shortDate + '/' + region + '/s3/aws4_request'
  const toSign = ['AWS4-HMAC-SHA256',date,scope,sha256(canonical)].join('\n')
  const signingKey = hmac(hmac(hmac(hmac('AWS4'+config.secret,shortDate),region),'s3'),'aws4_request')
  headers.set('authorization', 'AWS4-HMAC-SHA256 Credential=' + config.key + '/' + scope
    + ', SignedHeaders=' + signed + ', Signature=' + hmac(signingKey,toSign).toString('hex'))
  return { url: new URL('https://' + host + path), headers }
}

export function r2Client(config: Credentials, fetcher: typeof fetch = fetch) {
  async function request(method: 'GET' | 'HEAD' | 'PUT' | 'DELETE', key: string, body?: Buffer, extra?: Record<string,string>) {
    const {url,headers} = signedR2Request(config,method,key,new Date(),body,extra)
    return fetcher(url,{method,headers,body:body ? new Uint8Array(body) : undefined,
      signal:AbortSignal.timeout(25_000),redirect:'error'})
  }
  return {
    publicBase: config.publicBase,
    async json(key: string, limit: number) {
      const response = await request('GET',key)
      if (response.status === 404) { await response.body?.cancel(); return null }
      const etag = response.headers.get('etag')
      if (!etag || !/^"[^"\r\n]{1,100}"$/.test(etag)) { await response.body?.cancel(); throw new Error('Missing R2 ETag') }
      return {etag,value:JSON.parse((await readBytes(response,limit)).toString('utf8')) as unknown}
    },
    async has(key: string, mime: string) {
      const response = await request('HEAD',key)
      if (response.status === 404) return false
      if (!response.ok || response.headers.get('content-type') !== mime) throw new Error('R2 object verification failed')
      return true
    },
    async put(key: string, body: Buffer, mime: string, cache: string, etag: string | null) {
      const response = await request('PUT',key,body,{'content-type':mime,'cache-control':cache,
        ...(config.region ? {} : etag ? {'if-match':etag} : {'if-none-match':'*'})})
      await response.body?.cancel()
      if (response.status === 412) return false
      if (!response.ok) throw new Error('R2 write failed')
      return true
    },
    async delete(key: string) {
      const response = await request('DELETE',key)
      await response.body?.cancel()
      if (!response.ok && response.status !== 404) throw new Error('R2 deletion failed')
    },
  }
}

export type R2Client = ReturnType<typeof r2Client>

export async function purgeMirrors(base: HttpsUrl, keys: readonly string[], env: NodeJS.ProcessEnv) {
  if (!keys.length) return
  const {ARCHIVE_CF_ZONE_ID:zone,ARCHIVE_CF_PURGE_TOKEN:token}=env
  if (!zone&&!token) return
  if (!zone||!token||!/^[a-f0-9]{32}$/i.test(zone)) throw new Error('Invalid Cloudflare purge configuration')
  for (let first=0;first<keys.length;first+=20) {
    const files=keys.slice(first,first+20).map(key=>new URL(key,base+'/').href)
    const response=await fetch('https://api.cloudflare.com/client/v4/zones/'+zone+'/purge_cache',{
      method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},
      body:JSON.stringify({files}),redirect:'error',signal:AbortSignal.timeout(10_000),
    })
    const result:unknown=JSON.parse((await readBytes(response,32_000)).toString('utf8'))
    if (!object(result)||result.success!==true) throw new Error('Cloudflare could not purge licensed media')
  }
}
