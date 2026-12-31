// Small dashboard server for the iPhone panel. No dependencies.
import http from 'node:http'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, createHash } from 'node:crypto'
import { local, fonts, builder as makeBuilder, arranged, pictures } from './builder.mjs'
import { projects as makeProjects } from './projects.mjs'
import github from './github.mjs'
import weather from './weather.mjs'
import playstation from './psn.mjs'
import claude from './claude.mjs'
import life from './life.mjs'
import * as sonar from './sonar.mjs'
import makeReels from './reels.mjs'
import makeDiscord from './discord.mjs'
import qr from './lib/qr.js'
import { readText } from './files.mjs'
import makeDesk, { pageFor } from './desk.mjs'
import { spawn, spawnSync, execFile } from 'node:child_process'
import net from 'node:net'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 8377
const HOST = process.argv[2] || '0.0.0.0'
// Only pages opened with this key can read stats or press buttons.
const keyFile = path.join(dir, 'key.txt')
if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, randomBytes(5).toString('hex'))
const KEY = fs.readFileSync(keyFile, 'utf8').trim()

const state = { cpu: 0, ram: 0, ramUsed: 0, ramTotal: 0, gpu: null, media: { title: '', artist: '', playing: false } }
let lastSeen = 0, art = Buffer.alloc(0)
let before = [os.cpus()]
const projects = makeProjects(dir)

function readCpu() {
  // Read twice a second, over the last second, so the figure is quick but does not jump about.
  const now = os.cpus(), then = before[0]
  let idle = 0, total = 0
  now.forEach((c, i) => {
    for (const k in c.times) {
      const d = c.times[k] - then[i].times[k]
      total += d
      if (k === 'idle') idle += d
    }
  })
  before.push(now); if (before.length > 2) before.shift()
  if (total > 0) state.cpu = Math.round(100 * (1 - idle / total))
  const all = os.totalmem(), used = all - os.freemem()
  Object.assign(state, { ram: Math.round(100 * used / all), ramUsed: used / 2 ** 30, ramTotal: all / 2 ** 30 })
}

// The last minute and a half, kept here so that the curves are there at once.
function remember() { for (const [k, v] of [['cpu', state.cpu], ['gpu', state.gpu?.load], ['ram', state.ram]]) { const past = (state.past ||= {})[k] ||= []; past.push(v || 0); if (past.length > 60) past.shift() } }

// One nvidia-smi stays open and tells twice a second, which is lighter than starting it each time. It is closed when no panel is open.
let gpu, gpuNext = 0
function readGpu() {
  if (gpu || Date.now() < gpuNext) return
  const own = gpu = spawn('nvidia-smi', ['--query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw', '--format=csv,noheader,nounits', '-lms', '500'], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
  readline.createInterface({ input: own.stdout }).on('line', line => {
    if (gpu !== own) return
    const [load, temp, used, total, power] = line.split(',').map(s => Math.round(Number(s)))
    state.gpu = Number.isFinite(load) ? { load, temp, used: used / 1024, total: total / 1024, power } : null
  })
  const over = () => { if (gpu === own) { gpu = null; gpuNext = Date.now() + 5000; state.gpu = null } }
  own.on('error', over); own.on('exit', over)
}
function quietGpu() { const old = gpu; gpu = null; old?.kill() }
process.on('exit', quietGpu)

// Bytes since last time become bytes a second.
let counted
function traffic(down, up) {
  const now = Date.now()
  if (!Number.isFinite(down)) return
  if (counted && now - counted.at < 900) return // Two readings close together say little.
  if (counted && down >= counted.down && up >= counted.up) state.net = { down: (down - counted.down) / (now - counted.at) * 1000, up: (up - counted.up) / (now - counted.at) * 1000 }
  counted = { down, up, at: now }
}
// Something the helper is asked for, and its answer.
const waits = new Map(); let asked = 0
const ask = line => new Promise((done, fail) => {
  const id = ++asked, late = setTimeout(() => { waits.delete(id); fail(new Error('no answer')) }, 6000)
  waits.set(id, m => { clearTimeout(late); m.error ? fail(new Error(m.error)) : done(m.said) }); hands.stdin.write(`ask ${id} ${line}\n`)
})
// One helper reads and one presses, so a button never waits for a slow answer from a music player.
let helper, hands
function start(use) {
  const helper = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'helper.ps1')],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] })
  helper.stdin.on('error', () => {})
  readline.createInterface({ input: helper.stdout }).on('line', line => {
    try {
      const m = JSON.parse(line)
      if (m.error) console.error('media:', m.error)
      else if (m.starting) begin()
      if (m.id) { waits.get(m.id)?.(m); waits.delete(m.id) }
      else if (!m.command) {
        // The cover is only sent when it may have changed. The panel fetches it by its id.
        const { art: cover, bytesIn, bytesOut, gateway, game, ...media } = m
        traffic(bytesIn, bytesOut)
        if (gateway !== undefined) state.gateway = gateway
        if (game !== undefined) desk.game(game)
        if (cover !== undefined || !m.title) art = Buffer.from(cover || '', 'base64')
        state.media = { ...media, art: art.length ? createHash('sha1').update(art).digest('hex') : '' }
      }
    } catch {}
  })
  helper.on('exit', () => setTimeout(start, 5000, use))
  use(helper)
}
start(h => { helper = h }); start(h => { hands = h })
// The music program was not open. It is asked to play when it has started.
function begin() {
  let left = 15; const timer = setInterval(() => { if (!left-- || state.media.playing) return clearInterval(timer); hands.stdin.write('begin\n'); helper.stdin.write('now\n') }, 1000)
}
// Both helpers know which player you want to see.
const tuned = new WeakMap()
function tune() {
  const player = String(json('settings.json', {}).player || '').replace(/\W/g, '')
  for (const h of [helper, hands]) if (tuned.get(h) !== player) { tuned.set(h, player); h.stdin.write(`player ${player}\n`) }
}
// Players need a moment before they tell that something changed.
function act(line) {
  tune(); hands.stdin.write((/^(play|next|prev)$/.test(line) && state.media.source ? `${line} ${state.media.source}` : line) + '\n')
  for (const ms of [60, 250, 600, 1200]) setTimeout(() => helper.stdin.write('now\n'), ms)
  // A program takes a while to show its window.
  if (line.startsWith('open ')) for (const ms of [300, 700, 1200, 2000, 3500, 5500, 7500]) setTimeout(() => hands.stdin.write('front\n'), ms)
}

