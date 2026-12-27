import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Users,
  SlidersHorizontal,
  ShieldBan,
  History,
  Sparkles,
  DatabaseBackup,
  LockKeyhole,
  ArrowUpRight,
  ShieldCheck,
  ScanEye,
  ChevronRight,
  SunMoon,
  Trash2,
  Plus,
  Check,
  CloudOff,
} from 'lucide-react'
import {
  backup,
  categories,
  models,
  type Profile,
  type Video,
  type Tokens,
  type Limits,
  type Usage,
  limitFields,
} from './core'
import './style.css'
const popup = location.search === '?popup'
const pages = [
  'Ringkasan',
  'Profil anak',
  'Filter tontonan',
  'Daftar aturan',
  'Riwayat',
  'Koneksi JEV',
  'Cadangan JSON',
]
const icons = [
  LayoutDashboard,
  Users,
  SlidersHorizontal,
  ShieldBan,
  History,
  Sparkles,
  DatabaseBackup,
]
type Entry = {
  at: number
  title: string
  reason: string
  profile: string
  status: string
  source: string
  id: string
}
type View = {
  setup: boolean
  admin: boolean
  name: string
  age: number
  theme: string
  configured: boolean
  hasKey: boolean
  model: string
  api: string
  profiles: Profile[]
  active: string
  history: Entry[]
  tokens: Tokens
  limits: Limits
  usage: Usage
  stop?: { reason: string; retry: number }
}
type Context = { tab: number; token: string; video: Video; reason?: string }
const send = (type: string, data = {}) =>
  chrome.runtime.sendMessage({ type, ...data })
