// Films of your own for the start animation and for when the panel goes to rest. Drop any film in starts/ or rests/:
// it is cut to the phone's screen and put in ready/, and the original is moved to done/. Needs ffmpeg on this computer.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const KINDS = ['starts', 'rests'], FILM = /\.(webm|mp4|mov|mkv|m4v|gif)$/i, WIDE = 1688, HIGH = 780, LONGEST = 16
const run = args => new Promise(done => execFile('ffmpeg', ['-hide_banner', '-nostdin', ...args], { windowsHide: true, maxBuffer: 1 << 26, timeout: 300000 }, (e, _, said) => done({ e, said })))

export default function reels(dir) {
  const at = (...p) => path.join(dir, ...p), seen = {}, failed = {}, ready = {}
  let busy = false
  for (const kind of KINDS) for (const f of ['', 'ready', 'done']) fs.mkdirSync(at(kind, f), { recursive: true })
  const read = kind => ready[kind] = fs.readdirSync(at(kind, 'ready')).filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4)).sort((a, b) => a.localeCompare(b))
  const free = (folder, name, ext) => { let n = name; for (let i = 2; fs.existsSync(path.join(folder, n + ext)); i++) n = `${name} ${i}`; return path.join(folder, n + ext) }

  async function make(kind, file) {
    const from = at(kind, file), { e, said } = await run(['-i', from, '-an', '-vf', 'cropdetect=24:2:1,blackdetect=d=0.2:pix_th=0.08:pic_th=0.9995', '-f', 'null', '-'])
    const size = /Video:.*?\b(\d{2,5})x(\d{2,5})\b/.exec(said), long = [...said.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1)
    if (e || !size || !long) throw new Error(e?.code === 'ENOENT' ? 'ffmpeg is not installed' : 'not a film that can be read')
    const w = Number(size[1]), h = Number(size[2]), all = long[1] * 3600 + long[2] * 60 + Number(long[3])
    // Black before and after is cut away, and so are black bars, but not the empty space around a small logo.
    const black = [...said.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])])
    const start = Math.max(0, (black.find(b => b[0] < .1)?.[1] ?? 0) - .15), most = Math.min(all, start + LONGEST)
    // It never ends on black: then there would be nothing to fall apart.
    const end = black.find(b => b[0] > start + 1 && b[0] < most && b[1] > most - .15)?.[0] ?? most
    // Bars above and below are whatever nothing ever reaches. Bars at the sides must also stand still: most frames have the same edges.
    const edges = [...said.matchAll(/ crop=(\d+):(\d+):(\d+):(\d+)/g)].map(m => m.slice(1).map(Number)), count = {}
    for (const c of edges) count[c] = (count[c] || 0) + 1
    const [same, times] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [`${w},${h},0,0`, 0]
    const far = (n, pick, none) => edges.length ? edges.map(n).reduce((a, b) => pick(a, b)) : none
    const left = far(c => c[2], Math.min, 0), right = far(c => c[2] + c[0], Math.max, w), top = far(c => c[3], Math.min, 0), foot = far(c => c[3] + c[1], Math.max, h)
    const [cw, ch, cx, cy] = right - left > w * .97 ? [right - left, foot - top, left, top] : same.split(',').map(Number)
    const bars = cw >= w * .55 && ch >= h * .55 && (cw > w * .97 || ch > h * .97 && times > edges.length * .5)
    // Something that moves on black is never cut into: then the whole height is shown and the black goes on at the sides.
    const band = (h - w * HIGH / WIDE) / 2, whole = !bars && left > w * .01 && right < w * .99 && (top < band || foot > h - band)
    const part = at(kind, 'ready', '.part')
    const made = await run(['-y', '-ss', start.toFixed(2), '-to', end.toFixed(2), '-i', from, '-an', '-vf', `${bars ? `crop=${cw}:${ch}:${cx}:${cy},` : ''}scale=${WIDE}:${HIGH}:force_original_aspect_ratio=${whole ? 'decrease' : 'increase'}:flags=lanczos,${whole ? 'pad' : 'crop'}=${WIDE}:${HIGH}${whole ? ':-1:-1' : ''},fps=60,setsar=1,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-maxrate', '9M', '-bufsize', '14M', '-movflags', '+faststart', '-threads', '4', '-f', 'mp4', part])
    if (made.e) { fs.rmSync(part, { force: true }); throw new Error('ffmpeg could not change it') }
    const { name, ext } = path.parse(file), nice = name.replace(/[_-]+/g, ' ').replace(/[^\p{L}\p{N} .!&'()]/gu, '').trim().slice(0, 40) || 'Film'
    fs.renameSync(part, free(at(kind, 'ready'), nice[0].toUpperCase() + nice.slice(1), '.mp4')); fs.renameSync(from, free(at(kind, 'done'), name, ext))
  }
  // A film that is still being copied grows, so it waits until it has kept its size.
  async function look() {
    if (busy) return
    busy = true
    try {
      for (const kind of KINDS) {
        for (const file of fs.readdirSync(at(kind)).filter(f => FILM.test(f))) {
          const key = kind + '/' + file, { size } = fs.statSync(at(kind, file)), same = seen[key] === size; seen[key] = size
          if (!same || !size || failed[key] === size) continue
          try { await make(kind, file) } catch (e) { failed[key] = size; console.error('reels', key, e.message) }
        }
        read(kind)
      }
    } catch (e) { console.error('reels', e.message) }
    busy = false
  }
  KINDS.forEach(read); setInterval(look, 3000).unref?.()
  return { list: kind => ready[kind], file: (kind, name) => KINDS.includes(kind) && ready[kind].includes(name) && at(kind, 'ready', name + '.mp4') }
}
