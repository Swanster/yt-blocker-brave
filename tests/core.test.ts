import test from 'node:test'
import assert from 'node:assert/strict'
import {
  profile,
  local,
  record,
  backup,
  restore,
  cacheKey,
  interpret,
  dailyTokens,
  defaultLimits,
  usageAt,
  budgetStop,
  readLimits,
} from '../src/core.ts'
const v = {
  id: 'ABC123abcd7',
  channel: '@sains',
  title: 'Bumi',
  name: 'Sains',
  description: '',
}
test('manual dan izin sekali mengalahkan cache', () => {
  const p = profile('A', 8)
  p.allow.push(v.channel)
  p.videos.push(v.id)
  assert.equal(local(p, v)?.status, 'block')
  assert.equal(local(p, v, true)?.status, 'safe')
  p.videos = []
  assert.equal(local(p, v)?.status, 'safe')
  p.allow = []
  p.keywords = ['BUMI']
  assert.equal(local(p, v)?.status, 'block')
})
test('tiga video unik, hasil tertunda tidak dihitung', () => {
  const p = profile('A', 8)
  for (const [id, status] of [
    ['a', 'block'],
    ['a', 'block'],
    ['b', 'hold'],
    ['c', 'safe'],
    ['d', 'block'],
  ] as const)
    record(p, { ...v, id }, status)
  assert.equal(p.auto.length, 0)
  record(p, { ...v, id: 'e' }, 'block')
  assert.deepEqual(p.auto, [v.channel])
})
test('cache terpisah per aturan, metadata, model dan profil', () => {
  const p = profile('A', 8)
  const key = cacheKey(p, v, 'm')
  for (const other of [
    cacheKey({ ...p, age: 9 }, v, 'm'),
    cacheKey(profile('B', 8), v, 'm'),
    cacheKey(p, { ...v, title: 'Mars' }, 'm'),
    cacheKey(p, v, 'n'),
  ])
    assert.notEqual(key, other)
})
test('validasi dan gabung tanpa menghapus blokir', () => {
  const p = profile('A', 8)
  p.block.push(v.channel)
  const data = backup([p])
  assert.throws(() => restore({ ...data, profiles: [{ ...p, age: 0 }] }))
  assert.throws(() => restore({ ...data, profiles: [{ ...p, allow: 'x' }] }))
  const other = { ...p, block: [], allow: [v.channel] }
  const [merged] = restore(backup([other]), [p])
  assert.deepEqual(merged.block, p.block)
  assert.deepEqual(merged.allow, [])
  assert.deepEqual(restore(data)[0].block, p.block)
})
test('respons Jev tidak dikenal tidak pernah aman', () => {
  assert.throws(() => interpret({}))
  assert.equal(
    interpret({
      answers: {
        decision: { type: 'choice', choice: 'block', confidence: 0.98 },
      },
    }).status,
    'block',
  )
})
test('penilaian lama tidak menggeser urutan sampel ketika dibaca dari cache', () => {
  const p = profile('A', 8)
  record(p, v, 'block')
  record(p, { ...v, id: 'b' }, 'safe')
  record(p, v, 'block', true)
  assert.deepEqual(
    p.samples[v.channel].map((r) => r.id),
    ['b', v.id],
  )
})
test('handle sama dengan kapitalisasi berbeda', () => {
  const p = profile('A', 8)
  p.block = ['@Sains']
  assert.equal(local(restore(backup([p]))[0], v)?.status, 'block')
})
test('channel yang diblokir ditolak tanpa metadata video', () => {
  const p = profile('A', 8)
  p.block = [v.channel]
  assert.equal(local(p, { ...v, id: '' })?.status, 'block')
  assert.equal(local(p, v)?.status, 'block')
})
test('JEV meragukan dan respons rusak ditahan', () => {
  assert.equal(
    interpret({
      answers: {
        decision: { type: 'choice', choice: 'safe', confidence: 0.3 },
      },
    }).status,
    'hold',
  )
  assert.throws(() =>
    interpret({ answers: { decision: { type: 'choice', choice: 'safe' } } }),
  )
})
test('token JEV terakumulasi per hari dan mengabaikan data tidak valid', () => {
  const first = dailyTokens(undefined, 'hari-1', {
    input_tokens: 310,
    output_tokens: 31,
  })
  const total = dailyTokens(first, 'hari-1', {
    input_tokens: 100,
    output_tokens: 0,
  })
  assert.deepEqual(total, { day: 'hari-1', input: 410, output: 31 })
  assert.deepEqual(dailyTokens(total, 'hari-1'), total)
  assert.deepEqual(
    dailyTokens(total, 'hari-1', { input_tokens: -1, output_tokens: '50' }),
    total,
  )
  assert.deepEqual(dailyTokens(total, 'hari-2'), {
    day: 'hari-2',
    input: 0,
    output: 0,
  })
})

test('anggaran perangkat menggunakan 60 detik bergulir, termasuk lintas tengah malam', () => {
  const now = new Date(2026, 11, 27, 23, 59, 55).getTime()
  const usage = usageAt(undefined, now)
  usage.recent = [now - 60000, now - 10000, now]
  usage.requests = 500
  usage.tokens = 250000
  assert.match(budgetStop(usage, defaultLimits, now)?.reason ?? '', /token/)
  usage.tokens = 0
  assert.match(budgetStop(usage, defaultLimits, now)?.reason ?? '', /harian/)
  const next = usageAt(usage, now + 6000)
  assert.equal(next.requests + next.tokens, 0)
  assert.equal(next.recent.length, 2)
  const limits = { ...defaultLimits, minute: 1 }
  assert.equal(budgetStop(next, limits, now + 6000)?.retry, now + 60000)
  assert.equal(
    budgetStop(usageAt(next, now + 60000), limits, now + 60000),
    undefined,
  )
})
test('konfigurasi anggaran menolak nilai tidak valid', () => {
  assert.deepEqual(readLimits(defaultLimits), defaultLimits)
  for (const n of [0, -1, 1.1, '4', Infinity])
    assert.throws(() => readLimits({ ...defaultLimits, minute: n }))
  assert.throws(() => readLimits({ ...defaultLimits, parallel: 100 }))
})
