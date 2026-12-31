// The day: the next thing in the calendar, a list of things to do, what is up or down, and the 3D printer.
// The calendar's link and the printer's code are kept in private.json, and never leave this computer other than to the calendar and the printer.
import fs from 'node:fs'
import { readText } from './files.mjs'
import net from 'node:net'
import tls from 'node:tls'
import http from 'node:http'
import https from 'node:https'
import path from 'node:path'
import dgram from 'node:dgram'

const DAY = 864e5
export const load = (dir, file, empty) => { try { return JSON.parse(readText(path.join(dir, file))) } catch { return empty } }
export const store = (dir, file, data) => { const to = path.join(dir, file); fs.writeFileSync(to + '.new', JSON.stringify(data, null, 2) + '\n'); fs.renameSync(to + '.new', to) }

// Calendars (iCalendar, RFC 5545). A time is first the numbers on the clock where the event is, and then a real moment.
const formats = new Map()
function moment(wall, zone) {
  if (zone === 'UTC') return wall
  if (zone && !formats.has(zone)) try { formats.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })) } catch { formats.set(zone, null) }
  const f = zone && formats.get(zone)
  if (!f) { const d = new Date(wall); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getTime() }
  const off = t => { const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t }
  return wall - off(wall - off(wall))
}
const wallOf = text => { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?)?/.exec(text); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4] || 0, m[5] || 0, m[6] || 0) : NaN }
const WEEK = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
// Each time a repeated event comes, as numbers on the clock, until after.
function* repeats(start, rule, after) {
  const every = Math.max(1, Number(rule.INTERVAL) || 1), by = (rule.BYDAY || '').split(',').filter(Boolean).map(d => ({ n: parseInt(d) || 0, day: WEEK.indexOf(d.slice(-2)) }))
  const s = new Date(start), y = s.getUTCFullYear(), m = s.getUTCMonth(), clock = start - Date.UTC(y, m, s.getUTCDate())
  const inMonth = (y, m) => {
    const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), first = new Date(Date.UTC(y, m, 1)).getUTCDay()
    let out = by.length ? by.flatMap(({ n, day }) => { const all = []; for (let d = 1 + (day - first + 7) % 7; d <= days; d += 7) all.push(d); return n ? [all.at(n > 0 ? n - 1 : n)] : all })
      : (rule.BYMONTHDAY || String(s.getUTCDate())).split(',').map(Number).map(d => d < 0 ? days + 1 + d : d)
    out = [...new Set(out)].filter(d => d >= 1 && d <= days).sort((a, b) => a - b)
    if (rule.BYSETPOS) out = rule.BYSETPOS.split(',').map(Number).map(n => out.at(n > 0 ? n - 1 : n)).filter(Boolean)
    return out.map(d => Date.UTC(y, m, d) + clock)
  }
  for (let i = 0; i < 20000; i++) {
    let some
    if (rule.FREQ === 'DAILY') { const t = start + i * every * DAY; some = !by.length || by.some(b => b.day === new Date(t).getUTCDay()) ? [t] : []; if (t > after) return }
    else if (rule.FREQ === 'WEEKLY') { const monday = start - (s.getUTCDay() + 6) % 7 * DAY + i * every * 7 * DAY; if (monday > after) return; some = by.length ? by.map(b => monday + (b.day + 6) % 7 * DAY).sort((a, b) => a - b) : [start + i * every * 7 * DAY] }
    else if (rule.FREQ === 'MONTHLY') { if (Date.UTC(y, m + i * every, 1) > after) return; some = inMonth(y, m + i * every) }
    else if (rule.FREQ === 'YEARLY') { if (Date.UTC(y + i * every, 0, 1) > after) return; some = (rule.BYMONTH ? rule.BYMONTH.split(',').map(n => n - 1) : [m]).flatMap(m => inMonth(y + i * every, m)) }
    else return yield start
    for (const t of some) if (t >= start) yield t
  }
}
export function agenda(text, now = Date.now(), days = 21) {
  const events = []; let e = null, inner = 0
  for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (line === 'BEGIN:VEVENT') { e = { off: [] }; inner = 0; continue }
    if (!e) continue
    if (line === 'END:VEVENT') { events.push(e); e = null; continue }
    if (line.startsWith('BEGIN:')) inner++
    if (line.startsWith('END:')) { inner--; continue }
    const m = !inner && /^([A-Z-]+)((?:;[^:;"=]+=(?:"[^"]*"|[^:;]*))*):(.*)$/.exec(line)
    if (!m) continue
    const [, key, more, value] = m, zone = /;TZID="?([^";:]+)/.exec(more)?.[1], time = v => ({ wall: wallOf(v), zone: v.endsWith('Z') ? 'UTC' : zone, day: !v.includes('T') })
    if (key === 'DTSTART') e.start = time(value); else if (key === 'DTEND') e.end = time(value); else if (key === 'RECURRENCE-ID') e.instead = time(value)
    else if (key === 'EXDATE') e.off.push(...value.split(',').map(time)); else if (key === 'RRULE') e.rule = Object.fromEntries(value.split(';').map(x => x.split('=')))
    else if (key === 'DURATION') { const d = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(value); if (d) e.long = ((d[1] || 0) * 7 + Number(d[2] || 0)) * DAY + (d[3] || 0) * 36e5 + (d[4] || 0) * 6e4 }
    else if (/^(SUMMARY|LOCATION|UID|STATUS)$/.test(key)) e[key] = value.replace(/\\n/gi, ' ').replace(/\\(.)/g, '$1').trim()
  }
  const real = t => moment(t.wall, t.zone), moved = new Set(events.filter(e => e.instead).map(e => e.UID + ' ' + real(e.instead))), out = [], last = now + days * DAY
  for (const e of events) {
    if (!e.start || Number.isNaN(e.start.wall) || e.STATUS === 'CANCELLED') continue
    const long = Math.max(0, e.long ?? (e.end ? e.start.day ? e.end.wall - e.start.wall : real(e.end) - real(e.start) : e.start.day ? DAY : 0)), off = new Set(e.off.map(real))
    let n = 0; const until = e.rule?.UNTIL && (e.rule.UNTIL.endsWith('Z') ? wallOf(e.rule.UNTIL) : moment(wallOf(e.rule.UNTIL), e.start.zone) + (e.rule.UNTIL.includes('T') ? 0 : DAY - 1))
    for (const wall of e.rule ? repeats(e.start.wall, e.rule, last + DAY) : [e.start.wall]) {
      const from = moment(wall, e.start.zone), to = e.start.day ? moment(wall + long, e.start.zone) : from + long
      if (from > last || (until && from > until) || (e.rule?.COUNT && ++n > Number(e.rule.COUNT))) break
      if ((to > from ? to : from + 1) <= now || off.has(from) || (!e.instead && moved.has(e.UID + ' ' + from))) continue
      out.push({ title: e.SUMMARY || '', where: e.LOCATION || '', from, to, day: e.start.day })
    }
  }
  return out.sort((a, b) => a.from - b.from || a.to - b.to)
}
async function calendar(links) {
  const all = await Promise.all(links.split(/\s+/).filter(Boolean).map(async link => {
    const r = await fetch(link.replace(/^webcal:/i, 'https:'), { signal: AbortSignal.timeout(15000) }), text = r.ok ? await r.text() : ''
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error(r.ok ? 'not a calendar' : 'HTTP ' + r.status)
    return text
  }))
  return all
}

