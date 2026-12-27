export const categories = [
  'Konten dewasa',
  'Kekerasan',
  'Horor',
  'Perjudian',
  'Rokok dan narkoba',
  'Bahasa kasar',
  'Perundungan',
  'Prank berbahaya',
  'Toxic gaming',
  'Brainrot',
  'Clickbait',
  'Semua gaming',
  'Semua musik',
]
export const models = ['jev-1.13-free', 'jev-1.13', 'jev-1.14', 'jev-1.16']
export type Video = {
  id: string
  title: string
  name: string
  channel: string
  description: string
}
export type Status = 'safe' | 'block' | 'hold'
export type Result = { status: Status; reason: string; manualBlock?: boolean }
type Sample = { id: string; blocked: boolean }
export function profile(name: string, age: number) {
  return {
    id: String(crypto.randomUUID()),
    name,
    age,
    categories: categories.slice(0, 10),
    instructions: '',
    keywords: [] as string[],
    threshold: 3,
    size: 5,
    block: [] as string[],
    allow: [] as string[],
    videos: [] as string[],
    auto: [] as string[],
    samples: {} as Record<string, Sample[]>,
  }
}
export type Profile = ReturnType<typeof profile>
export function local(p: Profile, v: Video, once = false): Result | undefined {
  if (once) return { status: 'safe', reason: 'Izin sekali' }
  if (p.videos.includes(v.id) || p.block.includes(v.channel))
    return { status: 'block', reason: 'Blokir manual', manualBlock: true }
  if (p.allow.includes(v.channel))
    return { status: 'safe', reason: 'Izin channel' }
  if (p.auto.includes(v.channel))
    return { status: 'block', reason: 'Blokir otomatis' }
  const text = [v.title, v.name, v.description].join(' ').toLowerCase()
  if (p.keywords.some((k) => text.includes(k.toLowerCase())))
    return { status: 'block', reason: 'Kata kunci' }
  if (!v.id || !v.channel || !v.title.trim())
    return { status: 'hold', reason: 'Metadata belum lengkap' }
}
export function record(
  p: Profile,
  v: Video,
  status: Status,
  fromCache = false,
) {
  if (status === 'hold' || !v.channel) return
  if (fromCache && p.samples[v.channel]?.some((row) => row.id === v.id)) return
  const rows = (p.samples[v.channel] ?? []).filter((r) => r.id !== v.id)
  rows.unshift({ id: v.id, blocked: status === 'block' })
  p.samples[v.channel] = rows.slice(0, p.size)
  if (
    p.samples[v.channel].filter((r) => r.blocked).length >= p.threshold &&
    !p.auto.includes(v.channel)
  )
    p.auto.push(v.channel)
}
export function cacheKey(p: Profile, v: Video, model: string) {
  return JSON.stringify([
    p.id,
    p.age,
    p.categories,
    p.instructions,
    p.keywords,
    model,
    v.id,
    v.title,
    v.channel,
    v.name,
    v.description,
  ])
}
export function interpret(body: any): Result {
  const a = body?.answers?.decision
  if (
    a?.type !== 'choice' ||
    !['safe', 'block', 'hold'].includes(a.choice) ||
    !Number.isFinite(a.confidence) ||
    a.confidence < 0 ||
    a.confidence > 1
  )
    throw Error('Respons JEV tidak valid')
  const status = a.choice === 'safe' && a.confidence < 0.75 ? 'hold' : a.choice
  return {
    status,
    reason:
      status === 'block'
        ? 'JEV · Tidak sesuai aturan'
        : status === 'safe'
          ? 'JEV · Sesuai aturan'
          : 'JEV · Meragukan',
  }
}
export const backup = (profiles: Profile[]) => ({
  version: 1,
  profiles: profiles.map(({ samples, ...p }) => p),
})
export const validChannel = (s: string) => /^(@[^\s/?#]+|UC[\w-]{22})$/u.test(s)
export const validVideo = (s: string) => /^[\w-]{11}$/.test(s)
export function restore(data: any, existing: Profile[] = []) {
  const fail = () => {
    throw Error('Format atau isi profil tidak valid')
  }
  if (
    data?.version !== 1 ||
    !Array.isArray(data.profiles) ||
    !data.profiles.length
  )
    fail()
  const result = structuredClone(existing)
  const seen = new Set()
  for (const item of data.profiles) {
    if (
      !item ||
      typeof item.name !== 'string' ||
      !item.name.trim() ||
      item.name.length > 60 ||
      typeof item.id !== 'string' ||
      !/^[\w-]{1,64}$/.test(item.id) ||
      seen.has(item.id) ||
      typeof item.instructions !== 'string' ||
      item.instructions.length > 2000 ||
      ![item.age, item.threshold, item.size].every(Number.isInteger) ||
      item.age < 1 ||
      item.age > 17 ||
      item.threshold < 1 ||
      item.threshold > item.size ||
      item.size > 50
    )
      fail()
    seen.add(item.id)
    const p = profile(item.name.trim(), item.age)
    p.id = item.id
    p.instructions = item.instructions
    p.size = item.size
    p.threshold = item.threshold
    const prev = result.find((x) => x.id === p.id)
    for (const key of [
      'block',
      'allow',
      'auto',
      'videos',
      'keywords',
      'categories',
    ] as const) {
      const list = item[key]
      if (
        !Array.isArray(list) ||
        !list.every(
          (x) =>
            typeof x === 'string' &&
            x.trim() &&
            x.length <= 200 &&
            (key === 'keywords' ||
              (key === 'categories'
                ? categories.includes(x)
                : key === 'videos'
                  ? validVideo(x)
                  : validChannel(x))),
        )
      )
        fail()
      p[key] = Array.from(
        new Set(
          list.map((x: string) =>
            x.startsWith('@') && key !== 'keywords' ? x.toLowerCase() : x,
          ),
        ),
      )
      if (prev && key !== 'categories')
        prev[key] = [...new Set([...prev[key], ...p[key]])]
    }
    if (!prev) result.push(p)
    const target = prev ?? p
    target.allow = target.allow.filter(
      (x) => !target.block.includes(x) && !target.auto.includes(x),
    )
  }
  return result
}

export type Tokens = { day: string; input: number; output: number }
export function dailyTokens(
  previous: Tokens | undefined,
  day: string,
  usage?: { input_tokens?: number; output_tokens?: number },
): Tokens {
  const count = (n = 0) => (Number.isSafeInteger(n) && n > 0 ? n : 0)
  const today = previous?.day === day ? previous : { input: 0, output: 0 }
  return {
    day,
    input: today.input + count(usage?.input_tokens),
    output: today.output + count(usage?.output_tokens),
  }
}
