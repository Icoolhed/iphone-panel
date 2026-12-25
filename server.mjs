// Small dashboard server for the iPhone panel. No dependencies.
import http from 'node:http'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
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

// Read on every request, so a new file shows up without a restart.
const folders = { pages: ['.js', 'text/javascript'], skins: ['.css', 'text/css'] }
const list = folder => fs.readdirSync(path.join(dir, folder)).filter(f => f.endsWith(folders[folder][0])).sort()

const commands = new Set(['play', 'next', 'prev', 'volup', 'voldown', 'mute'])
http.createServer((req, res) => {
  const [, k, key, what, arg] = new URL(req.url, 'http://x').pathname.split('/')
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body) }
  if (k !== 'k' || key !== KEY) return send(404, 'text/plain', 'Not found')
  if (!what && req.method === 'GET') return send(200, 'text/html; charset=utf-8', fs.readFileSync(path.join(dir, 'index.html')))
  if (what === 'stats' && req.method === 'GET') { lastSeen = Date.now(); return send(200, 'application/json', JSON.stringify({ ...state, pages: list('pages'), skins: list('skins') })) }
  if (what === 'do' && req.method === 'POST' && commands.has(arg)) { helper.stdin.write(arg + '\nnow\n'); return send(204, 'text/plain') }
  if (Object.hasOwn(folders, what) && req.method === 'GET') {
    const file = list(what).find(f => encodeURIComponent(f) === arg)
    if (file) return send(200, folders[what][1] + '; charset=utf-8', fs.readFileSync(path.join(dir, what, file)))
  }
  send(404, 'text/plain', 'Not found')
}).listen(PORT, HOST, () => {
  const ip = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.map(x => ({ n, ...x })))
    .filter(a => a.family === 'IPv4' && !a.internal && !/vEthernet|VirtualBox|Ethernet 2/.test(a.n))
  for (const a of ip) console.log(`${a.n}: http://${a.address}:${PORT}/k/${KEY}`)
})
