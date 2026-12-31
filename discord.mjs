// Your own Discord, through the pipe the program keeps open on this computer. It says who is in the call and who talks, and it can mute, deafen and change channel.
// It needs an application ID of your own, and your yes in Discord. There is no secret: the sign-in is proved with a code that is made here each time.
import net from 'node:net'
import { createHash, randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { load, store } from './life.mjs'

const PIPE = process.env.DISCORD_PIPE || '//./pipe/discord-ipc-', API = process.env.DISCORD_API || 'https://discord.com/api', CDN = process.env.DISCORD_CDN || 'https://cdn.discordapp.com'
const SCOPES = ['rpc', 'rpc.voice.read', 'rpc.voice.write', 'identify'], MORE = ['rpc.video.read', 'rpc.video.write', 'rpc.screenshare.read', 'rpc.screenshare.write'], BACK = 'http://localhost'
const STATES = ['VOICE_STATE_CREATE', 'VOICE_STATE_UPDATE', 'VOICE_STATE_DELETE'], TALK = ['SPEAKING_START', 'SPEAKING_STOP']

const frame = (op, data) => { const body = Buffer.from(JSON.stringify(data)), head = Buffer.alloc(8); head.writeUInt32LE(op, 0); head.writeUInt32LE(body.length, 4); return Buffer.concat([head, body]) }

// came() is told when you go into a voice channel, but not when you were there already or the line was only gone for a moment. It says whether the panel goes back to another page afterwards.
export default function discord(dir, id, came = () => false, gone = () => {}) {
  const FILE = 'discord.json', watching = new Set(), waits = new Map()
  // state: none (no application ID), closed (Discord is not running), link (needs your yes), asking, on
  const now = { state: 'none', me: '', self: null, mute: false, deaf: false, noise: false, mic: 100, camera: false, share: false, back: false, more: '', wrong: '', ping: 0, call: null, rooms: [] }
  let pipe = null, app = '', n = 0, talking = new Set(), guilds = new Map(), trying = false, said = '', due
  const kept = () => load(dir, FILE, {}), keep = x => store(dir, FILE, { ...kept(), ...x })
  // Several things often change at the same moment, so they are told together.
  const tell = () => { due ||= setTimeout(() => { due = null; const t = JSON.stringify({ ...now, call: now.call && { ...now.call, people: now.call.people.map(p => ({ ...p, talks: talking.has(p.id) })) } }); if (t === said) return; said = t; for (const r of watching) r.write(`data: ${t}\n\n`) }, 15) }
  const set = x => { Object.assign(now, x); tell() }

  const ask = (cmd, args = {}, evt, wait = 10000) => new Promise((done, fail) => {
    if (!pipe) return fail(new Error('Discord is closed'))
    const nonce = String(++n), late = setTimeout(() => { waits.delete(nonce); fail(new Error(cmd + ' got no answer')) }, wait)
    waits.set(nonce, m => { clearTimeout(late); m.evt === 'ERROR' ? fail(new Error(m.data?.message || cmd)) : done(m.data) })
    pipe.write(frame(1, { cmd, args, nonce, ...evt && { evt } }))
  })
  const person = v => ({ id: v.user.id, name: v.nick || v.user.global_name || v.user.username, face: v.user.avatar || '', mute: !!(v.voice_state?.self_mute || v.voice_state?.mute), deaf: !!(v.voice_state?.self_deaf || v.voice_state?.deaf), volume: Math.round(v.volume ?? 100), quiet: !!v.mute })
  const people = c => (c?.voice_states || []).map(person)

  // Between two channels Discord says for a moment that you are in none. That is only believed if it lasts, or if you pressed to leave.
  let turn = 0, out = 0, began = {}
  async function enter(id, pressed) {
    const mine = ++turn, old = now.call?.id
    if (!id && old && Date.now() > out) { await new Promise(r => setTimeout(r, 900)); if (mine !== turn) return }
    if ((old || null) === (id || null)) return
    const channel = id ? await ask('GET_CHANNEL', { channel_id: id }) : null; if (mine !== turn) return
    talking = new Set()
    if (old) for (const e of TALK) ask('UNSUBSCRIBE', { channel_id: old }, e).catch(() => {})
    if (channel) {
      const used = kept().used || {}, was = used[id], back = began.id === id && Date.now() - began.seen < 20000
      if (channel.type === 2) keep({ used: { ...used, [id]: { name: channel.name, guild: channel.guild_id, n: (was?.n || 0) + 1 } } })
      set({ call: { id, name: channel.name || 'Call', guild: guilds.get(channel.guild_id) || '', since: back ? began.at : Date.now(), people: people(channel) } }); began = { id, at: now.call.since, seen: Date.now() }
      if (pressed && !back) set({ back: came() })
      await Promise.all(TALK.map(e => ask('SUBSCRIBE', { channel_id: id }, e)))
    } else { began = {}; gone(); set({ call: null, back: false }) }
    await rooms(); refresh()
  }
  // The events do not say which channel they belong to, so they only tell that it is time to look.
  const followed = new Set()
  function follow(ids) {
    for (const id of followed) if (!ids.includes(id)) { followed.delete(id); for (const e of STATES) ask('UNSUBSCRIBE', { channel_id: id }, e).catch(() => {}) }
    for (const id of ids) if (!followed.has(id)) { followed.add(id); for (const e of STATES) ask('SUBSCRIBE', { channel_id: id }, e).catch(x => console.error('discord:', x.message)) }
  }
  let soon
  const refresh = () => { soon ||= setTimeout(async () => {
    soon = null; const id = now.call?.id
    try { const [c] = await Promise.all([id && ask('GET_CHANNEL', { channel_id: id }), rooms(false)]); if (c && now.call?.id === id) set({ call: { ...now.call, people: people(c) } }) } catch (e) { console.error('discord:', e.message) }
  }, 25) }
  // The channels you use most. Until there are three, others from your servers fill up, those with people in them first.
  let chosen = [], chose = 0
  async function rooms(again = true) {
    try {
      if (again || Date.now() - chose > 60000) { chosen = await choose(); chose = Date.now() }
      set({ rooms: (await look(chosen)).sort((a, b) => b.used - a.used || (a.used ? 0 : b.people.length - a.people.length)).slice(0, 3) })
      chosen = now.rooms.map(r => r.id); follow([...new Set([...chosen, now.call?.id].filter(Boolean))])
    } catch (e) { console.error('discord:', e.message) }
  }
  async function choose() {
      const used = Object.entries(kept().used || {}).sort((a, b) => b[1].n - a[1].n).map(([id]) => id).slice(0, 3)
      if (used.length < 3) for (const g of [...guilds.keys()].slice(0, 8)) { if (used.length > 11) break; for (const c of (await ask('GET_CHANNELS', { guild_id: g })).channels) if (c.type === 2 && !used.includes(c.id) && used.length < 12) used.push(c.id) }
      return used
  }
  const look = async used => (await Promise.all(used.map(id => ask('GET_CHANNEL', { channel_id: id }).catch(() => null)))).filter(Boolean).map(c => ({ id: c.id, name: c.name, guild: guilds.get(c.guild_id) || '', people: people(c).map(({ id, face, name }) => ({ id, face, name })), used: !!kept().used?.[c.id] }))
  const settings = v => set({ mute: !!v.mute, deaf: !!v.deaf, noise: !!v.noise_suppression, mic: Math.round(v.input?.volume ?? now.mic) })
  function heard({ evt, data }) {
    const c = now.call
    if (evt === 'VOICE_SETTINGS_UPDATE') settings(data)
    else if (evt === 'VIDEO_STATE_UPDATE') set({ camera: !!data.active })
    else if (evt === 'SCREENSHARE_STATE_UPDATE') set({ share: !!data.active })
    else if (evt === 'VOICE_CONNECTION_STATUS') set({ ping: Math.round(data.last_ping || data.average_ping || 0) })
    else if (evt === 'VOICE_CHANNEL_SELECT') enter(data.channel_id, true).catch(e => console.error('discord:', e.message))
    else if (STATES.includes(evt)) { if (evt === 'VOICE_STATE_DELETE') talking.delete(data.user.id); refresh() }
    else if (!c) return
    else if (evt === 'SPEAKING_START') { talking.add(data.user_id); tell() }
    else if (evt === 'SPEAKING_STOP') { talking.delete(data.user_id); tell() }
  }

  async function token(body) {
    const r = await fetch(API + '/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: app, ...body }), signal: AbortSignal.timeout(10000) })
    if (!r.ok) { const e = new Error('sign-in ' + r.status); e.refused = r.status < 500; throw e }
    const t = await r.json(); keep({ app, access: t.access_token, refresh: t.refresh_token, until: Date.now() + t.expires_in * 1000 }); return t.access_token
  }
  async function signIn() {
    let { access, refresh, until, app: whose } = kept()
    if (whose !== app || !access) return set({ state: 'link' })
    try {
      if (Date.now() > until - 864e5) access = await token({ grant_type: 'refresh_token', refresh_token: refresh })
      await begin(access)
    } catch (e) { console.error('discord:', e.message); if (e.refused || pipe) { keep({ access: '' }); set({ state: 'link' }) } }
  }
  async function begin(access) {
    const { user } = await ask('AUTHENTICATE', { access_token: access })
    now.me = user.id; now.self = { id: user.id, name: user.global_name || user.username, face: user.avatar || '' }; guilds = new Map((await ask('GET_GUILDS')).guilds.map(g => [g.id, g.name]))
    settings(await ask('GET_VOICE_SETTINGS'))
    for (const e of ['VOICE_SETTINGS_UPDATE', 'VOICE_CHANNEL_SELECT', 'VOICE_CONNECTION_STATUS']) await ask('SUBSCRIBE', {}, e)
    now.more = kept().more || ''; now.camera = now.share = false
    if (now.more === 'yes') for (const e of ['VIDEO_STATE_UPDATE', 'SCREENSHARE_STATE_UPDATE']) await ask('SUBSCRIBE', {}, e).catch(x => console.error('discord:', x.message))
    set({ state: 'on' }); const c = await ask('GET_SELECTED_VOICE_CHANNEL'); if (c) await enter(c.id); else await rooms()
  }
  // Discord asks you on the computer. The answer is a code that only the one who asked can use.
  // The camera and the screen need a wider yes. Without it, everything else works as before.
  // Discord only takes the question on a line where nobody has signed in yet, so someone who is signed in gets a new line first.
  let wider = false
  async function link() {
    if (now.state === 'on') { wider = true; next = 0; set({ state: 'asking' }); return pipe.destroy() }
    if (now.state !== 'link' && !wider) return
    const again = wider; wider = false; set({ state: 'asking' })
    try {
      const proof = randomBytes(48).toString('base64url'), yes = scopes => ask('AUTHORIZE', { client_id: app, scopes, code_challenge: createHash('sha256').update(proof).digest('base64url'), code_challenge_method: 'S256' }, undefined, 120000)
      let more = 'yes', got; try { got = await yes([...SCOPES, ...MORE]) } catch (e) { if (!/scope/i.test(e.message)) throw e; more = 'no'; keep({ more }); if (again) throw e; got = await yes(SCOPES) }
      const access = await token({ grant_type: 'authorization_code', code: got.code, code_verifier: proof, redirect_uri: BACK }); keep({ more }); await begin(access)
    } catch (e) { no(e); if (again && pipe) signIn(); else if (pipe) set({ state: 'link' }) }
  }
  // Why the last thing did not work. It stays in the file, since nobody sees what the server says.
  let calm
  const no = e => { console.error('discord:', e.message); keep({ wrong: new Date().toLocaleTimeString('sv') + ' ' + e.message }); set({ wrong: e.message }); clearTimeout(calm); calm = setTimeout(() => set({ wrong: '' }), 7000) }

  function open(i = 0) {
    trying = true
    const s = net.connect(PIPE + i); let got = Buffer.alloc(0), ready = false
    s.on('connect', () => s.write(frame(0, { v: 1, client_id: app })))
    s.on('error', () => {})
    s.on('close', () => {
      if (pipe === s || ready) { pipe = null; for (const w of waits.values()) w({ evt: 'ERROR', data: { message: 'Discord closed' } }); waits.clear(); talking = new Set(); followed.clear(); turn++; trying = false; began.seen = Date.now(); if (now.call && !wider) setTimeout(() => { if (!now.call) { gone(); set({ back: false }) } }, 12000); return set({ state: wider ? 'asking' : 'closed', call: null }) }
      if (i < 9) return open(i + 1)
      trying = false; wider = false; if (now.state !== 'none') set({ state: 'closed', call: null })
    })
    s.on('data', d => {
      got = Buffer.concat([got, d])
      while (got.length >= 8) {
        const op = got.readUInt32LE(0), size = got.readUInt32LE(4); if (got.length < 8 + size) break
        let m = {}; try { m = JSON.parse(got.subarray(8, 8 + size)) } catch {} got = got.subarray(8 + size)
        if (op === 3) s.write(frame(4, m))
        else if (op === 2) { console.error('discord:', m.message || 'closed'); s.destroy() }
        else if (op === 1 && m.evt === 'READY') { ready = true; pipe = s; trying = false; wider ? link() : signIn() }
        else if (op === 1 && m.nonce && waits.has(m.nonce)) { const w = waits.get(m.nonce); waits.delete(m.nonce); w(m) }
        else if (op === 1 && m.cmd === 'DISPATCH') heard(m)
      }
    })
  }
  // What was changed for others is forgotten when the line is closed, so it stays open for as long as Discord does.
  let next = 0
  setInterval(() => {
    const want = String(id() || '').trim()
    if (want !== app) { app = want; pipe?.destroy(); now.state = app ? 'closed' : 'none'; next = 0; tell() }
    if (app && !pipe && !trying && Date.now() > next && (watching.size || kept().access)) { next = Date.now() + 8000; open() }
  }, 1000)
  setInterval(() => { if (watching.size && now.state === 'on') refresh() }, 2000)
  setInterval(() => { for (const r of watching) r.write(':\n\n') }, 20000)

  // Discord's own command can only share a program: the game it sees, or what you pick. The whole of screen 1 is pressed in its window instead.
  let sharing = false
  function screen() {
    if (sharing) return
    sharing = true
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'share.ps1'), '-Name', process.env.DISCORD_WINDOW || 'Discord'], { windowsHide: true, timeout: 30000 }, e => {
      sharing = false
      if (e?.code === 2) ask('TOGGLE_SCREENSHARE', {}, undefined, 60000).catch(no); else if (e) no(new Error('share.ps1 ' + e.code))
    })
  }

  return {
    stay() { set({ back: false }) },
    watch(res) { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); said = ''; watching.add(res); tell(); res.on('close', () => watching.delete(res)); res.on('error', () => {}) },
    async press(what, who, level) {
      if (what === 'link') return link()
      if (now.state !== 'on') return
      if (what === 'mute') return settings(await ask('SET_VOICE_SETTINGS', now.deaf ? { mute: false, deaf: false } : { mute: !now.mute }))
      if (what === 'deaf') return settings(await ask('SET_VOICE_SETTINGS', { deaf: !now.deaf }))
      if (what === 'noise') return settings(await ask('SET_VOICE_SETTINGS', { noise_suppression: !now.noise }))
      if (what === 'share' && now.more === 'yes' && !now.share) return screen()
      if (what === 'camera' || what === 'share') return now.more === 'yes' ? ask(what === 'camera' ? 'TOGGLE_VIDEO' : 'TOGGLE_SCREENSHARE', {}, undefined, 60000).catch(no) : now.more ? undefined : link()
      if (what === 'mic' && /^(\d\d?|100)$/.test(who)) return settings(await ask('SET_VOICE_SETTINGS', { input: { volume: Number(who) } }))
      if (what === 'leave') out = Date.now() + 3000
      if (what === 'leave') return ask('SELECT_VOICE_CHANNEL', { channel_id: null })
      if (what === 'join' && now.rooms.some(r => r.id === who)) return ask('SELECT_VOICE_CHANNEL', { channel_id: who, force: true })
      const p = now.call?.people.find(p => p.id === who && p.id !== now.me); if (!p) return
      const change = what === 'quiet' ? { mute: !p.quiet } : what === 'volume' && /^(\d|[1-9]\d|1\d\d|200)$/.test(level) ? { volume: Number(level) } : null; if (!change) return
      const r = await ask('SET_USER_VOICE_SETTINGS', { user_id: who, ...change })
      set({ call: { ...now.call, people: now.call.people.map(x => x.id === who ? { ...x, volume: Math.round(r?.volume ?? change.volume ?? x.volume), quiet: r?.mute ?? change.mute ?? x.quiet } : x) } })
    },
    // Faces come through here, so the page may draw them as dots.
    async face(who, hash) {
      const r = await fetch(hash ? `${CDN}/avatars/${who}/${hash}.png?size=256` : `${CDN}/embed/avatars/${Number(BigInt(who) >> 22n) % 6}.png`, { signal: AbortSignal.timeout(8000) })
      if (!r.ok) throw new Error('face ' + r.status); return Buffer.from(await r.arrayBuffer())
    },
  }
}
