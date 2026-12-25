// Small dashboard server for the iPhone panel. No dependencies.
import http from 'node:http'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, createHash } from 'node:crypto'
import { local, builder as makeBuilder } from './builder.mjs'
import { execFile, spawn } from 'node:child_process'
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
let lastSeen = 0
let before = os.cpus()

function readCpu() {
  const now = os.cpus()
  let idle = 0, total = 0
  now.forEach((c, i) => {
    for (const k in c.times) {
      const d = c.times[k] - before[i].times[k]
      total += d
      if (k === 'idle') idle += d
    }
  })
  before = now
  if (total > 0) state.cpu = Math.round(100 * (1 - idle / total))
  const all = os.totalmem(), used = all - os.freemem()
  Object.assign(state, { ram: Math.round(100 * used / all), ramUsed: used / 2 ** 30, ramTotal: all / 2 ** 30 })
}

let gpuBusy = false
function readGpu() {
  if (gpuBusy) return
  gpuBusy = true
  execFile('nvidia-smi', ['--query-gpu=utilization.gpu,temperature.gpu', '--format=csv,noheader,nounits'],
    { windowsHide: true, timeout: 4000 }, (err, out) => {
      gpuBusy = false
      if (err) { state.gpu = null; return }
      const [load, temp] = out.split(',').map(s => Math.round(Number(s)))
      state.gpu = Number.isFinite(load) ? { load, temp } : null
    })
}

let helper
function startHelper() {
  helper = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'helper.ps1')],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] })
  helper.stdin.on('error', () => {})
  readline.createInterface({ input: helper.stdout }).on('line', line => {
    try {
      const m = JSON.parse(line)
      if (m.error) console.error('media:', m.error)
      else if (!m.command) state.media = m
    } catch {}
  })
  helper.on('exit', () => setTimeout(startHelper, 5000))
}
startHelper()

// Reads the computer only while a panel is open.
setInterval(() => {
  if (Date.now() - lastSeen > 10000) return
  readCpu(); readGpu(); helper.stdin.write('now\n')
}, 1500)

const builder = makeBuilder(path.dirname(fileURLToPath(import.meta.url)))

// Everything the panel shows is read from these files on every request, so changes show up by themselves.
const at = (...p) => path.join(dir, ...p)
const read = (...p) => fs.readFileSync(at(...p), 'utf8').replace(/^\uFEFF/, '')
const list = (folder, ...ext) => fs.readdirSync(at(folder)).filter(f => ext.includes(path.extname(f))).sort()
function json(file, broken) { try { return JSON.parse(read(file)) } catch { return broken } }
function config() {
  return {
    settings: json('settings.json', { language: 'en', font: '' }),
    pages: list('pages', '.js', '.json').map(file => file.endsWith('.js') ? { file, title: file.replace(/^\d+-|\.js$/g, '') }
      : { title: 'Broken: ' + file, widgets: [], ...json('pages/' + file, {}), file }),
    skins: list('skins', '.css').map(file => ({ file, css: read('skins', file) })),
    widgets: list('widgets', '.json').map(f => ({ label: 'Error in ' + f, ...json('widgets/' + f), name: f.slice(0, -5) })),
  }
}
const version = () => createHash('sha1').update(JSON.stringify(config())).digest('hex')

// A widget is a JSON file. The phone only sends its name, so it can only run what is on disk.
function press(name) {
  const w = config().widgets.find(w => encodeURIComponent(w.name) === name)
  const line = !w ? '' : w.do ? w.do : w.key ? 'key ' + w.key : w.open ? 'open ' + w.open : ''
  if (line) helper.stdin.write(String(line).replace(/[\r\n]/g, '') + '\nnow\n')
  return !!line
}

const commands = new Set(['play', 'next', 'prev', 'volup', 'voldown', 'mute'])
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'SAMEORIGIN' }); res.end(body) }

// The panel itself, for the phone and for the builder's preview. A preview presses nothing.
function panel(req, res, preview, what, arg) {
  if (req.method === 'GET') {
    if (!what) return send(res, 200, 'text/html', read('index.html'))
    if (what === 'stats') { lastSeen = Date.now(); return send(res, 200, 'application/json', JSON.stringify({ ...state, version: version() })) }
    if (what === 'config') return send(res, 200, 'application/json', JSON.stringify(config()))
    if (what === 'lib' && arg === 'buttons.js') return send(res, 200, 'text/javascript', read('lib', arg))
    const file = what === 'pages' && list('pages', '.js').find(f => encodeURIComponent(f) === arg)
    if (file) return send(res, 200, 'text/javascript', read('pages', file))
  }
  if (req.method === 'POST' && preview) return send(res, 204, 'text/plain')
  if (req.method === 'POST' && what === 'do' && commands.has(arg)) { helper.stdin.write(arg + '\nnow\n'); return send(res, 204, 'text/plain') }
  if (req.method === 'POST' && what === 'widget' && press(arg)) return send(res, 204, 'text/plain')
  send(res, 404, 'text/plain', 'Not found')
}

http.createServer((req, res) => {
  const [, first, second, ...rest] = new URL(req.url, 'http://x').pathname.split('/')
  if (first === 'k' && second === KEY) return panel(req, res, false, ...rest)
  if (first === 'builder' && local(req)) return second === 'preview' ? panel(req, res, true, ...rest) : builder(req, res, second)
  send(res, 404, 'text/plain', 'Not found')
}).listen(PORT, HOST, () => {
  const ip = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.map(x => ({ n, ...x })))
    .filter(a => a.family === 'IPv4' && !a.internal && !/vEthernet|VirtualBox|Ethernet 2/.test(a.n))
  for (const a of ip) console.log(`${a.n}: http://${a.address}:${PORT}/k/${KEY}`)
})
