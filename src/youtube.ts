import type { Video, Result } from './core'
const tiles =
  'ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,ytd-playlist-video-renderer,ytd-reel-item-renderer,yt-lockup-view-model,ytm-shorts-lockup-view-model,ytd-channel-renderer'
const send = (type: string, data = {}) =>
  chrome.runtime
    .sendMessage({ type, ...data })
    .catch(() => ({ error: 'Ekstensi terputus' }))
const root = () => document.documentElement
let canManage = false,
  active = '',
  theme = 'system',
  generation = 0,
  token = crypto.randomUUID(),
  once = false
let currentVideo: Video | undefined,
  reason: string | undefined,
  playing = '',
  lastUrl = '',
  watchKey = '',
  overlay: HTMLElement | undefined
const seen = new WeakMap<Element, string>()
const channels = new WeakMap<Element, string>()
const textOf = (node: Element | null | undefined) =>
  node?.textContent?.trim().slice(0, 300) ?? ''
function idFrom(url: string) {
  const u = new URL(url, location.href)
  const id =
    u.pathname === '/watch'
      ? u.searchParams.get('v')
      : u.pathname.match(/^\/(?:shorts|live)\/([^/?]+)/)?.[1]
  return id && /^[\w-]{11}$/.test(id) ? id : ''
}
function meta(el: Element, id: string, watch = false): Video {
  const a = el.querySelector<HTMLAnchorElement>(
    'a[href^="/@"],a[href^="/channel/"]',
  )
  let channel =
    a?.pathname.split('/').filter(Boolean)[
      a.pathname.startsWith('/channel/') ? 1 : 0
    ] ?? ''
  try {
    channel = decodeURIComponent(channel)
  } catch {
    channel = ''
  }
  if (channel.startsWith('@')) channel = channel.toLowerCase()
  const title = el.querySelector(
    watch
      ? 'h1 yt-formatted-string,h1,.ytShortsVideoTitleViewModelShortsVideoTitle,yt-shorts-video-title-view-model,h2'
      : '#video-title,#video-title-link,h3,.shortsLockupViewModelHostMetadataTitle, [role="heading"]',
  )
  return {
    id,
    channel,
    name: textOf(a) || channel,
    title: textOf(title) || title?.getAttribute('title') || '',
    description: textOf(
      el.querySelector(
        watch
          ? '#description-inline-expander'
          : '#description-text,.metadata-snippet-text',
      ),
    ),
  }
}
const targets = new WeakMap<Element, { v: Video; r: Result }>()
function updateControls(enabled: boolean) {
  canManage = enabled
  document.querySelectorAll('[data-ta-tools]').forEach((el) => el.remove())
  if (!enabled) return
  for (const el of document.querySelectorAll('[data-ta-manage]')) {
    const target = targets.get(el)
    if (target) controls(el, target.v, target.r)
  }
}
function controls(el: Element, v: Video, r: Result) {
  targets.set(el, { v, r })
  el.setAttribute('data-ta-manage', '')
  el.querySelector('[data-ta-tools]')?.remove()
  if (!canManage) return
  const bar = document.createElement('div')
  bar.dataset.taTools = ''
  bar.textContent = r.reason
  for (const [action, label] of [
    ['video', 'Blokir video'],
    ['block', 'Blokir channel'],
    ['allow', 'Izinkan'],
  ]) {
    if (action === 'video' ? !v.id : !v.channel) continue
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = async (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.isTrusted) await send('rule', { video: v, action })
    }
    bar.append(b)
  }
  el.append(bar)
}
async function tile(el: HTMLElement) {
  const link = el.querySelector<HTMLAnchorElement>(
    'a[href*="/watch?"],a[href^="/shorts/"],a[href^="/live/"]',
  )
  const v = meta(el, link ? idFrom(link.href) : '')
  const key = generation + JSON.stringify(v)
  if (seen.get(el) === key) return
  seen.set(el, key)
  channels.set(el, v.channel)
  delete el.dataset.taShow
  delete el.dataset.taHidden
  const r = await send('check', { video: v })
  if (seen.get(el) !== key || !el.isConnected) return
  if (r.retry)
    setTimeout(
      () => {
        if (seen.get(el) === key && el.isConnected) {
          seen.delete(el)
          delete el.dataset.taHidden
          observer.unobserve(el)
          observer.observe(el)
        }
      },
      Math.max(1000, r.retry - Date.now() + 100),
    )
  if (r.status === 'safe') {
    el.dataset.taShow = ''
    controls(el, v, r)
  } else el.dataset.taHidden = ''
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) void tile(target as HTMLElement)
  },
  { rootMargin: '240px' },
)
function stop() {
  playing = ''
  reason = undefined
  root()?.removeAttribute('data-ta-play')
  document.querySelectorAll('video').forEach((v) => {
    if (!v.paused) v.pause()
  })
}
function reset() {
  token = crypto.randomUUID()
  once = false
  watchKey = ''
  currentVideo = undefined
  stop()
  overlay?.remove()
  overlay = undefined
}
function permit(id: string) {
  playing = id
  reason = undefined
  root().dataset.taPlay = ''
  overlay?.remove()
  overlay = undefined
}
function notice(status: 'checking' | 'hold' | 'block') {
  if (!document.body) return
  overlay?.remove()
  overlay = document.createElement('div')
  overlay.dataset.taNotice = status
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:' +
    (theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme:dark)').matches)
      ? '#171b2e'
      : '#edf6f4')
  const shadow = overlay.attachShadow({ mode: 'closed' })
  const style = document.createElement('style')
  style.textContent =
    'main{font:16px system-ui;text-align:center;color:#153f39;background:white;padding:48px;border-radius:32px;box-shadow:0 20px 80px #17363313}b{font-size:54px}a{display:block;background:#a8e6cf;color:inherit;font:600 15px system-ui;padding:14px;border-radius:14px;text-decoration:none}'
  const main = document.createElement('main')
  const icon = document.createElement('b')
  icon.textContent = '🐼'
  const heading = document.createElement('h2')
  heading.textContent =
    status === 'checking'
      ? 'Sedang memeriksa video…'
      : status === 'hold'
        ? 'Video ini belum bisa ditonton'
        : currentVideo
          ? 'Video ini diblokir'
          : 'Channel ini diblokir'
  const msg = document.createElement('p')
  msg.textContent =
    status === 'checking'
      ? 'Tunggu sebentar, ya.'
      : 'Yuk, pilih tontonan lain di beranda.'
  const home = document.createElement('a')
  home.href = '/'
  home.textContent = 'Kembali ke Beranda'
  main.append(icon, heading, msg, home)
  shadow.append(style, main)
  document.body.append(overlay)
}
async function watch(id: string) {
  const shorts = location.pathname.startsWith('/shorts/')
  const scope = shorts
    ? document.querySelector('ytd-reel-video-renderer[is-active]')
    : document.querySelector('ytd-watch-flexy')
  const actual =
    scope?.getAttribute('video-id') ||
    (shorts
      ? idFrom(
          scope?.querySelector<HTMLAnchorElement>('a[href^="/shorts/"]')
            ?.href ?? '/',
        )
      : null)
  const mismatch = actual !== id
  const el = mismatch
    ? null
    : shorts
      ? scope
      : scope?.querySelector('ytd-watch-metadata')
  const v = el
    ? meta(el, id, true)
    : { id, channel: '', name: '', title: '', description: '' }
  currentVideo = v
  if (once) {
    if (!playing) permit(id)
    return
  }
  const key = generation + JSON.stringify(v)
  if (key === watchKey) return
  watchKey = key
  stop()
  notice('checking')
  const r = await send('check', { video: v })
  if (key !== watchKey || id !== idFrom(location.href) || once) return
  if (r.status === 'safe') {
    if (el) controls(el, v, r)
    permit(id)
  } else {
    reason = r.reason || 'Pemeriksaan gagal'
    notice(r.status === 'block' ? 'block' : 'hold')
    if (r.retry && overlay) overlay.dataset.retry = String(r.retry)
  }
}
function scan() {
  if (!root() || !document.body) return
  const id = idFrom(location.href)
  if (id !== lastUrl) {
    reset()
    lastUrl = id
  }
  if (id) void watch(id)
  else if (
    location.pathname.startsWith('/@') ||
    location.pathname.startsWith('/channel/')
  ) {
    const ch =
      location.pathname.split('/')[location.pathname.startsWith('/@') ? 1 : 2]
    const channel = ch?.startsWith('@')
      ? decodeURIComponent(ch).toLowerCase()
      : ch
    const header = document.querySelector(
      'ytd-browse[page-subtype="channels"] #header,yt-page-header-renderer',
    )
    if (
      header &&
      channel &&
      header.getAttribute('data-ta-channel') !== generation + channel
    ) {
      header.setAttribute('data-ta-channel', generation + channel)
      const v = {
        id: '',
        channel,
        name: channel,
        title: channel,
        description: '',
      }
      send('check', { video: v }).then((r) => {
        if (
          !header.isConnected ||
          idFrom(location.href) ||
          header.getAttribute('data-ta-channel') !== generation + channel
        )
          return
        if (r.status === 'block') notice('block')
        else controls(header, v, r)
      })
    }
  }
  for (const el of document.querySelectorAll<HTMLElement>(tiles)) {
    if (el.parentElement?.closest(tiles)) {
      if (!el.hasAttribute('data-ta-show')) el.dataset.taShow = ''
      continue
    }
    if (seen.has(el)) void tile(el)
    else observer.observe(el)
  }
}
let scheduled = false
function schedule() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    scan()
  })
}
async function refresh() {
  const n = ++generation
  reset()
  canManage = false
  document
    .querySelectorAll('[data-ta-manage]')
    .forEach((el) => el.removeAttribute('data-ta-manage'))
  document.querySelectorAll('[data-ta-show],[data-ta-hidden]').forEach((el) => {
    el.removeAttribute('data-ta-show')
    el.removeAttribute('data-ta-hidden')
  })
  document.querySelectorAll('[data-ta-tools]').forEach((el) => el.remove())
  const mode = await send('mode')
  if (n !== generation) return
  canManage = !!mode.admin
  active = mode.active
  theme = mode.theme
  generation++
  schedule()
}
chrome.runtime.onMessage.addListener((m, _, reply) => {
  if (m.type === 'controls') {
    void send('mode').then((mode) => updateControls(!!mode.admin))
    return
  }
  if (m.type === 'refresh' && m.channel) {
    for (const el of document.querySelectorAll<HTMLElement>(tiles))
      if (channels.get(el) === m.channel) {
        seen.delete(el)
        void tile(el)
      }
    if (!once && currentVideo?.channel === m.channel) {
      watchKey = ''
      stop()
      schedule()
    }
    const header = document.querySelector('[data-ta-channel]')
    if (
      header &&
      header.getAttribute('data-ta-channel') === generation + m.channel
    ) {
      header.removeAttribute('data-ta-channel')
      schedule()
    }
  } else if (m.type === 'refresh') void refresh()
  if (m.type === 'current') reply({ video: currentVideo, token, reason })
  if (m.type === 'once') {
    const ok =
      m.active === active &&
      m.token === token &&
      m.id === idFrom(location.href) &&
      !!m.id
    if (ok) {
      once = true
      permit(m.id)
    }
    reply(ok)
  }
})
for (const event of ['play', 'playing'])
  document.addEventListener(
    event,
    (e) => {
      if (
        e.target instanceof HTMLVideoElement &&
        (!playing || playing !== idFrom(location.href))
      )
        e.target.pause()
    },
    true,
  )
document.addEventListener(
  'ended',
  (e) => {
    if (once && e.target instanceof HTMLVideoElement) {
      reset()
      schedule()
    }
  },
  true,
)
document.addEventListener('yt-navigate-start', () => {
  reset()
  lastUrl = ''
})
document.addEventListener('yt-navigate-finish', schedule)
addEventListener('popstate', () => {
  reset()
  schedule()
})
new MutationObserver(schedule).observe(document, {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['href', 'video-id', 'is-active'],
})
setInterval(async () => {
  if (canManage && !(await send('mode')).admin) updateControls(false)
  if (
    overlay &&
    currentVideo &&
    !once &&
    Number(overlay.dataset.retry) <= Date.now()
  ) {
    watchKey = ''
    schedule()
  }
}, 15000)
void refresh()