// Reads the computer only while a panel is open.
setInterval(() => {
  if (Date.now() - lastSeen > 10000) return quietGpu()
  tune(); remember(); helper.stdin.write('now\n')
}, 1500)
setInterval(() => { if (Date.now() - lastSeen < 10000) { readCpu(); readGpu() } }, 500)
let reading = false
setInterval(async () => {
  if (reading || Date.now() - lastSeen > 10000) return
  reading = true
  try { Object.assign(state, await projects.read()) } catch (e) { console.error('projects:', e.message) }
  reading = false
}, 3000)

// GitHub is asked every five minutes while a panel with a GitHub widget is open, and a minute after a failure.
let githubNext = 0
setInterval(async () => {
  if (Date.now() < githubNext || Date.now() - lastSeen > 10000 || !list('widgets', '.json').some(f => /^(today|streak|year|prs|contributions)$/.test(json('widgets/' + f, {}).show))) return
  githubNext = Date.now() + 300000
  try { state.github = await github() } catch (e) { githubNext = Date.now() + 60000; console.error('github:', e.message.split('\n')[0]) }
}, 2000)

// PlayStation is asked every half minute while a page shows it.
const psn = playstation()
let psnNext = 0
setInterval(async () => {
  if (Date.now() < psnNext || Date.now() - lastSeen > 10000 || !shown().some(w => /^ps/.test(w.show))) return
  psnNext = Date.now() + 30000
  try { state.psn = await psn() } catch (e) { psnNext = Date.now() + 60000; console.error('playstation:', e.message) }
}, 2000)

// Claude's week is reckoned while a page shows it.
claude(dir, () => Date.now() - lastSeen < 10000 && shown().some(w => /^claude/.test(w.show)), x => { state.claude = x })

// The next event, things to do, what is up, and the printer.
const day = life(dir, state, () => shown(), () => Date.now() - lastSeen < 10000)

// Servers, the way to the internet, and the page that comes when a game starts.
const desk = makeDesk({ dir, state, shown: () => shown(), seen: () => Date.now() - lastSeen < 10000, ask, act,
  goTo(game, before) {
    const pages = shownPages().filter(f => /\.json$/.test(f)).map(file => ({ file, game: json('pages/' + file, {}).game })), here = pages.find(p => p.file === look.page)
    if (!game) { if (here?.game && shownPages().includes(before)) show({ page: before }); return }
    const page = pageFor(pages, game); if (!page || page === look.page) return before
    const from = before || look.page; show({ page }); return from
  } })

// Going into a voice channel brings up the Discord page, and hanging up brings back the one before. Turn the page yourself and it stays where you put it.
let beforeCall = ''
const discord = makeDiscord(dir, () => json('private.json', {}).discord, () => {
  const page = json('settings.json', {}).callPage !== 'off' && shownPages().find(f => /discord\.\w+$/i.test(f))
  if (page && look.page && page !== look.page) { beforeCall = look.page; show({ page }) }
  return !!beforeCall
}, () => { const page = beforeCall; beforeCall = ''; if (shownPages().includes(page)) show({ page }) })

