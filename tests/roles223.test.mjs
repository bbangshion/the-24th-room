import test from 'node:test'
import assert from 'node:assert/strict'
import {roles223} from '../src/features/desk221/roles223.mjs'
import core from '../src/data/core.json' with { type: 'json' }

test('bilingual cohosts, episode date from title and clean label', () => {
  assert.deepEqual(roles223('270102 첫날 | 시온 서아 코스모 라이브 | ShiOn SeoAh Cosmo LIVE',
    'Hosts / 호스트: ShiOn (시온), SeoAh (서아)'), {
    day:'2027-01-02',label:'첫날',hosts:['S20','S23'],guests:[],voices:[]
  })
  const nxt = roles223('[넥랑해🤍] 261223 NXT 3주년 라이브 | 린 주빈 하연 시온 코스모 라이브')
  assert.equal(nxt.day,'2026-12-23')
  assert.equal(nxt.label,'NXT 3주년 라이브')
  assert.deepEqual(nxt.hosts,['S17','S18','S19','S20'])
})

test('guest and voice-only roles are distinct, deduplicated and never inferred from timestamps', () => {
  const item = roles223('261215 언박싱 | 채연 코스모 라이브 + 유빈 + 연지 니엔 목소리 | ChaeYeon Cosmo LIVE + YuBin + Voices of YeonJi&Nien',
    'Hosts / 호스트: ChaeYeon (채연)\nGuests / 게스트: YuBin (유빈)\nVoice only / 목소리 출연: YeonJi (연지), Nien (니엔)\n06:17 시온 화면 등장\n#SeoAh')
  assert.deepEqual(item,{day:'2026-12-15',label:'언박싱',hosts:['S04'],guests:['S08'],voices:['S12','S13']})
  assert.deepEqual(roles223('261229 곤방와 | 코토네 코스모 라이브','Joined later / 중간 합류: ShiOn (시온)').guests,['S20'])
  const late = roles223('261229 안녕 | 코토네 코스모 라이브 + 시온 하연','Guests / 게스트: HaYeon (하연)\nJoined later / 중간 합류: ShiOn (시온)')
  assert.deepEqual(late.joined,['S20'])
  assert.deepEqual(late.guests,['S19','S20'])
  assert.deepEqual(roles223('261227 🍜 | 연지 코스모 라이브 + 유빈 목소리').voices,['S08'])
  assert.deepEqual(roles223('261226 🤍 | SeoYeon Cosmo LIVE + Kotone ShiOn').guests,['S11','S20'])
})

test('no cast inference from family members, group outsiders or misleading title mentions', () => {
  const family = roles223('261225 시온 | 서아 코스모 라이브 + 다현 엄마 & 이모 목소리',
    "Voice only / 목소리 출연: DaHyun's mom (다현 엄마), SeoAh's aunt (서아 이모)")
  assert.deepEqual(family.voices,[])
  assert.deepEqual(family.hosts,['S23'])
  assert.deepEqual(roles223('261219 💚 | 하슬 코스모 라이브 | HaSeul Cosmo LIVE').hosts,[])
  assert.deepEqual(roles223('시온 서아 260101').hosts,[])
})

test('discrepancies do not over-credit', () => {
  const item = roles223('261118 영상 | 나경 유연 코스모 라이브 + 유연 목소리 | NaKyoung Cosmo LIVE + Voice of YooYeon')
  assert.deepEqual(item.hosts,['S07'])
  assert.deepEqual(item.voices,['S05'])
  assert.deepEqual(roles223('시온 코스모 라이브','Hosts: SeoAh').hosts,[])
  assert.deepEqual(roles223('', 'Hosts: ShiOn (서아)').hosts,[])
})

test('unknown episode dates are not inferred and labels stay bounded', () => {
  for (const value of ['260229 안녕', '261301 hi', '서연 260101', null, undefined, 1]) {
    assert.equal(roles223(value).day,'')
  }
  assert.ok(Array.from(roles223('🎤'.repeat(100)).label).length <= 72)
  assert.equal(roles223('240229 🌷').day,'2024-02-29')
})

test('all 24 exact Korean and English names map to the catalog', () => {
  for (const {id, ko, en} of core.members) {
    assert.deepEqual(roles223('', '호스트: '+ko).hosts,[id])
    assert.deepEqual(roles223('', 'Hosts: '+en).hosts,[id])
  }
})