const brand = (
  <div className="flex items-center gap-3 brand">
    <img src="/icon.png" width="36" alt="" />
    TontonAman
  </div>
)
function Landscape() {
  return (
    <svg className="scene" viewBox="0 0 410 180" aria-hidden="true">
      <circle cx="286" cy="84" r="55" fill="#ffdaab" />
      <path d="M50 180Q180 67 300 127T450 127V180" fill="#b5cefa" />
      <path d="M122 180Q254 151 310 105T430 72V180" fill="#70c6b0" />
      <path d="M30 180Q190 92 316 164L410 125V181" fill="#369a89" />
      <path
        d="M0 110C51 143 132 107 108 69S42 115 140 90Q172 84 192 53"
        stroke="#3f8579"
        strokeDasharray="5 6"
        strokeWidth="2"
        fill="none"
      />
      <path d="M159 42L244 16 212 79 196 54Z" fill="#fff" />
      <path d="M196 54L185 70 184 51 244 16" fill="#78afa2" />
      <path d="M185 70L196 54 201 62" fill="#266657" />
      <path
        d="M310 60q3-12 16-10 9-24 30-5 17-2 20 15M29 45q4-10 13-9 13-22 29 0 14-1 14 9"
        fill="#fff"
        opacity=".85"
      />
      {[315, 349, 377].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' ' + (150 - i * 11) + ')'}>
          <rect x="-3" width="6" height="25" fill="#145d57" />
          <ellipse cy="-9" rx="14" ry="28" fill="#197769" />
        </g>
      ))}
    </svg>
  )
}
function App() {
  const [s, set] = useState<View>(),
    [page, go] = useState(0),
    [message, msg] = useState(''),
    [ctx, context] = useState<Context>(),
    [newProfile, adding] = useState(false)
  async function run(type: string, data = {}, success = '') {
    try {
      const res = await send(type, data)
      if ('admin' in res) set(res)
      if (res.error) throw Error(res.error)
      msg(success)
      if (type === 'once') window.close()
      if (type === 'add') adding(false)
      if (type === 'lock') go(0)
    } catch (e) {
      msg((e as Error).message)
    }
  }
  useEffect(() => {
    void run('state')
    if (popup)
      chrome.tabs
        .query({ active: true, currentWindow: true })
        .then(async ([tab]) => {
          if (tab?.id) {
            const c = await chrome.tabs
              .sendMessage(tab.id, { type: 'current' })
              .catch(() => null)
            if (c?.video) context({ ...c, tab: tab.id })
          }
        })
    let last = Date.now()
    const touch = (e: Event) => {
      if (e.isTrusted && Date.now() - last > 15000) {
        last = Date.now()
        void send('touch')
      }
    }
    document.addEventListener('pointerdown', touch)
    document.addEventListener('keydown', touch)
    const timer = setInterval(async () => {
      const view = await send('state')
      if (!view.error) set(view)
    }, 5000)
    return () => {
      clearInterval(timer)
      document.removeEventListener('pointerdown', touch)
      document.removeEventListener('keydown', touch)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = s?.theme
  }, [s?.theme])
  if (!s) return <main>{message || 'Memuat…'}</main>
  const p = s.profiles?.find((x) => x.id === s.active)
  const form =
    (fn: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      fn(new FormData(e.currentTarget))
    }
  const jump = (i: number) => {
    go(i)
    msg('')
    adding(false)
  }
  const note = message && (
    <p className="note" role="status">
      {message}
    </p>
  )
  const fields = (
    <>
      <label>
        Nama profil
        <input required name="name" placeholder="Nama anak" maxLength={60} />
      </label>
      <label>
        Usia anak
        <input
          required
          type="number"
          name="age"
          defaultValue="8"
          min="1"
          max="17"
        />
      </label>
    </>
  )
  const pin = (
    <label>
      PIN orang tua
      <input
        required
        name="pin"
        type="password"
        pattern="[0-9]{4,12}"
        inputMode="numeric"
        placeholder="4–12 angka"
        autoComplete="off"
      />
    </label>
  )
  const online = s.api === 'Terhubung'
  const status = (
    <span className={'pill ' + (online ? 'mint' : 'peach')}>
      {online ? <Check /> : <CloudOff />} JEV ·{' '}
      {s.configured ? s.api : 'Belum diatur'}
    </span>
  )
  const rule = (video: Partial<Video>, action: string) =>
    run('rule', { video, action }, 'Aturan disimpan')
  const open = (
    <button className="soft" onClick={() => chrome.runtime.openOptionsPage()}>
      Dashboard orang tua <ArrowUpRight />
    </button>
  )
  const approval = ctx?.reason && (
    <form
      className="stack"
      onSubmit={form((f) =>
        run('once', {
          pin: f.get('pin'),
          tab: ctx.tab,
          id: ctx.video.id,
          token: ctx.token,
        }),
      )}
    >
      <b>Izin sekali untuk {ctx.video.title || ctx.video.id}</b>
      <p>{ctx.reason}</p>
      {pin}
      <button>Izinkan sekali</button>
    </form>
  )
  if (!p)
    return (
      <div className={popup ? 'popup' : 'gate'}>
        <main className="panel stack">
          {brand}
          {s.setup ? (
            <form
              className="stack"
              onSubmit={form((f) =>
                run('setup', {
                  name: f.get('name'),
                  age: +f.get('age')!,
                  pin: f.get('pin'),
                }),
              )}
            >
              <h1>Mulai dari profil anak</h1>
              <p>PIN melindungi pengaturan keluarga di perangkat ini.</p>
              {fields}
              {pin}
              <button>Mulai perlindungan</button>
            </form>
          ) : (
            <>
              <div className="hero">
                <h2>
                  {s.name} · {s.age} tahun
                </h2>
                <p>Perlindungan aktif</p>
              </div>
              {status}
              {popup ? (
                approval
              ) : (
                <form
                  className="stack"
                  onSubmit={form((f) => run('login', { pin: f.get('pin') }))}
                >
                  {pin}
                  <button>
                    <LockKeyhole /> Buka dashboard
                  </button>
                </form>
              )}
              {popup && open}
            </>
          )}
          {note}
        </main>
      </div>
    )
  const history = s.history.filter((h) => h.profile === p.id)
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i - 6)
    return d
  })
  const week = dates.map((d) =>
    history.filter((h) => new Date(h.at).toDateString() === d.toDateString()),
  )
  const today = week[6]
  const count = (rows: Entry[], key: string) =>
    rows.filter((h) => h.source === key).length
  const lock = (
    <button className="soft" onClick={() => run('lock')}>
      <LockKeyhole /> Kunci sekarang
    </button>
  )
  const select = (
    <select
      aria-label="Profil aktif"
      value={p.id}
      onChange={(e) => run('select', { id: e.target.value })}
    >
      {s.profiles.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name} · {x.age} tahun
        </option>
      ))}
    </select>
  )
  if (popup)
    return (
      <div className="popup">
        <main className="panel stack">
          {brand}
          {select}
          {status}
          <b>
            {today.length} aktivitas hari ini ·{' '}
            {today.filter((h) => h.status === 'block').length} diblokir
          </b>
          {approval}
          {ctx?.video.channel && (
            <>
              <p>{ctx.video.channel}</p>
              <div className="flex gap-2">
                <button
                  className="rose"
                  onClick={() => rule(ctx.video, 'block')}
                >
                  Blokir
                </button>
                <button onClick={() => rule(ctx.video, 'allow')}>
                  Izinkan
                </button>
              </div>
            </>
          )}
          {open}
          {lock}
          {note}
        </main>
      </div>
    )
  const entries = (rows: Entry[]) => (
    <>
      {rows.length ? (
        rows.map((h, i) => (
          <div className="row" key={i}>
            <span
              className={
                'badge ' +
                (h.status === 'safe'
                  ? 'mint'
                  : h.status === 'block'
                    ? 'rose'
                    : 'peach')
              }
            >
              <ScanEye />
            </span>
            <div className="grow min-w-0">
              <b>{h.title || h.id}</b>
              <p>
                {h.reason} · {h.source}
              </p>
            </div>
            <small>
              {new Date(h.at).toLocaleString('id-ID', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </small>
          </div>
        ))
      ) : (
        <p className="empty">Belum ada aktivitas untuk profil ini.</p>
      )}
    </>
  )
  const stats = [
    ['Permintaan JEV', count(today, 'JEV'), ScanEye, 'blue'],
    [
      'Diblokir',
      today.filter((h) => h.status === 'block').length,
      ShieldBan,
      'rose',
    ],
    ['Dari cache', count(today, 'Cache'), DatabaseBackup, 'lavender'],
  ] as const
  const num = (label: string, name: string, value: number, max: number) => (
    <label>
      {label}
      <input
        type="number"
        name={name}
        min={1}
        max={max}
        defaultValue={value}
        required
      />
    </label>
  )
  const budget = (
    <section className="panel stack" aria-label="Anggaran JEV">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2>Anggaran JEV · Semua profil</h2>
        {page === 0 && (
          <button className="plain" onClick={() => jump(5)}>
            Atur batas <ChevronRight />
          </button>
        )}
      </div>
      <div className="stats">
        {(
          [
            ['60 detik terakhir', s.usage.recent.length, s.limits.minute],
            ['Permintaan hari ini', s.usage.requests, s.limits.day],
            ['Token hari ini', s.usage.tokens, s.limits.tokens],
          ] as const
        ).map(([label, n, max]) => (
          <div key={label}>
            <small>{label}</small>
            <div>
              <b>{n.toLocaleString('id-ID')}</b> / {max.toLocaleString('id-ID')}
            </div>
            <progress
              aria-label={label}
              className="w-full h-2"
              style={{ accentColor: n >= max ? '#c45252' : '#279781' }}
              value={Math.min(n, max)}
              max={max}
            />
          </div>
        ))}
      </div>
      {s.stop && (
        <div className="pill peach">
          {s.stop.reason} · Periksa lagi pada{' '}
          {new Date(s.stop.retry).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </div>
      )}
    </section>
  )
  return (
    <div className="shell">
      <aside>
        {brand}
        <small>RUANG ORANG TUA</small>
        {pages.map((label, i) => {
          const Icon = icons[i]
          return (
            <button
              key={i}
              className={page === i ? 'chosen' : ''}
              onClick={() => jump(i)}
            >
              <Icon />
              {label}
            </button>
          )
        })}
        <div className="mt-auto stack">
          <label className="flex gap-2 items-center">
            <SunMoon />
            <select
              aria-label="Tema"
              value={s.theme}
              onChange={(e) => run('theme', { theme: e.target.value })}
            >
              <option value="system">Tema sistem</option>
              <option value="light">Terang</option>
              <option value="dark">Gelap</option>
            </select>
          </label>
          {lock}
        </div>
      </aside>
      <main>
        <header>
          <h1>{page === 0 ? 'Ringkasan keluarga' : pages[page]}</h1>
          <div className="flex gap-3 items-center">{select}</div>
        </header>
        <div className="stack" key={page + p.id}>
          {note}
          {page === 0 && (
            <>
              <section className="hero">
                <Landscape />
                <div className="relative">
                  <span className="pill">
                    <ShieldCheck /> Perlindungan aktif
                  </span>
                  <h2>Tontonan {p.name}</h2>
                  <p>
                    {p.block.length + p.auto.length} channel diblokir ·{' '}
                    {p.allow.length} diizinkan
                  </p>
                  <button onClick={() => jump(2)}>
                    Atur filter <ChevronRight />
                  </button>
                </div>
              </section>
              <div className="flex justify-between items-center flex-wrap gap-2">
                <h2>Hari ini</h2>
                <button className="plain" onClick={() => jump(5)}>
                  {status}
                </button>
              </div>
              <div className="stats">
                {stats.map(([label, n, Icon, color]) => (
                  <section
                    key={label}
                    className={'panel flex gap-4 items-center ' + color}
                  >
                    <span className="badge">
                      <Icon />
                    </span>
                    <div>
                      <strong>{n}</strong>
                      <div>{label}</div>
                    </div>
                  </section>
                ))}
              </div>
              <section
                className="panel mint flex flex-wrap items-center gap-4"
                aria-label="Token JEV hari ini"
              >
                <span className="badge bg-white/60">
                  <Sparkles />
                </span>
                <div className="grow">
                  <strong>
                    {(s.tokens.input + s.tokens.output).toLocaleString('id-ID')}
                  </strong>
                  <div>Token JEV hari ini</div>
                </div>
                <div className="flex flex-wrap gap-6">
                  <div>
                    Masuk <b>{s.tokens.input.toLocaleString('id-ID')}</b>
                  </div>
                  <div>
                    Keluar <b>{s.tokens.output.toLocaleString('id-ID')}</b>
                  </div>
                </div>
              </section>
              {budget}
              <div className="columns">
                <section className="panel">
                  <h2>Aktivitas 7 hari</h2>
                  <p>Semua pemeriksaan tercatat</p>
                  <div className="bars">
                    {week.map((d, i) => (
                      <div key={i}>
                        <small>{d.length}</small>
                        <div
                          className="bar"
                          style={{
                            height: Math.max(
                              4,
                              (112 * d.length) /
                                Math.max(1, ...week.map((x) => x.length)),
                            ),
                          }}
                        />
                        <small>
                          {dates[i].toLocaleDateString('id-ID', {
                            weekday: 'short',
                          })}
                        </small>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel">
                  <div className="flex justify-between items-center">
                    <h2>Aktivitas terbaru</h2>
                    <button className="plain" onClick={() => jump(4)}>
                      Lihat semua
                    </button>
                  </div>
                  {entries(history.slice(0, 3))}
                </section>
              </div>
            </>
          )}
          {page === 1 && (
            <section className="panel stack">
              {s.profiles.map((x) => (
                <div key={x.id} className="row">
                  <span className="badge lavender">
                    <Users />
                  </span>
                  <b className="grow">
                    {x.name} · {x.age} tahun
                  </b>
                  {x.id === p.id ? (
                    <button onClick={() => jump(2)}>Edit profil</button>
                  ) : (
                    <button
                      className="soft"
                      onClick={() => run('select', { id: x.id })}
                    >
                      Aktifkan
                    </button>
                  )}
                </div>
              ))}
              {newProfile ? (
                <form
                  className="stack"
                  onSubmit={form((f) =>
                    run('add', { name: f.get('name'), age: +f.get('age')! }),
                  )}
                >
                  {fields}
                  <button>Simpan profil</button>
                </form>
              ) : (
                <button onClick={() => adding(true)}>
                  <Plus /> Tambah profil
                </button>
              )}
            </section>
          )}
          {page === 2 && (
            <form
              className="panel stack"
              onSubmit={form((f) =>
                run(
                  'edit',
                  {
                    profile: {
                      name: f.get('name'),
                      age: +f.get('age')!,
                      categories: f.getAll('category'),
                      instructions: f.get('instructions'),
                      keywords: String(f.get('keywords'))
                        .split(',')
                        .map((x) => x.trim())
                        .filter(Boolean),
                      threshold: +f.get('threshold')!,
                      size: +f.get('size')!,
                    },
                  },
                  'Filter disimpan',
                ),
              )}
            >
              <div className="columns">
                <label>
                  Nama anak
                  <input
                    name="name"
                    defaultValue={p.name}
                    maxLength={60}
                    required
                  />
                </label>
                {num('Usia', 'age', p.age, 17)}
              </div>
              <h2>Kategori yang diblokir JEV</h2>
              {!s.configured && (
                <p className="note">
                  JEV belum diatur. Aturan lokal tetap berlaku. Video yang perlu
                  penilaian JEV akan ditahan.
                </p>
              )}
              <div className="stats">
                {categories.map((x) => (
                  <label className="check" key={x}>
                    <input
                      type="checkbox"
                      name="category"
                      value={x}
                      defaultChecked={p.categories.includes(x)}
                    />
                    {x}
                  </label>
                ))}
              </div>
              <label>
                Kata kunci lokal, pisahkan dengan koma
                <input name="keywords" defaultValue={p.keywords.join(', ')} />
              </label>
              <label>
                Instruksi tambahan untuk JEV
                <textarea
                  name="instructions"
                  defaultValue={p.instructions}
                  maxLength={2000}
                  placeholder="Contoh, izinkan game edukatif tanpa bahasa kasar."
                />
              </label>
              <h2>Blokir channel otomatis</h2>
              <p>
                Setiap video yang diblokir oleh kata kunci lokal atau JEV
                dihitung satu kali. Video yang belum bisa dinilai tidak
                dihitung.
              </p>
              <div className="columns">
                {num(
                  'Blokir setelah pelanggaran',
                  'threshold',
                  p.threshold,
                  50,
                )}
                {num('Dari video berbeda terakhir', 'size', p.size, 50)}
              </div>
              <button>Simpan filter</button>
            </form>
          )}
          {page === 3 && (
            <>
              <form
                className="panel stack"
                onSubmit={form((f) => {
                  const id = String(f.get('id')).trim(),
                    action = String(f.get('action'))
                  void rule(
                    { id, channel: id.startsWith('@') ? id.toLowerCase() : id },
                    action,
                  )
                })}
              >
                <label>
                  Channel atau video
                  <input
                    name="id"
                    required
                    placeholder="@handle, ID channel, atau ID video"
                  />
                </label>
                <select name="action">
                  <option value="block">Blokir channel</option>
                  <option value="allow">Izinkan channel</option>
                  <option value="video">Blokir video</option>
                </select>
                <button>Tambah aturan</button>
              </form>
              {(['block', 'auto', 'allow', 'videos'] as const).map((key, i) => (
                <section className="panel" key={key}>
                  <h2>
                    {
                      [
                        'Channel diblokir',
                        'Blokir otomatis',
                        'Channel diizinkan',
                        'Video diblokir',
                      ][i]
                    }{' '}
                    · {p[key].length}
                  </h2>
                  {p[key].map((id) => (
                    <div className="row" key={id}>
                      <b className="grow">{id}</b>
                      <button
                        className="soft"
                        onClick={() =>
                          rule(
                            { id, channel: id },
                            i === 3 ? 'removeVideo' : 'remove',
                          )
                        }
                      >
                        <Trash2 /> Hapus
                      </button>
                    </div>
                  ))}
                </section>
              ))}
            </>
          )}
          {page === 4 && (
            <section className="panel">{entries(history)}</section>
          )}
          {page === 5 && (
            <>
              {budget}
              <form
                className="panel stack"
                onSubmit={form((f) =>
                  run(
                    'limits',
                    {
                      limits: Object.fromEntries(
                        limitFields.map(([key]) => [key, Number(f.get(key))]),
                      ),
                    },
                    'Batas penggunaan disimpan',
                  ),
                )}
              >
                <h2>Batas penggunaan perangkat</h2>
                <p>
                  Semua profil dan tes koneksi memakai anggaran yang sama. Batas
                  harian direset tengah malam waktu setempat. Cache dan aturan
                  manual tetap tersedia.
                </p>
                <div className="columns">
                  {limitFields.map(([name, label, max]) => (
                    <div key={name}>
                      {num(label, name, s.limits[name], max)}
                    </div>
                  ))}
                </div>
                <p>
                  JEV melaporkan token setelah merespons. Permintaan yang sedang
                  berjalan dapat melewati batas token.
                </p>
                <button>Simpan batas</button>
              </form>
              <form
                className="panel stack"
                onSubmit={(event) => {
                  event.preventDefault()
                  const f = new FormData(event.currentTarget)
                  const input = event.currentTarget.elements.namedItem(
                    'key',
                  ) as HTMLInputElement
                  input.value = ''
                  void run(
                    'api',
                    { model: f.get('model'), key: f.get('key') },
                    'Konfigurasi disimpan',
                  )
                }}
              >
                {status}
                <h2>OpenCode · System One</h2>
                <p>
                  TontonAman v{chrome.runtime.getManifest().version} ·{' '}
                  {s.configured
                    ? 'Tersimpan: ' +
                      s.model +
                      ' · ' +
                      (s.hasKey ? 'dengan API key' : 'tanpa API key')
                    : 'Koneksi belum disimpan'}
                </p>
                <p>
                  JEV menerima judul, nama channel, cuplikan deskripsi, usia dan
                  aturan filter. Hindari data pribadi dalam instruksi. Model
                  selain versi Free dapat dikenai biaya.
                </p>
                <label>
                  API key (opsional untuk Free)
                  <input
                    type="password"
                    name="key"
                    autoComplete="off"
                    placeholder={
                      s.hasKey && s.model !== 'jev-1.13-free'
                        ? 'Tersimpan · kosongkan jika tetap'
                        : 'Kosongkan untuk versi Free'
                    }
                  />
                </label>
                <label>
                  Model
                  <select name="model" defaultValue={s.model}>
                    {models.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <p>
                  Untuk Free, simpan dengan kolom kosong agar koneksi tanpa key.
                  Jika OpenCode menolak akses anonim, masukkan API key OpenCode
                  dan simpan kembali. Model tetap Free.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button>Simpan koneksi</button>
                  <button
                    type="button"
                    className="soft"
                    onClick={(event) => {
                      const form = event.currentTarget.form!
                      const values = new FormData(form)
                      if (
                        values.get('model') !== s.model ||
                        String(values.get('key')).trim()
                      ) {
                        msg('Simpan perubahan koneksi sebelum mengetes.')
                        return
                      }
                      void run('test', {}, 'Koneksi berhasil')
                    }}
                  >
                    Tes koneksi tersimpan
                  </button>
                </div>
              </form>
            </>
          )}
          {page === 6 && (
            <section className="panel stack">
              <h2>Cadangan lokal</h2>
              <p>
                Semua profil dan aturan, tanpa PIN, API key, riwayat, atau cache
                penilaian.
              </p>
              <button
                onClick={() => {
                  const a = document.createElement('a')
                  a.href = URL.createObjectURL(
                    new Blob([JSON.stringify(backup(s.profiles), null, 2)], {
                      type: 'application/json',
                    }),
                  )
                  a.download = 'youtube-filter-backup.json'
                  a.click()
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
                }}
              >
                Ekspor JSON
              </button>
              <form
                className="stack"
                onSubmit={form(async (f) => {
                  try {
                    const file = f.get('file') as File
                    if (file.size > 5e6) throw Error()
                    const data = JSON.parse(await file.text()),
                      merge = f.get('mode') === 'merge'
                    if (
                      merge ||
                      confirm('Ganti semua profil dan hapus riwayat lokal?')
                    )
                      await run(
                        'import',
                        { data, merge },
                        'Cadangan berhasil diimpor',
                      )
                  } catch {
                    msg('File JSON tidak valid atau melebihi 5 MB')
                  }
                })}
              >
                <input
                  aria-label="File JSON"
                  required
                  type="file"
                  name="file"
                  accept=".json"
                />
                <select name="mode">
                  <option value="merge">
                    Gabungkan daftar berdasarkan ID profil
                  </option>
                  <option value="replace">Ganti semua profil</option>
                </select>
                <button>Impor JSON</button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