// Hands over to a fresh copy of itself, but only if the new code can be read.
// Disks and the weather are only read for the widgets that show them.
const used = show => list('widgets', '.json').map(f => json('widgets/' + f, {})).filter(w => w.show === show && w.with).map(w => String(w.with))
// Only widgets that are on a page are worth asking the internet for.
const shown = () => { const names = new Set([...list('pages', '.json').flatMap(f => json('pages/' + f, {}).widgets || []), ...projects.pages().flatMap(p => p.uses)]); return list('widgets', '.json').filter(f => names.has(f.slice(0, -5))).map(f => json('widgets/' + f, {})) }
const SKY = /^(weather|feels|rain|wind|air|forecast|days|sun)$/
// A weather widget without a place of its own follows the first one that has a place.
function places() {
  const all = list('widgets', '.json').map(f => json('widgets/' + f, {})).filter(w => SKY.test(w.show)), first = all.find(w => w.show === 'weather' && w.with)?.with || all.find(w => w.with)?.with
  return first ? [...new Set(shown().filter(w => SKY.test(w.show)).map(w => w.with || ''))].map(key => [key, String(key || first)]) : []
}
const skies = new Map()
// How long the way to the internet is, measured as the time it takes to connect to Cloudflare's 1.1.1.1.
let pinged = 0
function ping() {
  if (Date.now() - pinged < 4000 || !shown().some(w => w.show === 'ping')) return
  pinged = Date.now()
  const from = performance.now(), s = net.connect({ host: '1.1.1.1', port: 443, timeout: 3000 }, () => { state.ping = Math.round(performance.now() - from); s.destroy() })
  s.on('timeout', () => { state.ping = null; s.destroy() }); s.on('error', () => { state.ping = null })
}
setInterval(async () => {
  if (Date.now() - lastSeen > 10000) return
  ping(); state.uptime = os.uptime(); state.disks = {}
  for (const d of used('disk')) if (/^[a-z]:?$/i.test(d)) try { const s = fs.statfsSync(d[0] + ':\\'); state.disks[d] = { free: s.bavail * s.bsize / 2 ** 30, total: s.blocks * s.bsize / 2 ** 30 } } catch {}
  state.weather = {}
  for (const [key, city] of places()) {
    const sky = skies.get(city) || skies.set(city, { next: 0 }).get(city)
    if (Date.now() > sky.next) { sky.next = Date.now() + 1200000; weather(city).then(w => { sky.now = w }, e => { sky.next = Date.now() + 60000; console.error('weather:', e.message) }) }
    if (sky.now) state.weather[key] = sky.now
  }
}, 3000)

// The mixer in Sonar is only asked while a page shows it. Sonar needs up to 70 ms for a change of the master,
// which is longer than between two steps of a pull. So only the last wish for each channel is kept, and nothing piles up.
let mixing = Promise.resolve(), mixNext = 0
const wishes = new Map()
const mix = async () => { try { state.sonar = await sonar.levels() } catch { state.sonar = null; mixNext = Date.now() + 5000 } }
setInterval(() => {
  if (Date.now() - lastSeen < 10000 && Date.now() > mixNext && shown().some(w => /^(mixer|chatmix)$/.test(w.show) || (w.show === 'volume' && w.with))) mixing = mixing.then(mix)
}, 1000)
// A button that goes between two headphones. Each line of the widget is a device and its name, the usual one first.
const pair = w => String(w.with || '').split('\n').map(l => l.split('|')[0].toLowerCase()).filter(Boolean)
const whereTo = async () => { try { state.output = await sonar.output() } catch { state.output = null } }
setInterval(() => { if (Date.now() - lastSeen < 10000 && shown().some(w => w.do === 'headphones')) mixing = mixing.then(whereTo) }, 2000)
function swap(w) {
  const [usual, other] = pair(w)
  if (usual && other) mixing = mixing.then(async () => { try { const now = await sonar.output(); await sonar.wearOther(now, now === usual ? other : usual) } catch (e) { console.error('sonar:', e.message) } await whereTo() })
}
function mixTo(channel, to) {
  const key = channel + (/^o/.test(to) ? ' mute' : ''), waiting = wishes.size > 0
  wishes.set(key, to)
  if (!waiting) mixing = mixing.then(async () => {
    while (wishes.size) {
      const [key, to] = wishes.entries().next().value, channel = key.split(' ')[0]
      try { await (channel === 'chatMix' ? sonar.setBalance(Number(to)) : /^o/.test(to) ? sonar.setMuted(channel, to === 'off') : sonar.setLevel(channel, Number(to))) } catch (e) { console.error('sonar:', e.message) }
      // A newer wish that came meanwhile stays, and waits behind the other channels.
      const newer = wishes.get(key); wishes.delete(key); if (newer !== to) wishes.set(key, newer)
    }
    await mix()
  })
}

