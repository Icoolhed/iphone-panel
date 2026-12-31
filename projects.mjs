// Pages made for one project each. projects/<name>/ has meta.json, page.js and data.json or data.mjs.
// A project may also have its own files (pictures, fonts, code) and widgets/, which can be put on any page.
// The session that works on it is followed too: is it working, and the steps of its plan. Nothing else is read from its log.
import fs from 'node:fs'
import { readText } from './files.mjs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const claude = path.join(os.homedir(), '.claude')
const FILE = /\.(js|css|json|glsl|svg|jpe?g|png|webp|gif|mp4|webm|woff2?|ttf|otf|glb|gltf|bin|wasm|txt)$/i
const PICTURE = /\.(jpe?g|png|webp|gif|mp4|webm)$/i, DAY = 864e5
const json = file => { try { return JSON.parse(readText(file)) } catch { return null } }
const files = (folder, ext) => { try { return fs.readdirSync(folder).filter(f => f.endsWith(ext)) } catch { return [] } }
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
const text = (x, max = 160) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

const TAIL = 2e7, logs = new Map()
// Follows a log from near its end, so that a log of many hundred megabytes costs nothing.
function plan(id) {
  let log = logs.get(id)
  if (!log) {
    const root = path.join(claude, 'projects')
    const folder = fs.readdirSync(root).find(d => fs.existsSync(path.join(root, d, id + '.jsonl')))
    if (!folder) return {}
    log = { file: path.join(root, folder, id + '.jsonl'), helpers: path.join(root, folder, id, 'subagents'), steps: [] }
    log.at = Math.max(0, fs.statSync(log.file).size - TAIL)
    logs.set(id, log)
  }
  const size = fs.statSync(log.file).size
  if (size > log.at) {
    const fd = fs.openSync(log.file, 'r'), bytes = Buffer.alloc(Math.min(size - log.at, TAIL))
    try { fs.readSync(fd, bytes, 0, bytes.length, log.at) } finally { fs.closeSync(fd) }
    const end = bytes.lastIndexOf(10) + 1
    log.at += end || (bytes.length === TAIL ? TAIL : 0)
    for (const line of bytes.toString('utf8', 0, end).split('\n')) {
      if (!line.includes('update_plan"') && !line.includes('"TodoWrite"')) continue
      try {
        for (const c of JSON.parse(line).message.content) {
          const items = c.type === 'tool_use' && /update_plan$|^TodoWrite$/.test(c.name) && (c.input.items || c.input.todos)
          if (items) log.steps = items.map(i => ({ text: text(i.content), state: { completed: 'done', in_progress: 'now' }[i.status] || 'left' }))
        }
      } catch {}
    }
  }
  const helpers = files(log.helpers, '.meta.json').filter(f => {
    try { return Date.now() - fs.statSync(path.join(log.helpers, f.replace('.meta.json', '.jsonl'))).mtimeMs < 300000 && !json(path.join(log.helpers, f))?.finished } catch { return false }
  }).length
  return { steps: log.steps, helpers }
}

