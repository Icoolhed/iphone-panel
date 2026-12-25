// The builder's side of the server: reads and writes the panel's files.
// Only this computer can reach it, because a widget can open any program.
import fs from 'node:fs'
import path from 'node:path'

const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
// The Host check stops other sites from reaching the builder through a name that points here.
export const local = req => LOCAL.has(req.socket.remoteAddress) && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')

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

export function builder(dir, projects, restart) {
  const started = code(dir)
  const at = (...p) => path.join(dir, ...p)
  const read = (...p) => fs.readFileSync(at(...p), 'utf8').replace(/^\uFEFF/, '')
  const list = (folder, ...ext) => fs.readdirSync(at(folder)).filter(f => ext.includes(path.extname(f))).sort()
  const json = (...p) => { try { return JSON.parse(read(...p)) } catch { return {} } }
  const safe = name => { if (!/^[a-z0-9][a-z0-9-]*$/i.test(name)) throw new Error('bad name'); return name }
  const write = (folder, file, data) => fs.writeFileSync(at(folder, file), JSON.stringify(data, null, 2) + '\n')
  const pages = () => list('pages', '.js', '.json')

  const actions = {
    widget(name, w) {
      const keep = ['label', 'box', 'icon', 'do', 'key', 'open', 'minutes', 'show']
      write('widgets', safe(name) + '.json', Object.fromEntries(keep.filter(k => w[k] !== undefined).map(k => [k, w[k]])))
    },
    page(name, p) {
      const widgets = p.widgets.map(safe), page = { title: String(p.title), widgets }
      if (p.field) page.field = String(p.field)
      if (p.layout) page.layout = Object.fromEntries(widgets.filter(w => p.layout[w]).map(w => {
        const { at, look, color, align } = p.layout[w]
        if (!Array.isArray(at) || at.length !== 4 || !at.every(Number.isInteger) || at[0] < 0 || at[1] < 0 || at[2] < 1 || at[3] < 1 || at[0] + at[2] > 12 || at[1] + at[3] > 6) throw new Error('bad place')
        if (color && !/^#[0-9a-f]{6}$/i.test(color)) throw new Error('bad color')
        return [w, { at, ...look && { look: safe(look) }, ...color && { color }, ...align && { align: safe(align) } }]
      }))
      write('pages', safe(name) + '.json', page)
    },
    skin(name, css) { fs.writeFileSync(at('skins', safe(name) + '.css'), String(css)) },
    settings(_, s) { write('.', 'settings.json', Object.fromEntries(['language', 'font', 'numbers', 'weight', 'night', 'announce', 'field'].map(k => [k, String(s[k] ?? '')]))) },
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
  actions.project = (name, show) => projects.set(name, show)
  const remove = {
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
    skin(name) { if (list('skins', '.css').length > 1) fs.rmSync(at('skins', safe(name) + '.css')) },
  }
  // Pages are shown in name order, so a new order means new numbers in front of the names.
  function order(files) {
    if (files.length !== pages().length || !pages().every(f => files.includes(f))) throw new Error('old list')
    files.forEach((f, i) => fs.renameSync(at('pages', f), at('pages', `moving-${i}-${f}`)))
    files.forEach((f, i) => fs.renameSync(at('pages', `moving-${i}-${f}`), at('pages', `${String(i + 1).padStart(2, '0')}-${f.replace(/^\d+-/, '')}`)))
  }

  const all = () => ({
    old: code(dir) !== started,
    projects: projects.all(),
    settings: json('settings.json'), fonts: fonts(dir),
    languages: list('languages', '.json').map(f => ({ ...json('languages', f), code: f.slice(0, -5) })),
    pages: pages().map(file => file.endsWith('.js') ? { file, title: file.replace(/^\d+-|\.js$/g, '') } : { ...json('pages', file), file }),
    widgets: list('widgets', '.json').map(f => ({ ...json('widgets', f), name: f.slice(0, -5) })),
    skins: list('skins', '.css').map(f => ({ name: f.slice(0, -4), css: read('skins', f) })),
    icons: json('icons.json'),
  })

  return (req, res, what) => {
    const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }); res.end(body) }
    if (req.method === 'GET' && !what) return send(200, 'text/html', read('builder.html'))
    if (req.method === 'GET' && what === 'api') return send(200, 'application/json', JSON.stringify(all()))
    // Browsers always say where a POST comes from. Only the builder's own page may change files.
    if (req.method !== 'POST' || what !== 'api' || req.headers.origin !== 'http://' + req.headers.host) return send(404, 'text/plain', 'Not found')
    let body = ''
    req.setEncoding('utf8')
    req.on('data', d => { body += d; if (body.length > 2e7) req.destroy() })
    req.on('end', () => {
      try {
        const { op, kind, name, data } = JSON.parse(body)
        if (op === 'restart') { send(200, 'application/json', '{}'); return restart() }
        if (op === 'order') order(data)
        else if (op === 'delete') remove[kind](name)
        else actions[kind](name, data)
        send(200, 'application/json', JSON.stringify(all()))
      } catch (e) { send(400, 'text/plain', e.message) }
    })
  }
}