// The sound of a channel. Only the last wish for each control is kept here too.
const tones = new Map()
function toneTo(channel, key, value) {
  const waiting = tones.has(channel)
  tones.set(channel, { ...tones.get(channel), [key]: value })
  if (!waiting) mixing = mixing.then(async () => { const wanted = tones.get(channel); tones.delete(channel); try { await sonar.setEq(channel, wanted) } catch (e) { console.error('sonar:', e.message) } })
}

const builder = makeBuilder(dir, projects, () => {
  if (fs.readdirSync(dir).some(f => f.endsWith('.mjs') && spawnSync(process.execPath, ['--check', path.join(dir, f)], { windowsHide: true }).status)) return console.error('restart: the new code has an error')
  ear?.kill()
  for (const h of [helper, hands]) { h.removeAllListeners('exit'); h.kill() }
  server.close(() => { spawn(process.execPath, process.argv.slice(1), { cwd: process.cwd(), env: process.env, detached: true, windowsHide: true, stdio: 'ignore' }).unref(); process.exit() })
  setTimeout(() => server.closeAllConnections(), 200)
}, (from, to) => renamed(from, to))

// Everything the panel shows is read from these files on every request, so changes show up by themselves.
const at = (...p) => path.join(dir, ...p)
const read = (...p) => readText(at(...p))
const list = (folder, ...ext) => fs.readdirSync(at(folder)).filter(f => ext.includes(path.extname(f))).sort()
function json(file, broken) { try { return JSON.parse(read(file)) } catch { return broken } }
const sum = data => createHash('sha1').update(data).digest('hex').slice(0, 10)
// The sound is only listened to while a page shows it.
let ear, hearing
// Which of the computer's sounds to listen to. Nothing means the music first.
function hear() { const from = String(json('settings.json', {}).sound || '').replace(/[^a-z]/gi, ''); if (ear && (ear !== hearing?.ear || from !== hearing.from)) { hearing = { ear, from }; ear.stdin.write(from + '\n') } }
const ears = new Set()
function listen(req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write('\n'); ears.add(res)
  res.on('close', () => { ears.delete(res); setTimeout(() => { if (!ears.size) { ear?.stdin.end(); ear = null } }, 3000) })
  if (ear) return
  const mine = ear = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'sound.ps1')], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] })
  ear.stdin.on('error', () => {}); hear()
  readline.createInterface({ input: ear.stdout }).on('line', line => { if (/^[0-9a-f]{48}$/.test(line)) for (const r of ears) if (r.writableLength < 2000) r.write(`data: ${line}\n\n`) })
  ear.on('exit', () => { if (ear === mine) { ear = null; for (const r of ears) r.end() } })
}
// Pictures taken from space, fetched at most every 20 minutes and only when shown. The last one stays if a new one can't be had.
const SPACE = { sun: 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg', earth: 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/1808x1808.jpg' }, shots = {}
async function space(name) {
  const s = shots[name] ||= { next: 0 }
  if (Date.now() > s.next) {
    s.next = Date.now() + 1200000
    s.busy = fetch(SPACE[name], { signal: AbortSignal.timeout(25000) }).then(async r => { if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type'))) throw new Error('HTTP ' + r.status); s.data = Buffer.from(await r.arrayBuffer()) }).catch(e => { s.next = Date.now() + 60000; console.error(name + ':', e.message) })
  }
  if (!s.data) await s.busy
  return s.data
}
const LIB = ['buttons.js', 'qr.js', 'announce.js', 'field.js', 'start.js', 'look.js', 'touch.js']
const films = () => (fs.existsSync(at('films')) ? list('films', '.mp4') : []).map(f => f.slice(0, -4)), STARTED = Date.now(), reels = makeReels(dir)
function config(preview) {
  const settings = { language: 'en', font: '', numbers: '', weight: '', night: '', announce: '', field: '', rest: '', ...json('settings.json', {}) }
  const inUse = new Set([...list('pages', '.json').flatMap(f => Object.values(json('pages/' + f, {}).layout || {}).map(w => w.font)), ...projects.pages(true).flatMap(p => p.fonts), ...list('skins', '.css').flatMap(f => [...read('skins', f).matchAll(/--(?:face|digits):\s*([^;}]+)/g)].map(m => m[1].trim()))])
  const known = list('languages', '.json').includes(settings.language + '.json')
  return {
    // A change to the panel itself is the only thing that loads it again.
    app: sum(read('index.html') + LIB.map(f => read('lib', f)).join('')),
    films: films(), starts: reels.list('starts'), rests: reels.list('rests'), settings, fonts: fonts(dir).filter(f => f.id === settings.font || f.id === settings.numbers || inUse.has(f.id)),
    ...preview && { inter: fonts(dir).find(f => f.id === 'inter')?.faces },
    language: { locale: 'en-GB', words: {}, ...json(`languages/${known ? settings.language : 'en'}.json`, {}) },
    pages: pagesFor(preview).map(file => file.project ? file : file.endsWith('.js') ? { file, title: file.replace(/^\d+-|\.js$/g, ''), v: sum(read('pages', file)) }
      : { title: 'Broken: ' + file, widgets: [], ...json('pages/' + file, {}), file }),
    skins: list('skins', '.css').map(file => ({ file, css: read('skins', file) })),
    widgets: [...list('widgets', '.json').map(f => ({ label: 'Error in ' + f, ...json('widgets/' + f), name: f.slice(0, -5) })), ...projects.widgets()],
  }
}
// What is shown right now. The phone and the builder both say when they change it, and both follow, so they always show the same.
const last = (() => { try { return JSON.parse(read('look.json')) } catch { return {} } })()
const look = { n: Date.now(), page: '', skin: '', back: String(last.back || ''), own: last.own || {} }, slots = last.slots || {}, watching = new Set()
const tell = data => { for (const r of watching) r.write(`data: ${JSON.stringify(data)}\n\n`) }
function show(changes) { Object.assign(look, changes); look.n++; tell(look) }
function watch(req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' })
  res.write(`data: ${JSON.stringify(look)}\n\n`); watching.add(res); res.on('close', () => watching.delete(res)); res.on('error', () => {})
}
setInterval(() => { for (const r of watching) r.write(':\n\n') }, 20000)
// Hidden pages are only seen in the builder. If all are hidden, all are shown.
function pagesFor(preview) {
  const all = arranged(dir, projects, preview), hidden = String(json('settings.json', {}).hidden || '').split('|'), left = all.filter(p => !hidden.includes(p.file || p))
  return preview || !left.length ? all : left
}
const shownPages = () => pagesFor(false).map(p => p.file || p), allPages = () => pagesFor(true).map(p => p.file || p)

// Shuffle: skins and backgrounds change by themselves, each at its own pace and from its own favorites. All in a pool are shown before one comes again.
const POOLS = { skin: () => list('skins', '.css'), back: () => ['waves', 'lines', 'planet', 'sound', 'cover', 'earth', 'sun', ...films(), ...pictures(dir).map(f => 'own:' + f)] }, bags = {}
function pool(kind, s) {
  const all = POOLS[kind](), likes = String(s[kind + 'Likes'] || '').split('|')
  return s[kind + 'From'] === 'likes' ? all.filter(x => likes.includes(x)) : all
}
function another(kind, s, asked) {
  const from = pool(kind, s); let bag = (bags[kind] || []).filter(x => from.includes(x) && x !== look[kind])
  if (!bag.length) bag = from.filter(x => x !== look[kind]).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const next = bag.pop(); bags[kind] = bag
  if (next) put(kind, next, asked)
}
// A page may have a skin of its own. Then that is the one you change on it, and shuffle leaves it alone.
const put = (kind, x, asked) => show(asked && kind === 'skin' && look.own[look.page] ? { own: { ...look.own, [look.page]: x } } : { [kind]: x })
function renamed(from, to) {
  const now = f => f === from + '.css' ? to + '.css' : f
  show({ skin: now(look.skin), own: Object.fromEntries(Object.entries(look.own).map(([p, f]) => [p, now(f)])) }); keep()
}
const keep = () => { try { fs.writeFileSync(at('look.json'), JSON.stringify({ back: look.back, own: look.own, slots })) } catch {} }
function shuffle() {
  if (!watching.size) return // Nobody sees it.
  let s; try { s = JSON.parse(read('settings.json')) } catch { return }
  if (look.page && !shownPages().includes(look.page)) show({ page: '' }) // A page that is gone. The phone says where it went.
  const before = JSON.stringify([look.back, slots, look.own]), files = allPages(), gone = Object.keys(look.own).filter(p => !files.includes(p))
  if (gone.length) show({ own: Object.fromEntries(Object.entries(look.own).filter(([p]) => !gone.includes(p))) })
  for (const kind of ['skin', 'back']) {
    const every = Number(s[kind + 'Every']) || 0
    if (!every) { delete slots[kind]; if (kind === 'back' && look.back && s.backEvery !== 'hand') show({ back: '' }); continue }
    const slot = every + '/' + Math.floor((Date.now() / 60000 - new Date().getTimezoneOffset()) / every)
    if (slots[kind] === slot && (kind === 'skin' || !look.back || pool(kind, s).includes(look.back)) || !look.page) continue
    slots[kind] = slot; another(kind, s)
  }
  if (JSON.stringify([look.back, slots, look.own]) !== before) keep()
}
setInterval(shuffle, 2000)

// Kept for a moment, because the phone asks often right after a press.
const versions = {}
function version(preview) {
  const v = versions[preview]
  if (v && Date.now() - v.at < 700) return v.sum
  return (versions[preview] = { sum: sum(JSON.stringify(config(preview))), at: Date.now() }).sum
}

// A widget is a JSON file. The phone only sends its name, so it can only run what is on disk.
function press(name) {
  const file = list('widgets', '.json').find(f => encodeURIComponent(f.slice(0, -5)) === name), w = file ? json('widgets/' + file) : projects.widgets().find(w => encodeURIComponent(w.name) === name)
  if (w?.do === 'headphones') { swap(w); return true }
  const line = !w ? '' : w.do ? w.do : w.key ? 'key ' + w.key : w.open ? 'open ' + w.open : ''
  if (line) act(String(line).replace(/[\r\n]/g, ''))
  return !!line
}

const commands = new Set(['play', 'next', 'prev', 'volup', 'voldown', 'mute'])
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'SAMEORIGIN' }); res.end(body) }