export function projects(dir) {
  const at = (...p) => path.join(dir, 'projects', ...p)
  const known = new Map()
  let pictures = {}, first = true, event = null, sources = {}

  const announce = (kind, name, title, minutes) => { event = { n: Date.now(), kind, page: 'project:' + name, title, minutes } }
  const changed = name => Math.max(...['page.js', 'data.json', 'meta.json'].map(f => { try { return fs.statSync(at(name, f)).mtimeMs } catch { return 0 } }))
  // A page that `needs` a folder is only there on a computer that has it, so an example does not show up at somebody else's.
  const here = m => !m.needs || fs.existsSync(path.resolve(String(m.needs).replace(/^~(?=[\\/])/, () => os.homedir())))
  const metas = () => files(at(), '').filter(n => fs.existsSync(at(n, 'page.js'))).map(name => ({ show: 'auto', ...json(at(name, 'meta.json')), name })).filter(here)
  const sessions = () => files(path.join(claude, 'sessions'), '.json').map(f => json(path.join(claude, 'sessions', f))).filter(s => s?.sessionId && alive(s.pid))
  const own = (m, all) => all.filter(s => s.sessionId === m.session || (m.match && new RegExp(m.match, 'i').test(s.name || ''))).sort((a, b) => b.updatedAt - a.updatedAt)[0]

  // The page is made again when its code changes. data.json is read all the time and needs none of that.
  function code(folder, deep = 0) {
    let out = ''
    for (const f of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, f.name)
      if (f.isDirectory()) { if (deep < 3 && !/^(widgets|clips|node_modules|\..*)$/.test(f.name)) out += code(file, deep + 1) }
      else if (/\.(js|css|glsl)$/i.test(f.name)) { const s = fs.statSync(file); out += `${f.name}:${s.size}:${s.mtimeMs};` }
    }
    return out
  }
  const sum = x => createHash('sha1').update(x).digest('hex').slice(0, 10)
  const NAME = /^[a-z0-9][a-z0-9-]*$/i

  // data.mjs is for a project that already keeps its figures somewhere. The others write data.json.
  async function data(name) {
    const code = at(name, 'data.mjs')
    if (!fs.existsSync(code)) return json(at(name, 'data.json')) || {}
    const time = fs.statSync(code).mtimeMs
    if (sources[name]?.time !== time) sources[name] = { time, read: (await import(`${pathToFileURL(code)}?${time}`)).default }
    return await sources[name].read()
  }

  return {
    all: () => metas().map(m => ({ name: m.name, title: text(m.title || m.name, 60), show: m.show })),
    // A page stays for three days after its last change, unless it is set to always or never show.
    // The builder's preview has every page, also the hidden ones.
    pages(every) {
      const all = sessions()
      return metas().filter(m => every || m.show === 'always' || (m.show !== 'never' && (Date.now() - changed(m.name) < 3 * DAY || own(m, all)?.status === 'busy')))
        .map(m => ({ file: 'project:' + m.name, title: text(m.title || m.name, 60), project: m.name, fonts: [m.fonts || []].flat(), uses: [m.uses || []].flat(), v: sum(code(at(m.name))) }))
    },
    code: name => metas().some(m => m.name === name) ? fs.readFileSync(at(name, 'page.js'), 'utf8') : null,
    // Any file in the project's own folder, and nothing outside it.
    file(name, parts) {
      if (!metas().some(m => m.name === name) || !FILE.test(parts.at(-1) || '')) return null
      try {
        const home = fs.realpathSync(at(name)), file = fs.realpathSync(path.join(home, ...parts))
        return file.startsWith(home + path.sep) && fs.statSync(file).isFile() ? file : null
      } catch { return null }
    },
    // A widget from a project is like any other. With a .js file of the same name it draws itself.
    widgets: () => metas().filter(m => NAME.test(m.name)).flatMap(m => files(at(m.name, 'widgets'), '.json').map(f => f.slice(0, -5)).filter(id => NAME.test(id)).map(id => {
      const own = at(m.name, 'widgets', id + '.js')
      return { label: id, ...json(at(m.name, 'widgets', id + '.json')), ...fs.existsSync(own) && { show: 'own', id, v: sum(fs.readFileSync(own)) }, name: `${m.name}.${id}`, project: m.name }
    })),
    async read() {
      const now = Date.now(), all = sessions(), out = {}, found = {}
      for (const { project: name, title } of this.pages(true)) {
        const m = metas().find(m => m.name === name), s = own(m, all)
        let p = {}, log = {}
        try { p = { ...await data(name) } } catch (e) { p.error = text(e.message) }
        if (s) try { log = plan(s.sessionId) } catch {}
        const works = s?.status === 'busy' || log.helpers > 0
        const was = known.get(name) || { works, since: s?.statusUpdatedAt || now }
        // It can rest for a moment between two pieces of work, so a stop counts after twenty seconds.
        if (works) was.rest = 0; else if (was.works) was.rest ||= now
        const stopped = was.works && !works && now - was.rest >= 20000
        if (!known.has(name) && !first && m.show !== 'never') announce('new', name, title)
        if (stopped && was.rest - was.since > 180000) announce('done', name, title, Math.round((was.rest - was.since) / 60000))
        if (stopped || (works && !was.works)) { was.since = stopped ? was.rest : now; was.works = works }
        known.set(name, was)
        const list = Object.entries(p.pictures || {}).filter(([, x]) => PICTURE.test(x.file)).map(([id, x]) => [id, x, path.resolve(at(name), x.file)]).filter(x => fs.existsSync(x[2]))
        p.pictures = list.map(([id, x, file]) => {
          const key = `${name}-${id}-${Math.round(fs.statSync(file).mtimeMs)}`
          found[key] = file
          return { id: key, text: text(x.text), film: /\.(mp4|webm)$/i.test(file) }
        })
        out[name] = { ...p, title, working: was.works, since: was.since, helpers: log.helpers || 0, steps: p.steps || log.steps || [] }
      }
      first = false; pictures = found
      return { projects: out, event: event && { ...event, age: now - event.n } }
    },
    picture: id => Object.hasOwn(pictures, id) ? pictures[id] : null,
    set(name, show) {
      if (!metas().some(m => m.name === name) || !['auto', 'always', 'never'].includes(show)) throw new Error('bad project')
      fs.writeFileSync(at(name, 'meta.json'), JSON.stringify({ ...json(at(name, 'meta.json')), show }, null, 2) + '\n')
    },
  }
}