// Something is up if it answers. A web address is up if it does not answer with an error of its own (5xx).
export const services = text => String(text || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const at = l.split(/\s+/).pop(); return { name: l.slice(0, -at.length).trim() || at.replace(/^https?:\/\//, ''), at } })
export function answers(at) {
  return new Promise(done => {
    const from = performance.now(), yes = () => done(Math.max(1, Math.round(performance.now() - from))), no = () => done(0)
    try {
      const web = /^https?:\/\//i.test(at), u = new URL(web ? at : 'tcp://' + at), host = /(^|\.)localhost$/.test(u.hostname) ? '127.0.0.1' : u.hostname.replace(/^\[|\]$/g, '')
      if (web) {
        const q = (u.protocol === 'https:' ? https : http).request({ host, servername: net.isIP(u.hostname) ? '' : u.hostname, port: u.port || undefined, path: u.pathname + u.search, headers: { Host: u.host }, timeout: 5000, rejectUnauthorized: false, agent: false }, r => { r.destroy(); r.statusCode < 500 ? yes() : no() })
        q.on('timeout', () => { q.destroy(); no() }); q.on('error', no); q.end()
      } else {
        if (!u.port) return no()
        const s = net.connect({ host, port: Number(u.port), timeout: 4000 }, () => { yes(); s.destroy() }); s.on('timeout', () => { s.destroy(); no() }); s.on('error', no)
      }
    } catch { no() }
  })
}

// A Bambu Lab printer says on the network that it is there. What it is doing comes over MQTT, with the code on its screen. It is only read.
export function find(ms = 12000) {
  return new Promise(done => {
    const s = dgram.createSocket({ type: 'udp4', reuseAddr: true }), end = x => { clearTimeout(t); try { s.close() } catch {} done(x) }, t = setTimeout(end, ms, null)
    s.on('error', () => end(null))
    s.on('message', (m, from) => { const text = m.toString(); if (!/bambulab-com:device:3dprinter/i.test(text)) return; const get = k => new RegExp('^' + k + ': *(.+?)\\s*$', 'im').exec(text)?.[1]; const serial = get('USN'); if (serial) end({ host: from.address, serial, name: get('DevName\\.bambu\\.com') || '' }) })
    s.bind(2021, () => { try { s.addMembership('239.255.255.250') } catch {} })
  })
}
const str = s => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]) }
const packet = (type, ...parts) => { const body = Buffer.concat(parts), size = []; let n = body.length; do { size.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return Buffer.concat([Buffer.from([type, ...size]), body]) }
export function printer({ host, serial, port = 8883 }, code, told, ended) {
  let rest = Buffer.alloc(0), over = false; const now = {}
  const end = why => { if (over) return; over = true; clearInterval(beat); s.destroy(); ended(why) }
  const s = tls.connect({ host, port, rejectUnauthorized: false, timeout: 60000 }, () => s.write(packet(0x10, str('MQTT'), Buffer.from([4, 0xc2, 0, 60]), str('panel-' + process.pid), str('bblp'), str(code))))
  const beat = setInterval(() => s.write(Buffer.from([0xc0, 0])), 25000)
  s.on('error', e => end(e.code || e.message)); s.on('close', () => end('closed')); s.on('timeout', () => end('timeout'))
  s.on('data', d => {
    rest = Buffer.concat([rest, d])
    while (rest.length > 1) {
      let size = 0, i = 1, k = 1
      for (;; i++, k *= 128) { if (i > 4) return end('bad answer'); if (i >= rest.length) return; size += (rest[i] & 127) * k; if (!(rest[i] & 128)) break }
      const from = i + 1; if (size > 4e6) return end('bad answer'); if (rest.length < from + size) return
      const type = rest[0] >> 4, q = rest[0] >> 1 & 3, body = rest.subarray(from, from + size); rest = rest.subarray(from + size)
      if (type === 2) {
        if (body[1]) return end([4, 5].includes(body[1]) ? 'code' : 'refused')
        s.write(packet(0x82, Buffer.from([0, 1]), str(`device/${serial}/report`), Buffer.from([0])))
        s.write(packet(0x30, str(`device/${serial}/request`), Buffer.from('{"pushing":{"sequence_id":"0","command":"pushall"}}')))
      } else if (type === 3) {
        // Some printers send everything each time, others only what has changed.
        try { const p = JSON.parse(body.subarray(2 + body.readUInt16BE(0) + (q ? 2 : 0))).print; if (p) { for (const k of ['gcode_state', 'mc_percent', 'mc_remaining_time', 'subtask_name', 'layer_num', 'total_layer_num', 'nozzle_temper', 'bed_temper']) if (p[k] !== undefined) now[k] = p[k]; told({ state: now.gcode_state || '', percent: Number(now.mc_percent) || 0, left: Number(now.mc_remaining_time) || 0, name: String(now.subtask_name || ''), layer: Number(now.layer_num) || 0, layers: Number(now.total_layer_num) || 0, nozzle: Math.round(now.nozzle_temper || 0), bed: Math.round(now.bed_temper || 0) }) } } catch {}
      }
    }
  })
  return () => end('stopped')
}

// Things to do. Those that are done stay for the rest of the day.
export function todos(dir) {
  const today = () => new Date().toDateString()
  const all = () => { const l = load(dir, 'todo.json', []); return Array.isArray(l) ? l.filter(t => t?.text && (!t.done || t.done === today())) : [] }
  return {
    all,
    write(lines) { const was = all(), seen = new Set(); store(dir, 'todo.json', [...lines.map(l => String(l).trim().slice(0, 200)).filter(l => l && !seen.has(l) && seen.add(l)).slice(0, 100).map(text => was.find(t => t.text === text) || { id: Math.random().toString(36).slice(2, 10), text })]) },
    turn(id) { const l = all(), t = l.find(t => t.id === id); if (!t) return false; if (t.done) delete t.done; else t.done = today(); store(dir, 'todo.json', l); return true },
  }
}

// Only what is on a page is asked for, and only while someone sees it.
export default function life(dir, state, shown, seen) {
  const list = todos(dir), up = new Map(); let texts = [], calNext = 0, calFor = '', upNext = 0, found = null, looking = false, stop = null, codeFor = '', wait = 0
  setInterval(() => {
    if (!seen()) { stop?.(); return }
    const all = shown(), has = k => all.some(w => w.show === k), mine = load(dir, 'private.json', {}), now = Date.now()
    if (has('todo')) state.todo = list.all()
    if (has('next')) {
      const link = String(mine.calendar || ''); if (link !== calFor) { calFor = link; calNext = 0; texts = []; state.next = null }
      if (link && now > calNext) { calNext = now + 600000; calendar(link).then(t => { if (link === calFor) texts = t }, e => { calNext = Date.now() + 60000; console.error('calendar:', e.message); if (link === calFor && !texts.length) state.next = { error: true } }) }
      if (!link) state.next = { empty: true }; else if (texts.length) { const minute = Math.floor(now / 30000); if (state.next?.at !== minute || state.next.from !== texts) { const next = { at: minute, events: texts.flatMap(t => { try { return agenda(t, now) } catch (e) { console.error('calendar:', e.message); return [] } }).sort((a, b) => a.from - b.from).slice(0, 8) }; Object.defineProperty(next, 'from', { value: texts }); state.next = next } }
    }
    if (has('up') && now > upNext) {
      upNext = now + 15000; const ask = [...new Set(all.filter(w => w.show === 'up').flatMap(w => services(w.with).map(s => s.at)))]
      for (const at of up.keys()) if (!ask.includes(at)) up.delete(at)
      for (const at of ask) answers(at).then(ms => { up.set(at, ms); state.up = Object.fromEntries(up) })
    }
    if (!has('printer')) return stop?.()
    const code = String(mine.printer || ''); if (code !== codeFor) { codeFor = code; wait = 0; stop?.(); state.printer = null }
    if (!code) { state.printer = { empty: true }; return }
    if (stop || looking || now < wait) return
    if (!found) { looking = true; find().then(x => { looking = false; found = x; if (!x) { wait = Date.now() + 20000; state.printer = { off: true } } }); return }
    stop = printer(found, code, x => { state.printer = { ...x, at: Date.now() } }, why => { stop = null; if (why === 'stopped') return; wait = Date.now() + (why === 'code' ? 60000 : 10000); found = null; state.printer = why === 'code' ? { wrong: true } : { off: true }; console.error('printer:', why) })
  }, 1000)
  return { turn(id) { const ok = list.turn(id); state.todo = list.all(); return ok } }
}