// Pictures, films and fonts. The iPhone only plays a film that can be sent in parts.
const TYPES = { '.mp4': 'video/mp4', '.webm': 'video/webm', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.glsl': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm' }
function media(req, res, file, fresh) {
  const size = fs.statSync(file).size, part = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  let start = 0, end = size - 1
  if (part && (part[1] || part[2])) {
    if (part[1]) { start = Number(part[1]); if (part[2]) end = Math.min(end, Number(part[2])) } else start = Math.max(0, size - Number(part[2]))
    if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end() }
  }
  res.writeHead(part ? 206 : 200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes', 'Cache-Control': fresh ? 'no-cache' : 'private, max-age=604800', ...part && { 'Content-Range': `bytes ${start}-${end}/${size}` } })
  const stream = fs.createReadStream(file, { start, end })
  stream.on('error', () => res.destroy()); res.on('close', () => stream.destroy()); stream.pipe(res)
}

// The panel itself, for the phone and for the builder's preview. A preview presses nothing.
function panel(req, res, preview, what, arg, to, ...more) {
  if (req.method === 'GET') {
    if (!what) return send(res, 200, 'text/html', read('index.html'))
    if (what === 'stats') { lastSeen = Date.now(); return send(res, 200, 'application/json', JSON.stringify({ ...state, version: version(preview), started: STARTED, look })) }
    if (what === 'look') return watch(req, res)
    if (what === 'back' && /^(waves|lines|planet|sound)$/.test(arg)) return media(req, res, at('lib', 'backs', arg + '.jpg'))
    if (what === 'art') return send(res, 200, 'image/jpeg', art)
    // A project's own files. They may change at any time, so the phone asks for them each time.
    if (what === 'project' && to) {
      let file; try { file = projects.file(arg, [to, ...more].map(decodeURIComponent)) } catch {}
      return file ? media(req, res, file, true) : send(res, 404, 'text/plain', 'Not found')
    }
    const code = what === 'project' && projects.code(arg)
    if (code) return send(res, 200, 'text/javascript', code)
    const picture = what === 'picture' && projects.picture(decodeURIComponent(arg || ''))
    if (picture) return media(req, res, picture)
    if (what === 'sound') return listen(req, res)
    if (what === 'discord' && !arg) return discord.watch(res)
    if (what === 'discord' && arg === 'face' && /^\d{5,20}$/.test(to) && /^(none|\w{8,64})$/.test(more[0])) { discord.face(to, more[0] === 'none' ? '' : more[0]).then(d => { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=604800' }); res.end(d) }, () => send(res, 502, 'text/plain', '')); return }
    if (what === 'space' && Object.hasOwn(SPACE, arg)) return space(arg).then(d => { if (d) { res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=600' }); res.end(d) } else send(res, 502, 'text/plain', 'No picture') })
    if (what === 'moon') return media(req, res, at('lib', 'moon.jpg'))
    if (what === 'film' && films().some(f => f + '.mp4' === arg)) return media(req, res, at('films', arg))
    const reel = (what === 'starts' || what === 'rests') && reels.file(what, decodeURIComponent(arg || ''))
    if (reel) return media(req, res, reel, true)
    const own = what === 'own' && pictures(dir).find(f => encodeURIComponent(f) === arg)
    if (own) return media(req, res, at('pictures', own))
    if (what === 'config') return send(res, 200, 'application/json', JSON.stringify(config(preview)))
    if (what === 'lib' && LIB.includes(arg)) return send(res, 200, 'text/javascript', read('lib', arg))
    const file = what === 'pages' && list('pages', '.js').find(f => encodeURIComponent(f) === arg)
    if (file) return send(res, 200, 'text/javascript', read('pages', file))
    const face = what === 'fonts' && fonts(dir).flatMap(f => f.faces || []).find(f => f.file === arg)
    if (face) return media(req, res, at('fonts', face.path))
  }
  const own = !preview || req.headers.origin === 'http://' + req.headers.host
  if (req.method === 'POST' && what === 'look' && own) {
    let body = ''; req.setEncoding('utf8'); req.on('data', d => { body += d; if (body.length > 2000) req.destroy() })
    return req.on('end', () => {
      let page, skin, own; try { ({ page, skin, own } = JSON.parse(body)) } catch {}
      const all = allPages(), skins = list('skins', '.css'), given = Object.entries(own || {})
      if (!shownPages().includes(page) || !skins.includes(skin) || !given.every(([p, f]) => all.includes(p) && (!f || skins.includes(f)))) return send(res, 409, 'text/plain', 'Not here')
      if (page !== look.page && beforeCall) { beforeCall = ''; discord.stay() }
      if (page !== look.page || skin !== look.skin || given.length) show({ page, skin, own: Object.fromEntries(Object.entries({ ...look.own, ...own }).filter(([, f]) => f)) })
      if (given.length) keep()
      send(res, 200, 'application/json', JSON.stringify(look))
    })
  }
  // The builder picks a skin or a background, or with nothing after it, another one from the pool.
  if (req.method === 'POST' && what === 'pick' && preview && own && Object.hasOwn(POOLS, arg)) {
    const x = decodeURIComponent(to || '')
    if (!x) another(arg, json('settings.json', {}), true); else if (POOLS[arg]().includes(x)) put(arg, x, true)
    keep(); return send(res, 204, 'text/plain')
  }
  // The start animation, on the phone too.
  if (req.method === 'POST' && what === 'start' && preview && own && /^([a-z]{0,12}|(film|rest)%3A[^/]{1,300})$/.test(arg || '')) { tell({ start: decodeURIComponent(arg || '') || true }); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && preview) return send(res, 204, 'text/plain')
  if (req.method === 'POST' && what === 'do' && commands.has(arg)) { act(arg); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && what === 'level' && /^(100|\d{1,2})$/.test(arg)) { act('level ' + arg); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && what === 'mix' && sonar.CHANNELS.includes(arg) && /^(100|\d{1,2}|on|off)$/.test(to) || (what === 'mix' && req.method === 'POST' && arg === 'chatMix' && /^-?(100|\d{1,2})$/.test(to))) { mixTo(arg, to); return send(res, 204, 'text/plain') }
  // The sound of a channel is read after the wishes that wait, so the answer is never older than the last pull.
  if (req.method === 'GET' && what === 'eq' && sonar.CHANNELS.includes(arg)) { mixing = mixing.then(() => to === 'presets' ? sonar.presets(arg) : sonar.eq(arg)).then(all => send(res, 200, 'application/json', JSON.stringify(all)), () => send(res, 200, 'application/json', 'null')); return }
  if (req.method === 'POST' && what === 'eq' && to === 'preset' && /^[0-9a-f-]{36}$/.test(more[0])) { mixing = mixing.then(() => sonar.choose(more[0])).catch(e => console.error('sonar:', e.message)); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && what === 'eq' && sonar.CHANNELS.includes(arg) && /^[a-z]{1,10}\d{0,2}$/.test(to) && /^-?\d{1,2}(\.\d)?$/.test(more[0])) { toneTo(arg, to, Number(more[0])); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && what === 'todo' && day.turn(arg)) return send(res, 200, 'application/json', JSON.stringify(state.todo))
  if (req.method === 'POST' && what === 'servers' && /^[pd][0-9a-f]{1,64}$/.test(arg)) { desk.change(arg, to).then(ok => send(res, ok ? 200 : 409, 'application/json', JSON.stringify(state.servers)), e => { console.error('servers:', e.message.split('\n')[0]); send(res, 500, 'text/plain', 'Failed') }); return }
  if (req.method === 'POST' && what === 'discord' && /^[a-z]{3,8}$/.test(arg)) { if (arg === 'open') act('open shell:AppsFolder\\com.squirrel.Discord.Discord'); else { if (arg === 'join') { beforeCall = ''; discord.stay() } discord.press(arg, to, more[0]).catch(e => console.error('discord:', e.message)) } return send(res, 204, 'text/plain') }
  // What is on the clipboard is only read when it is asked for.
  if (req.method === 'POST' && what === 'clipboard') { desk.clipboard().then(t => send(res, 200, 'text/plain', t.slice(0, arg === 'all' ? 60000 : 800)), () => send(res, 500, 'text/plain', '')); return }
  const answers = req.method === 'POST' && what === 'widget' && list('widgets', '.json').find(f => encodeURIComponent(f.slice(0, -5)) === arg), button = answers && json('widgets/' + answers, {})
  if (desk.knows(button)) { desk.press(button).then(a => send(res, 200, 'application/json', JSON.stringify(a))); return }
  if (req.method === 'POST' && what === 'widget' && press(arg)) return send(res, 204, 'text/plain')
  send(res, 404, 'text/plain', 'Not found')
}

// The address for the phone as a code to scan: through Tailscale if it serves this port, and at home. Only on this computer, since the address holds the key.
function phone(res) {
  execFile('tailscale', ['serve', 'status', '--json'], { windowsHide: true, timeout: 5000 }, (e, out) => {
    const all = []
    try {
      for (const [host, { Handlers }] of Object.entries(JSON.parse(out).Web || {})) for (const [at, h] of Object.entries(Handlers)) {
        const to = /^http:\/\/(?:127\.0\.0\.1|localhost):(\d+)(\/k)?\/?$/.exec(h.Proxy || '')
        if (to && Number(to[1]) === PORT && (at === '/' && !to[2] || at.replace(/\/$/, '') === '/k' && to[2])) all.push(['Anywhere, with Tailscale', 'https://' + host.replace(/:443$/, '')])
      }
    } catch {}
    for (const [n, a] of Object.entries(os.networkInterfaces())) for (const x of a) if (x.family === 'IPv4' && !x.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(x.address) && !/vEthernet|VirtualBox|Ethernet 2/.test(n)) all.push(['At home', `http://${x.address}:${PORT}`])
    const code = text => { const m = qr(text), n = m.length; return `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}H-4z"/><path d="${m.flatMap((r, y) => r.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '')).join('')}"/></svg>` }
    res.setHeader('Referrer-Policy', 'no-referrer')
    send(res, 200, 'text/html', `<!doctype html><meta charset="utf-8"><title>Phone</title><style>body{margin:0;min-height:100vh;display:flex;flex-wrap:wrap;gap:72px;align-items:center;justify-content:center;background:#000;color:#fff;font:600 20px system-ui}figure{margin:0}svg{width:300px;display:block;border-radius:14px}figcaption{margin-top:18px}</style>` + all.map(([name, to]) => `<figure>${code(to + '/k/' + KEY)}<figcaption>${name}</figcaption></figure>`).join(''))
  })
}

// /k/me through Tailscale Serve: whoever is signed in as the owner of this computer is sent on to the panel, so the key never has to be written anywhere.
// Tailscale itself says who is asking, and only it can come from this computer with that name. Straight from the network the name could be made up.
function me(req, res) {
  const who = req.headers['tailscale-user-login'], no = () => send(res, 404, 'text/plain', 'Not found')
  if (!who || !req.headers['x-forwarded-for'] || !/^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress || '')) return no()
  execFile('tailscale', ['status', '--json', '--peers=false'], { windowsHide: true, timeout: 5000, maxBuffer: 5e6 }, (e, out) => {
    let owner; try { const s = JSON.parse(out); owner = s.User[s.Self.UserID].LoginName } catch {}
    if (!owner || who !== owner) return no()
    res.writeHead(302, { Location: '/k/' + KEY, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }); res.end()
  })
}

const server = http.createServer((req, res) => {
  const [, first, second, ...rest] = new URL(req.url, 'http://x').pathname.split('/')
  if (first === 'k' && second === 'me' && !rest.length && req.method === 'GET') return me(req, res)
  if (first === 'k' && second === KEY) return panel(req, res, false, ...rest)
  // What the builder saves is on the phone at once.
  if (first === 'builder' && second === 'api' && req.method === 'POST') res.on('finish', () => { delete versions.false; delete versions.true; shuffle(); tell({}); hear(); tune(); helper.stdin.write('now\n') })
  if (first === 'builder' && second === 'phone' && local(req)) return phone(res)
  if (first === 'builder' && local(req)) return second === 'preview' ? panel(req, res, true, ...rest) : (delete versions.true, builder(req, res, second))
  send(res, 404, 'text/plain', 'Not found')
}).listen(PORT, HOST, () => {
  const ip = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.map(x => ({ n, ...x })))
    .filter(a => a.family === 'IPv4' && !a.internal && !/vEthernet|VirtualBox|Ethernet 2/.test(a.n))
  for (const a of ip) console.log(`${a.n}: http://${a.address}:${PORT}/k/${KEY}`)
})
