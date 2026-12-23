import type {Video} from './model'
export const secretBase=(v:Video)=>v.official&&v.channel==='tripleS official'&&/secret[\s_-]*base|시크릿\s*베이스/i.test(v.title)
