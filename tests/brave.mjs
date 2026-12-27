import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const dist = process.cwd() + '/dist'
const ctx = await chromium.launchPersistentContext('', {
  executablePath: '/usr/bin/brave',
  headless: true,
  args: [
    '--disable-extensions-except=' + dist,
    '--load-extension=' + dist,
    '--disable-brave-extension',
    '--disable-component-update',
  ],
})
try {
  const sw =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent('serviceworker', { timeout: 6000 }))
  const url = new URL('/index.html', sw.url()).href
  const page = await ctx.newPage()
  ctx.setDefaultTimeout(5000)
  page.on('pageerror', (e) => console.error(e))
  await page.goto(url)
  await page.getByPlaceholder('Nama anak').fill('Adik')
  await page.locator('input[type=password]').first().fill('987654')
  await page.getByText('Mulai perlindungan').click()
  await page.getByText('Ringkasan keluarga').waitFor()
  await page.screenshot({ path: '/tmp/dashboard.png', fullPage: true })
  const send = (type, data = {}) =>
    page.evaluate((msg) => chrome.runtime.sendMessage(msg), { type, ...data })
  const state = await send('state')
  assert.ok(state.admin)
  if (process.argv.includes('--live-free')) {
    await page.getByRole('button', { name: 'Koneksi JEV' }).click()
    await page.getByRole('button', { name: 'Simpan koneksi' }).click()
    await page.getByText('Konfigurasi disimpan').waitFor()
    await page.getByRole('button', { name: 'Tes koneksi tersimpan' }).click()
    await page
      .getByText('Konfigurasi disimpan')
      .waitFor({ state: 'hidden', timeout: 16000 })
    assert.equal(
      await page.getByRole('status').textContent(),
      'Koneksi berhasil',
    )
    const { tokens } = await send('state')
    assert.ok(tokens.input > 0 && tokens.output > 0)
    console.log('PASS Brave → JEV Free tanpa API key', tokens)
  } else {
    const video = {
      id: 'ABC123abcd7',
      channel: '@sains',
      title: 'Bumi',
      name: 'Sains',
      description: '',
    }
    await send('rule', { video, action: 'allow' })
    await send('lock')
    assert.ok(!(await send('state')).admin)
    assert.ok((await send('login', { pin: '111111' })).error)
    const yt = await ctx.newPage()
    await yt.route('https://www.youtube.com/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<ytd-rich-item-renderer><a id="video-title" href="/watch?v=ABC123abcd7">Bumi</a><ytd-channel-name><a href="/@sains">Sains</a></ytd-channel-name></ytd-rich-item-renderer>',
      }),
    )
    await yt.goto('https://www.youtube.com/')
    const tile = yt.locator('ytd-rich-item-renderer')
    await tile.waitFor({ state: 'visible' })
    assert.ok((await send('login', { pin: '987654' })).admin)
    await send('rule', {
      video: { ...video, channel: '@lain' },
      action: 'allow',
    })
    const blockButton = tile.getByRole('button', { name: 'Blokir video' })
    await blockButton.waitFor()
    await tile.evaluate((el) => {
      const duplicate = el.cloneNode(true)
      duplicate.querySelector('[data-ta-tools]').remove()
      duplicate.removeAttribute('data-ta-show')
      duplicate.id = 'duplicate'
      el.after(duplicate)
    })
    const duplicate = yt.locator('#duplicate')
    await duplicate.getByRole('button', { name: 'Blokir video' }).waitFor()
    await blockButton.first().click()
    await yt.waitForTimeout(350)
    assert.equal(
      await tile.first().isVisible(),
      false,
      'Kartu tetap hilang dalam mode orang tua',
    )
    await yt.waitForFunction(
      () =>
        document.querySelectorAll('ytd-rich-item-renderer[data-ta-hidden]')
          .length === 2,
    )
    assert.equal((await send('state')).admin, true)
    await duplicate.evaluate((el) => el.remove())
    await send('rule', { video, action: 'removeVideo' })
    await blockButton.waitFor()
    await tile.evaluate((el) => {
      for (const [id, channel] of [
        ['ABC123abcd8', '@sains'],
        ['ABC123abcd9', '@lain'],
      ]) {
        const card = el.cloneNode(true)
        card.querySelector('[data-ta-tools]').remove()
        card.removeAttribute('data-ta-show')
        card.querySelector('#video-title').href = '/watch?v=' + id
        card.querySelector('ytd-channel-name a').href = '/' + channel
        el.parentElement.append(card)
      }
    })
    const other = tile.nth(2).getByRole('button', { name: 'Blokir channel' })
    await other.waitFor()
    const previous = await other.elementHandle()
    await tile.first().getByRole('button', { name: 'Blokir channel' }).click()
    await yt.waitForFunction((el) => !el.isConnected, previous)
    await other.waitFor()
    await yt.waitForFunction(
      () =>
        document.querySelectorAll('ytd-rich-item-renderer[data-ta-hidden]')
          .length === 2,
    )
    assert.equal(await tile.first().isVisible(), false)
    assert.equal(await tile.nth(1).isVisible(), false)
    assert.equal(await tile.nth(2).isVisible(), true)
    assert.equal((await send('state')).admin, true)
    await send('lock')
    await tile.first().waitFor({ state: 'hidden' })

    await send('login', { pin: '987654' })
    await send('rule', { action: 'allow', video })
    await send('lock')
    await yt.unrouteAll()
    await yt.route('https://www.youtube.com/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<ytd-watch-flexy><ytd-watch-metadata><h1>Bumi</h1><a href="/@sains">Sains</a></ytd-watch-metadata></ytd-watch-flexy>',
      }),
    )
    await yt.goto('https://www.youtube.com/watch?v=ABC123abcd7')
    await yt.waitForTimeout(350)
    assert.equal(
      await yt.locator('html').getAttribute('data-ta-play'),
      null,
      'metadata tanpa ID tidak boleh membuka video',
    )
    await yt
      .locator('ytd-watch-flexy')
      .evaluate((el) => el.setAttribute('video-id', 'ABC123abcd7'))
    await yt.locator('html[data-ta-play]').waitFor()
    await yt.evaluate(() => {
      window.playbackChanges = 0
      new MutationObserver((events) => {
        window.playbackChanges += events.length
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-ta-play'],
      })
    })
    await send('login', { pin: '987654' })
    const tools = yt.getByRole('button', { name: 'Blokir video' })
    await tools.waitFor()
    await sw.evaluate(() =>
      chrome.storage.session.set({ expires: Date.now() - 1 }),
    )
    await tools.waitFor({ state: 'detached', timeout: 20000 })
    assert.equal((await send('state')).admin, false)
    await send('login', { pin: '987654' })
    await tools.waitFor()
    await send('lock')
    await tools.waitFor({ state: 'detached' })
    assert.equal(
      await yt.evaluate(() => window.playbackChanges),
      0,
      'Sesi dashboard tidak menyentuh pemutaran yang diizinkan',
    )
    assert.ok((await send('rule', { video, action: 'block' })).error)
    await send('login', { pin: '987654' })
    await tools.click()
    await yt.locator('[data-ta-notice]').waitFor()
    await send('lock')
    await yt.locator('html[data-ta-play]').waitFor({ state: 'detached' })
    const current = () =>
      page.evaluate(async () => {
        const [tab] = await chrome.tabs.query({
          url: 'https://www.youtube.com/*',
        })
        return {
          ...(await chrome.tabs.sendMessage(tab.id, { type: 'current' })),
          tab: tab.id,
        }
      })
    await yt.locator('[data-ta-notice="block"]').waitFor()
    const info = await current()
    assert.equal(info.reason, 'Blokir manual')
    assert.ok(
      (
        await send('once', {
          pin: '987654',
          tab: info.tab,
          token: info.token,
          id: video.id,
        })
      ).ok,
    )
    await yt.locator('html[data-ta-play]').waitFor()
    await send('login', { pin: '987654' })
    await send('lock')
    await yt.waitForTimeout(250)
    assert.equal(
      await yt.locator('html').getAttribute('data-ta-play'),
      '',
      'Izin sekali tetap berlaku setelah dashboard terkunci',
    )
    await yt.reload()
    await yt.waitForTimeout(250)
    assert.equal(await yt.locator('html').getAttribute('data-ta-play'), null)
    await send('login', { pin: '987654' })
    await yt.locator('[data-ta-notice]').waitFor()
    await send('rule', { video, action: 'removeVideo' })
    await send('rule', { video, action: 'remove' })
    await yt.locator('[data-ta-notice]').waitFor()
    assert.equal(
      await yt.locator('html').getAttribute('data-ta-play'),
      null,
      'Dashboard terbuka tidak mengizinkan video yang belum dinilai',
    )
    await yt.locator('[data-ta-notice="hold"]').waitFor()
    await send('edit', { profile: { keywords: ['horor'] } })
    await send('lock')
    const channelPage = await ctx.newPage()
    await channelPage.route('https://www.youtube.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<yt-page-header-renderer>Sains</yt-page-header-renderer>',
      }),
    )
    await channelPage.goto('https://www.youtube.com/@sains')
    await channelPage.locator('[data-ta-manage]').waitFor()
    const change = async (id, title) => {
      await yt.evaluate(
        ({ id, title }) => {
          history.replaceState(null, '', '/watch?v=' + id)
          document.querySelector('h1').textContent = title
          document.querySelector('ytd-watch-flexy').setAttribute('video-id', id)
        },
        { id, title },
      )
      await yt.waitForTimeout(300)
    }
    await change('ABC123abcd1', 'Horor 1')
    await yt.locator('[data-ta-notice="block"]').waitFor()
    await change('ABC123abcd1', 'Horor 1 lagi')
    await change('ABC123abcd2', 'Horor 2')
    await change(video.id, 'Bumi')
    await yt.locator('[data-ta-notice="hold"]').waitFor()
    await change('ABC123abcd3', 'Horor 3')
    await channelPage.locator('[data-ta-notice="block"]').waitFor()
    await change(video.id, 'Bumi')
    await yt.locator('[data-ta-notice="block"]').waitFor()
    assert.equal(await yt.locator('html').getAttribute('data-ta-play'), null)
    const offline = await send('login', { pin: '987654' })
    assert.deepEqual(offline.profiles[0].auto, ['@sains'])
    assert.equal(offline.usage.requests, 0)
    assert.equal(
      offline.history.filter((h) => h.reason === 'Kata kunci').length,
      3,
    )
    await channelPage.close()
    await send('rule', { video, action: 'remove' })
    await send('edit', { profile: { keywords: [] } })
    await sw.evaluate(() => {
      self.calls = 0
      self.fetch = async (_, opts) => {
        self.calls++
        if (self.calls === 1) await new Promise((r) => setTimeout(r, 120))
        self.auth = new Headers(opts.headers).get('Authorization')
        if (self.requireAuth && !self.auth)
          return Response.json(
            { error: { message: 'private' } },
            { status: 401 },
          )
        const { title } = JSON.parse(JSON.parse(opts.body).state)
        if (title === 'Mars')
          await new Promise((resolve) => {
            self.finishCheck = resolve
          })
        if (title === 'Kuota') return new Response('', { status: 429 })
        self.successes = (self.successes || 0) + 1
        return Response.json({
          usage: { input_tokens: 310, output_tokens: 31 },
          answers: {
            decision: {
              type: 'choice',
              choice: title === 'Bumi' ? 'safe' : 'block',
              confidence: 0.99,
            },
          },
        })
      }
    })
    assert.equal((await send('state')).configured, false)
    const defaults = {
      parallel: 2,
      minute: 10,
      day: 500,
      tokens: 250000,
      pause: 5,
    }
    assert.deepEqual((await send('state')).limits, defaults)
    await page.reload()
    await page.getByRole('button', { name: 'Atur batas' }).click()
    await page.getByLabel('Permintaan per 60 detik', { exact: true }).fill('1')
    await page.getByRole('button', { name: 'Simpan batas' }).click()
    await page.getByText('Batas penggunaan disimpan').waitFor()
    assert.equal((await send('state')).limits.minute, 1)
    await send('rule', { video, action: 'allow' })
    const free = await send('api', { key: '', model: 'jev-1.13-free' })
    assert.equal(free.configured, true, 'Free dapat diaktifkan tanpa key')
    const results = await Promise.all([send('test'), send('test')])
    assert.equal(
      results.filter((r) => r.error?.includes('per menit')).length,
      1,
    )
    const first = results.find((r) => !r.error)
    assert.equal(first.usage.requests, 1)
    assert.equal(first.usage.tokens, 341)
    assert.match((await send('test')).error, /per menit/)
    await send('limits', { limits: { ...defaults, day: 1 } })
    assert.match((await send('test')).error, /permintaan harian/)
    await send('limits', { limits: { ...defaults, tokens: 341 } })
    assert.match((await send('test')).error, /token harian/)
    assert.equal(await sw.evaluate(() => self.calls), 1)
    await send('limits', { limits: defaults })
    assert.equal(await sw.evaluate(() => self.auth), null)
    assert.match(
      (await send('api', { key: '', model: 'jev-1.13' })).error,
      /API key/,
    )
    assert.equal((await send('state')).model, 'jev-1.13-free')
    await sw.evaluate(() => {
      self.requireAuth = true
    })
    const denied = await send('test')
    assert.match(denied.error, /401.*tanpa API key/)
    assert.equal((await send('state')).api, denied.error)
    await send('api', { model: 'jev-1.13-free', key: 'test-only' })
    assert.equal((await send('test')).api, 'Terhubung')
    assert.equal(await sw.evaluate(() => self.auth), 'Bearer test-only')
    await sw.evaluate(() => {
      self.requireAuth = false
    })
    await send('api', { model: 'jev-1.13-free', key: '' })
    assert.equal((await send('test')).api, 'Terhubung')
    assert.equal(await sw.evaluate(() => self.auth), null)
    await send('rule', { video, action: 'remove' })
    await send('lock')
    await change(video.id, 'Bumi')
    await yt.locator('html[data-ta-play]').waitFor()
    assert.equal(await sw.evaluate(() => self.auth), null)
    const calls = await sw.evaluate(() => self.calls)
    await change('ABC123abcd8', 'Mars')
    await yt.locator('[data-ta-notice="checking"]').waitFor()
    assert.equal((await current()).reason, undefined)
    assert.equal(await yt.locator('html').getAttribute('data-ta-play'), null)
    await sw.evaluate(() => self.finishCheck())
    await yt.locator('[data-ta-notice="block"]').waitFor()
    assert.equal((await current()).reason, 'JEV · Tidak sesuai aturan')
    await change(video.id, 'Bumi')
    await yt.locator('html[data-ta-play]').waitFor()
    assert.equal(await sw.evaluate(() => self.calls), calls + 1)
    const unlocked = await send('login', { pin: '987654' })
    const successes = await sw.evaluate(() => self.successes)
    assert.equal(unlocked.tokens.input, successes * 310)
    assert.equal(unlocked.tokens.output, successes * 31)
    await page.reload()
    const meter = page.getByRole('region', { name: 'Token JEV hari ini' })
    await meter
      .getByText((successes * 341).toLocaleString('id-ID'), { exact: true })
      .waitFor()
    await send('edit', { profile: { ...unlocked.profiles[0], name: 'Kakak' } })
    await send('lock')
    await change('ABC123abcd9', 'Mars 2')
    await change('ABC123abcd0', 'Mars 3')
    const result = await send('login', { pin: '987654' })
    assert.deepEqual(result.profiles[0].auto, ['@sains'])
    await send('rule', { video, action: 'remove' })
    await send('lock')
    await change('ABC123abcd1', 'Kuota')
    assert.equal((await send('state')).api, 'Batas kuota JEV')
    assert.equal(await yt.locator('html').getAttribute('data-ta-play'), null)
    await change(video.id, 'Bumi')
    await yt.locator('html[data-ta-play]').waitFor()
    await send('login', { pin: '987654' })
    await yt.unrouteAll()
    await yt.route('https://www.youtube.com/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<yt-page-header-renderer>Sains</yt-page-header-renderer>',
      }),
    )
    await yt.goto('https://www.youtube.com/@sains')
    await yt.getByRole('button', { name: 'Blokir channel' }).click()
    await yt.locator('[data-ta-notice]').waitFor()
    await send('lock')
    await yt.locator('[data-ta-notice]').waitFor()
    await send('login', { pin: '987654' })
    const second = await send('add', { name: 'Profil lain', age: 9 })
    assert.equal(second.tokens.input + second.tokens.output, 0)
    assert.equal(second.usage.requests, await sw.evaluate(() => self.calls))
    assert.equal(
      second.usage.tokens,
      341 * (await sw.evaluate(() => self.successes)),
    )
    assert.match((await send('test')).error, /kuota/)
    assert.equal(await sw.evaluate(() => self.calls), second.usage.requests)
    console.log(
      'PASS Brave MV3 • token JEV • PIN • SPA • izin sekali • JEV simulasi • cache • blokir otomatis • kuota',
    )
  }
} finally {
  await ctx.close()
}
