// The builder's side of the server: reads and writes the panel's files.
// Only this computer can reach it, because a widget can open any program.
import { load, store, todos } from './life.mjs'
import { steamGames } from './desk.mjs'
import { outputs } from './sonar.mjs'
import fs from 'node:fs'
import { execFile } from 'node:child_process'
import path from 'node:path'

const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
// The pages in the order you have pulled them to. A new project comes after the first page and any other new page last.
export function arranged(dir, projects, every) {
  let saved = ''
  try { saved = JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8').replace(/^\uFEFF/, '')).order || '' } catch {}
  const place = saved.split(','), id = p => p.file || p, known = p => place.includes(id(p)), own = projects.pages(every)
  const files = fs.readdirSync(path.join(dir, 'pages')).filter(f => /\.(js|json)$/.test(f)).sort()
  const out = [...files, ...own].filter(known).sort((a, b) => place.indexOf(id(a)) - place.indexOf(id(b)))
  out.push(...files.filter(f => !known(f)))
  return out.toSpliced(1, 0, ...own.filter(p => !known(p)))
}

// The Host check stops other sites from reaching the builder through a name that points here.
// Your own pictures and films, for backgrounds and frames. They never leave the computer.
const PICTURE = /^[\p{L}\p{N}][\p{L}\p{N} _()-]{0,60}\.(jpg|png|webp|gif|mp4|webm)$/u
export const pictures = dir => { try { return fs.readdirSync(path.join(dir, 'pictures')).filter(f => PICTURE.test(f)).sort() } catch { return [] } }
// The programs in the Start menu, by the names you see there.
let apps
const programs = () => apps ||= new Promise(done => execFile('powershell.exe', ['-NoProfile', '-Command', '[Console]::OutputEncoding = [Text.Encoding]::UTF8; ConvertTo-Json -Compress @(Get-StartApps | Select-Object Name, AppID)'], { windowsHide: true, timeout: 20000, maxBuffer: 5e6 }, (e, out) => {
  try { done(JSON.parse(out).map(a => ({ name: a.Name, open: /^https?:/.test(a.AppID) ? a.AppID : 'shell:AppsFolder\\' + a.AppID })).sort((a, b) => a.name.localeCompare(b.name))) } catch { apps = null; done([]) }
}))

// What comes through a proxy, such as Tailscale Serve, also comes from this computer, but from someone else.
export const local = req => !req.headers['x-forwarded-for'] && !req.headers.forwarded && LOCAL.has(req.socket.remoteAddress) && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')

// The iPhone's own fonts, the free ones in fonts/library, and any font file put in fonts/.
export function fonts(dir) {
  const files = fs.readdirSync(path.join(dir, 'fonts')).filter(f => FONT.test(f)).sort()
  const read = f => JSON.parse(fs.readFileSync(path.join(dir, 'fonts', f), 'utf8'))
  // A font with one thickness is used for all of them, so the browser does not make a false bold.
  return [...files.map(f => ({ id: f, name: f.replace(/\.\w+$/, ''), group: 'Yours', css: `"${f}", sans-serif`, own: true, faces: [{ file: f, path: f, weight: '100 900' }] })),
    ...read('library.json').map(({ id, name, group, faces }) => ({ id, name, group, css: `"${id}", sans-serif`,
      faces: faces.map(([weight, file]) => ({ file, path: 'library/' + file, weight: faces.length > 1 ? weight : weight.includes(' ') ? weight : '100 900' })) })),
    ...read('built-in.json').map(f => ({ ...f, group: 'On the iPhone' }))]
}
const FONT = /^[a-z0-9][a-z0-9-]*\.(woff2?|ttf|otf)$/i

// The server's own code is read when it starts. If it has changed since, the builder offers a restart.
const code = dir => fs.readdirSync(dir).filter(f => f.endsWith('.mjs')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join()

export function builder(dir, projects, restart, renamed) {
  const started = code(dir)
  const at = (...p) => path.join(dir, ...p)
  const read = (...p) => fs.readFileSync(at(...p), 'utf8').replace(/^\uFEFF/, '')
  const list = (folder, ...ext) => fs.readdirSync(at(folder)).filter(f => ext.includes(path.extname(f))).sort()
  const json = (...p) => { try { return JSON.parse(read(...p)) } catch { return {} } }
  const safe = name => { if (!/^[a-z0-9][a-z0-9-]*$/i.test(name)) throw new Error('bad name'); return name }
  // A skin's name is what you see, so it may have any letters and spaces.
  const named = name => { if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,40}$/u.test(name)) throw new Error('Use only letters, numbers and spaces in the name'); return name }
  const write = (folder, file, data) => fs.writeFileSync(at(folder, file), JSON.stringify(data, null, 2) + '\n')
  const pages = () => list('pages', '.js', '.json')

  const only = (from, keys) => Object.fromEntries(keys.filter(k => from[k] !== undefined).map(k => [k, from[k]]))
  const WIDGET = ['label', 'box', 'icon', 'do', 'key', 'open', 'minutes', 'show', 'with', 'badge']
  const saved = () => { const s = json('saved.json'); return Array.isArray(s) ? s : [] }

  const actions = {
    widget(name, w) { write('widgets', safe(name) + '.json', only(w, WIDGET)) },
    // Widgets kept for later: what they are, and how they looked on the page they were saved from.
    saved(_, all) {
      if (!Array.isArray(all) || !all.every(s => s?.widget && s.place?.at?.length === 4 && s.place.at.every(Number.isInteger))) throw new Error('bad widget')
      write('.', 'saved.json', all.map(s => ({ name: String(s.name), widget: only(s.widget, WIDGET), place: only(s.place, ['at', 'look', 'color', 'align', 'sep', 'move', 'font', 'digits']) })))
    },
    page(name, p) {
      // A widget from a project has the project's name in front.
      const widgets = p.widgets.map(w => (String(w).split('.', 3).map(safe).length < 3 ? w : safe(w))), page = { title: String(p.title), widgets }
      if (p.field) { page.field = String(p.field); if (p.keep) page.keep = true } // keep: chosen by hand, so the shuffle leaves it alone.
      if (/^(any|\d{1,10})$/.test(p.game || '')) page.game = p.game // Comes by itself when that game starts.
      if (p.layout) page.layout = Object.fromEntries(widgets.filter(w => p.layout[w]).map(w => {
        const { at, look, color, align, sep, move, font, digits } = p.layout[w]
        if (!Array.isArray(at) || at.length !== 4 || !at.every(Number.isInteger) || at[0] < 0 || at[1] < 0 || at[2] < 1 || at[3] < 1 || at[0] + at[2] > 12 || at[1] + at[3] > 6) throw new Error('bad place')
        if (color && !/^#[0-9a-f]{6}$/i.test(color)) throw new Error('bad color')
        return [w, { at, ...look && { look: safe(look) }, ...color && { color }, ...align && { align: safe(align) }, .../^[:.,· -]$/.test(sep || '') && { sep }, ...move && { move: safe(move) }, ...font && fonts(dir).some(f => f.id === font) && { font }, ...digits && { digits: safe(digits) } }]
      }))
      write('pages', safe(name) + '.json', page)
    },
    skin(name, css) { fs.writeFileSync(at('skins', named(name) + '.css'), String(css)) },
    settings(_, s) { write('.', 'settings.json', Object.fromEntries(['language', 'font', 'numbers', 'weight', 'night', 'announce', 'haptics', 'callPage', 'field', 'rest', 'order', 'start', 'restFilm', 'sound', 'player', 'hidden', 'skinEvery', 'skinFrom', 'skinLikes', 'backEvery', 'backFrom', 'backLikes'].map(k => [k, String(s[k] ?? '')]))) },
    language(name, l) {
      Intl.getCanonicalLocales(l.locale) // Throws on a code that does not exist, which would stop the clock.
      write('languages', safe(name) + '.json', { name: String(l.name), locale: l.locale, words: l.words })
    },
    font(name, data) {
      const bytes = Buffer.from(data, 'base64')
      if (!FONT.test(name) || !['wOFF', 'wOF2', 'OTTO', 'true', '\0\x01\0\0'].includes(bytes.toString('latin1', 0, 4))) throw new Error('This is not a font file')
      fs.writeFileSync(at('fonts', name), bytes)
    },
  }
  actions.picture = (name, data) => {
    const bytes = Buffer.from(data, 'base64'), start = bytes.toString('latin1', 0, 12)
    if (!PICTURE.test(name) || !(/^\xff\xd8\xff|^\x89PNG|^GIF8|^RIFF....WEBP|^\x1a\x45\xdf\xa3/s.test(start) || start.slice(4, 8) === 'ftyp')) throw new Error('This is not a picture or a film the phone can show')
    fs.mkdirSync(at('pictures'), { recursive: true }); fs.writeFileSync(at('pictures', name), bytes)
  }
  // Claude's own usage card says how full the week is. The panel counts on from there.
  actions.claude = (_, { percent, resets }) => {
    const p = Number(percent), at = Date.now(); let end = Date.parse(resets)
    if (!(p >= 0 && p <= 100) || !Number.isFinite(end)) throw new Error('Say both how much is used and when the week starts over')
    while (end <= at) end += 6048e5
    write('.', 'claude-limit.json', { percent: p, at: new Date(at).toISOString(), resets: new Date(end).toISOString() })
  }
  // The calendar's link and the printer's code. The builder is only told whether they are there.
  actions.private = (_, given) => {
    const now = load(dir, 'private.json', {})
    for (const k of ['calendar', 'printer', 'discord']) if (given[k] !== undefined) {
      const x = String(given[k]).trim()
      if (x && k === 'calendar' && !x.split(/\s+/).every(l => /^(webcal|https):\/\/[^\s/]+\/\S+$/i.test(l))) throw new Error('A calendar link starts with webcal:// or https://')
      if (x && k === 'printer' && !/^[\w-]{4,32}$/.test(x)) throw new Error('The access code is the short code on the screen of the printer')
      if (x && k === 'discord' && !/^\d{17,20}$/.test(x)) throw new Error('The application ID is a long number')
      if (x) now[k] = x; else delete now[k]
    }
    store(dir, 'private.json', now)
  }
  actions.todo = (_, lines) => { if (!Array.isArray(lines)) throw new Error('bad list'); todos(dir).write(lines) }
  actions.project = (name, show) => projects.set(name, show)
  const remove = {
    picture(name) { if (PICTURE.test(name)) fs.rmSync(at('pictures', name), { force: true }) },
    language(name) { if (name !== 'en') fs.rmSync(at('languages', safe(name) + '.json')) },
    font(name) { if (FONT.test(name)) fs.rmSync(at('fonts', name)) },
    widget(name) {
      fs.rmSync(at('widgets', safe(name) + '.json'))
      for (const file of list('pages', '.json')) {
        const p = json('pages', file)
        if (p.widgets?.includes(name)) { if (p.layout) delete p.layout[name]; write('pages', file, { ...p, widgets: p.widgets.filter(w => w !== name) }) }
      }
    },
    // A page made with code is left alone.
    page(name) { fs.rmSync(at('pages', safe(name) + '.json')) },
    skin(name) { if (list('skins', '.css').length > 1) fs.rmSync(at('skins', named(name) + '.css')) },
  }
  function rename(name, to) {
    if (list('skins', '.css').some(f => f.toLowerCase() === to.toLowerCase() + '.css') && to.toLowerCase() !== name.toLowerCase()) throw new Error('That name is taken')
    fs.renameSync(at('skins', named(name) + '.css'), at('skins', named(to) + '.css'))
    renamed(name, to)
    const s = json('settings.json'), likes = String(s.skinLikes || '').split('|')
    if (likes.includes(name + '.css')) write('.', 'settings.json', { ...s, skinLikes: likes.map(x => (x === name + '.css' ? to + '.css' : x)).join('|') })
  }
  // The order is kept in the settings. The files keep their names.
  function order(files) {
    const now = arranged(dir, projects).map(p => p.file || p)
    if (files.length !== now.length || !now.every(f => files.includes(f))) throw new Error('The pages have changed. Try again.')
    write('.', 'settings.json', { ...json('settings.json'), order: files.join() })
  }

  // What a change overwrote is kept, so it can be taken back. Typing in one field counts as one change.
  const undone = [], KEPT = [['pages', '.json'], ['widgets', '.json'], ['skins', '.css'], ['languages', '.json']]
  const texts = () => new Map([...KEPT.flatMap(([folder, ext]) => list(folder, ext).map(f => [folder + '/' + f, read(folder, f)])), ...['settings.json', 'saved.json'].filter(f => fs.existsSync(at(f))).map(f => [f, read(f)])])
  function kept(key, run) {
    const before = texts()
    try { run() } finally {
      const after = texts(), files = new Map(), last = undone.at(-1)
      for (const f of new Set([...before.keys(), ...after.keys()])) if (before.get(f) !== after.get(f)) files.set(f, before.get(f) ?? null)
      if (key && last?.key === key && Date.now() - last.time < 4000) { last.time = Date.now(); for (const [f, text] of files) if (!last.files.has(f)) last.files.set(f, text) }
      else if (files.size) { undone.push({ key, time: Date.now(), files }); if (undone.length > 100) undone.shift() }
    }
  }
  function undo() {
    for (const [f, text] of undone.pop()?.files || []) if (text === null) fs.rmSync(at(f), { force: true }); else fs.writeFileSync(at(f), text)
  }
  // The pages the panel came with can be put back, with their widgets.
  const original = name => json('originals.json').pages?.[name.replace(/^\d+-|\.json$/g, '')]
  function reset(name) {
    const p = original(name), { widgets } = json('originals.json')
    if (!p) throw new Error('This page has no original')
    write('pages', safe(name) + '.json', p)
    for (const w of p.widgets) if (widgets[w]) write('widgets', w + '.json', widgets[w])
  }

  const all = () => ({
    undo: undone.length, presets: Object.values(json('presets.json')), originals: Object.keys(json('originals.json').pages || {}),
    old: code(dir) !== started, pictures: pictures(dir), films: (fs.existsSync(at('films')) ? list('films', '.mp4') : []).map(f => f.replace(/\.mp4$/, '')),
    ...Object.fromEntries(['starts', 'rests'].map(k => [k, (fs.existsSync(at(k, 'ready')) ? list(k + '/ready', '.mp4') : []).map(f => f.slice(0, -4))])),
    projects: projects.all(), claude: json('claude-limit.json'), todo: todos(dir).all().map(t => t.text), private: Object.fromEntries(Object.entries(load(dir, 'private.json', {})).map(([k, v]) => [k, !!v])),
    settings: json('settings.json'), saved: saved(), fonts: fonts(dir),
    languages: list('languages', '.json').map(f => ({ ...json('languages', f), code: f.slice(0, -5) })),
    pages: arranged(dir, projects).map(file => file.project ? { file: file.file, title: file.title, project: file.project } : file.endsWith('.js') ? { file, title: file.replace(/^\d+-|\.js$/g, '') } : { ...json('pages', file), file }),
    widgets: [...list('widgets', '.json').map(f => ({ ...json('widgets', f), name: f.slice(0, -5) })), ...projects.widgets()],
    skins: list('skins', '.css').map(f => ({ name: f.slice(0, -4), css: read('skins', f) })),
    icons: json('icons.json'),
  })

  return (req, res, what) => {
    const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }); res.end(body) }
    if (req.method === 'GET' && !what) return send(200, 'text/html', read('builder.html'))
    if (req.method === 'GET' && what === 'programs') return programs().then(list => send(200, 'application/json', JSON.stringify(list)))
    if (req.method === 'GET' && what === 'outputs') return outputs().catch(() => []).then(list => send(200, 'application/json', JSON.stringify(list)))
    if (req.method === 'GET' && what === 'games') { steamGames().then(g => send(200, 'application/json', JSON.stringify(g))); return }
    if (req.method === 'GET' && what === 'icons') return send(200, 'application/json', read('icon-library.json'))
    if (req.method === 'GET' && what === 'api') return send(200, 'application/json', JSON.stringify(all()))
    // Browsers always say where a POST comes from. Only the builder's own page may change files.
    if (req.method !== 'POST' || what !== 'api' || req.headers.origin !== 'http://' + req.headers.host) return send(404, 'text/plain', 'Not found')
    let body = ''
    req.setEncoding('utf8')
    req.on('data', d => { body += d; if (body.length > 9e7) req.destroy() })
    req.on('end', () => {
      try {
        const { op, kind, name, data, typed } = JSON.parse(body)
        if (op === 'restart') { send(200, 'application/json', '{}'); return restart() }
        if (op === 'undo') undo()
        else kept(typed && kind + name, () => {
          if (op === 'order') order(data)
          else if (op === 'rename') rename(name, data)
          else if (op === 'reset') reset(name)
          else if (op === 'delete') remove[kind](name)
          else actions[kind](name, data)
        })
        send(200, 'application/json', JSON.stringify(all()))
      } catch (e) { send(400, 'text/plain', e.message) }
    })
  }
}
