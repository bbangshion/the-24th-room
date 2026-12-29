import { object } from '../../data/archiveLive'
type ReferenceBody = {
  total: number
  transferable: number
  event?: string
  era?: string
  slug?: string
  post?: string
}
export type Reference = {
  state: 'idle' | 'ready' | 'later' | 'waiting'
  form?: 'online' | 'offline'
  audio?: boolean
  checked?: number
  body?: ReferenceBody
}
const count = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 9999999999
const clean = (s: unknown, n: number) =>
  typeof s === 'string' && s.length <= n && !/[\u0000-\u001f\u007f]/.test(s) ? s : undefined
export function referenceData(raw: unknown, id: string, now = Date.now()): Reference | undefined {
  if (!object(raw) || raw.schema !== 8 || raw.edition !== id || !object(raw.reference)) return
  const { id: key, state, form, audio, body, checked } = raw.reference
  if (key !== id || (state !== 'ready' && state !== 'waiting' && state !== 'later' && state !== 'idle'))
    return
  const info: Reference = {
    state,
    form: form === 'online' || form === 'offline' ? form : undefined,
    audio: typeof audio === 'boolean' ? audio : undefined,
  }
  if (body == null) return state !== 'ready' ? info : undefined
  if (
    !object(body) ||
    !count(body.total) ||
    !count(body.transferable) ||
    body.transferable > body.total ||
    typeof checked !== 'number' ||
    !Number.isSafeInteger(checked) ||
    checked <= 0 ||
    checked > now + 60000
  )
    return
  const slug = clean(body.slug, 130),
    post = clean(body.post, 128)
  return {
    ...info,
    checked,
    body: {
      total: body.total,
      transferable: body.transferable,
      era: clean(body.era, 72),
      event: clean(body.event, 110),
      slug: slug && /^[a-z0-9-]+$/.test(slug) ? slug : undefined,
      post:
        post && /^https:\/\/(x|twitter)\.com\/triplescosmos\/status\/[0-9]{8,25}$/.test(post)
          ? post
          : undefined,
    },
  }
}
