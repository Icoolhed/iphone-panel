// Skybreak already keeps its steps and films for its status page, so they are read from there.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const dash = path.join(os.homedir(), 'GitHub', 'skybreak', '.superpowers', 'dash'), clips = fileURLToPath(new URL('clips/', import.meta.url))
const STATE = { klart: 'done', nu: 'now', kvar: 'left' }
// The best moments, as start and length in seconds. A film that is not here gives a piece from its middle.
const MOMENTS = { 'trailer-1': [[8.3, 5], [14.2, 5], [34.3, 3.6], [47.6, 4.2], [43.6, 3.4]], 'meteorentry-2': [[9, 5]], 'faglar': [[9, 7]], 'manen-val': [[1, 5]], 'meteorregn': [[7, 6]], 'drakt-lagor-2': [[6, 7]] }
const SKIP = /ljud|inställning|smäll/i

let busy = false, failed = new Set()
const run = (program, args) => new Promise((done, fail) => execFile(program, args, { windowsHide: true, timeout: 120000 }, (e, out) => e ? fail(e) : done(out)))
// Cuts one clip at a time to the size of the phone's screen, without sound. Each is made once.
async function cut(film, start, length, to) {
  busy = true
  try {
    fs.mkdirSync(clips, { recursive: true })
    if (start === undefined) {
      const whole = Number(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film]))
      length = Math.min(6, whole); start = (whole - length) / 2
    }
    await run('ffmpeg', ['-v', 'error', '-y', '-ss', String(start), '-t', String(length), '-i', film, '-an', '-threads', '4', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24',
      '-vf', 'scale=1520:704:force_original_aspect_ratio=increase,crop=1520:704,format=yuv420p', '-movflags', '+faststart', to + '.part.mp4'])
    fs.renameSync(to + '.part.mp4', to)
  } catch (e) { failed.add(to); console.error('skybreak clip:', e.message) }
  busy = false
}

export default () => {
  const d = JSON.parse(fs.readFileSync(path.join(dash, 'status.json'), 'utf8')), pictures = {}, keep = new Set()
  const films = d.media.filter(m => m[0] === 'film' && !SKIP.test(m[3])).slice(0, 7)
  const pieces = films.flatMap(m => (MOMENTS[path.basename(m[1], '.mp4')] || [[]]).map((part, i) => ({ film: path.join(dash, m[1]), text: m[3], part, i })))
  for (const { film, text, part, i } of pieces) {
    if (!fs.existsSync(film)) continue
    const name = `${path.basename(film, '.mp4')}-${i}-${Math.round(fs.statSync(film).mtimeMs)}-${part.join('_')}.mp4`, to = path.join(clips, name)
    keep.add(name)
    if (fs.existsSync(to)) pictures[name.slice(0, -4)] = { file: to, text }
    else if (!busy && !failed.has(to)) cut(film, ...part, ...part.length ? [to] : [undefined, to])
  }
  if (!busy && fs.existsSync(clips)) for (const f of fs.readdirSync(clips)) if (!keep.has(f)) fs.rmSync(path.join(clips, f))
  // Until the first clip is ready, or without ffmpeg, the pictures are shown.
  if (!Object.keys(pictures).length) films.forEach((m, i) => { if (m[2]) pictures[i] = { file: path.join(dash, m[2]), text: m[3] } })
  return { steps: d.steg.map(([text, state, note]) => ({ text, note, state: STATE[state] || 'left' })), pictures }
}
