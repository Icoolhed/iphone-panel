// The channels in SteelSeries Sonar. GG tells where Sonar listens, and that changes each time it starts. Everything stays on this computer.
import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'

export const CHANNELS = ['master', 'game', 'chatRender', 'media', 'aux', 'chatCapture']
const PROPS = 'C:/ProgramData/SteelSeries/SteelSeries Engine 3/coreProps.json'
let where = ''

function ask(url, method = 'GET', body = '') {
  const { protocol, hostname } = new URL(url)
  if (hostname !== '127.0.0.1') return Promise.reject(new Error('Sonar is not on this computer'))
  // GG signs its own certificate, which is fine since nothing leaves the computer.
  return new Promise((done, fail) => {
    const r = (protocol === 'https:' ? https : http).request(url, { method, timeout: 1500, rejectUnauthorized: false, headers: { 'Content-Length': Buffer.byteLength(body), ...body && { 'Content-Type': 'application/json' } } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', d => { text += d }); res.on('error', fail)
      res.on('end', () => { if (res.statusCode !== 200) return fail(new Error('Sonar answered ' + res.statusCode)); try { done(JSON.parse(text)) } catch (e) { fail(e) } })
    })
    r.on('timeout', () => r.destroy(new Error('Sonar did not answer'))); r.on('error', fail); r.end(body)
  })
}
async function call(what, method, body) {
  if (!where) {
    const { ggEncryptedAddress } = JSON.parse(fs.readFileSync(PROPS, 'utf8')), sonar = (await ask(`https://${ggEncryptedAddress}/subApps`)).subApps?.sonar
    if (!sonar?.isRunning || !sonar.metadata?.webServerAddress) throw new Error('Sonar is not running')
    where = sonar.metadata.webServerAddress
  }
  try { return await ask(where + what, method, body) } catch (e) { where = ''; throw e }
}
export async function levels() {
  const { masters, devices } = await call('/volumeSettings/classic')
  // The balance between game and chat, from -100 (only game) to 100 (only chat). Older versions of Sonar have it somewhere else, and then it is left out.
  const mix = await call('/v1/chatMix').catch(() => null)
  return { ...Object.fromEntries(CHANNELS.map(c => [c, c === 'master' ? masters.classic : devices[c]?.classic]).filter(([, v]) => v).map(([c, v]) => [c, { level: Math.round(v.volume * 100), muted: v.muted }])), ...mix?.state === 'enabled' && { chatMix: { level: Math.round(mix.balance * 100) } } }
}
// Sonar scales the other channels with the master, and at 0 it forgets how they differed. So the master stops at 1, and muting makes it silent.
export const setLevel = (channel, level) => call(`/volumeSettings/classic/${channel}/Volume/${Math.max(channel === 'master' ? 1 : 0, level) / 100}`, 'PUT')
export const setBalance = to => call(`/v1/chatMix?balance=${to / 100}`, 'PUT')
// Where the sound comes out. Sonar's own channels are left out: they are what it plays from, not to.
const OUT = ['game', 'chat', 'media', 'aux'], DEVICE = /^\{0\.0\.0\.0{8}\}\.\{[0-9a-f-]{36}\}$/i
export const outputs = async () => (await call('/audioDevices')).filter(d => d.dataFlow === 'render' && d.role === 'none').map(d => ({ id: d.id, name: d.friendlyName }))
export const output = async () => (await call('/classicRedirections')).find(r => r.id === 'game')?.deviceId.toLowerCase() || null
export async function setOutput(id) {
  if (!DEVICE.test(id)) throw new Error('not a device to play on')
  // All of them get their chance, even if one fails.
  const said = []
  for (const channel of OUT) said.push(await call(`/classicRedirections/${channel}/deviceId/${encodeURIComponent(id)}`, 'PUT').then(() => '', e => e.message))
  if (said.some(Boolean)) throw new Error('could not change where the sound goes: ' + said.find(Boolean))
}
// The sound of a channel. All have the bands of an equalizer. Game, media and aux have Sonar's own simple controls too.
// The master has none. Sonar keeps the original of a preset that comes with it, so its own window can always set one back.
const TONES = [['bass', 'Bass', 'bassBoostState'], ['voice', 'Voice', 'voiceClarityState'], ['treble', 'Treble', 'trebleBoostState']]
const chosen = async channel => { const c = (await call('/configs/selected')).find(c => c.virtualAudioDevice === channel); if (!c) throw new Error('no preset for ' + channel); return c }
const hertz = f => f < 1000 ? String(Math.round(f)) : String(Math.round(f / 100) / 10) + 'k'
// Chat and mic have no such controls in Sonar, only bands. There bass, voice and treble move the bands that carry them, all by as much, on top of
// the curve of the preset. That curve is remembered, so 0 always gives it back. Changed somewhere else, the new curve is the one to start from.
const CURVES = new URL('./curves.json', import.meta.url), PARTS = [['bass', 'Bass', 0, 300], ['voice', 'Voice', 300, 4500], ['treble', 'Treble', 4500, 1e6]]
let curves = {}; try { curves = JSON.parse(fs.readFileSync(CURVES, 'utf8')) } catch {}
const within = v => Math.max(-12, Math.min(12, v)), same = (a, b) => Math.abs(a - b) < .011
function parts(id, bands) {
  return PARTS.flatMap(([key, name, from, to]) => {
    const mine = bands.filter(b => b.hz >= from && b.hz < to); if (!mine.length) return []
    const kept = curves[id]?.[key], fits = kept && mine.length === Object.keys(kept.base).length && mine.every(b => b.key in kept.base && same(within(kept.base[b.key] + kept.value), b.value))
    const base = fits ? kept.base : Object.fromEntries(mine.map(b => [b.key, b.value])), now = fits ? kept.value : 0
    const keep = (base, value) => { curves[id] = { ...curves[id], [key]: { base, value } } }
    for (const b of mine) { const set = b.set; b.set = v => { set(v); if (now) keep({ ...curves[id][key].base, [b.key]: v - now }, now) } }
    return [{ key, name, min: -12, max: 12, value: now, set: v => { for (const b of mine) b.put(within(base[b.key] + v)); keep(base, v) } }]
  })
}
function controls({ id, data }) {
  const simple = TONES.filter(([, , at]) => data[at]).map(([key, name, at]) => ({ key, name, min: -12, max: 12, value: data[at].value, set: v => { data[at].value = v } }))
  const bands = []; for (const [key, f] of Object.entries(data.parametricEQ || {}).filter(([k, f]) => /^filter\d+$/.test(k) && f.enabled).sort(([, a], [, b]) => a.frequency - b.frequency)) bands.push({ key, hz: f.frequency, put: v => { f.gain = v }, band: true, name: hertz(f.frequency), min: -12, max: 12, value: f.gain, set: v => { f.gain = v } })
  if (typeof data.generalGain === 'number') simple.push({ key: 'boost', name: 'Boost', min: 0, max: 12, value: data.generalGain, set: v => { data.generalGain = v } })
  if (!simple.length) simple.push(...parts(id, bands))
  return { simple, bands }
}
export async function eq(channel) {
  const c = await chosen(channel), { simple, bands } = controls(c), plain = all => all.map(({ set, put, hz, ...one }) => ({ ...one, value: Math.round(one.value * 10) / 10 }))
  return { id: c.id, simple: plain(simple), bands: plain(bands) }
}
// Each headphone has a profile of its own: how loud every channel is, the chat mix, and which preset the channels have and how it is set.
// What the one you leave has is kept until you come back. One that has not been used before starts with the sound that is there. The microphone is left alone.
const EARS = new URL('./ears.json', import.meta.url), HEARD = ['game', 'chatRender', 'media', 'aux']
async function profile() {
  const now = await levels(), configs = {}
  for (const c of await call('/configs/selected')) if (HEARD.includes(c.virtualAudioDevice)) configs[c.virtualAudioDevice] = { id: c.id, data: c.data, ...curves[c.id] && { curve: curves[c.id] } }
  return { volumes: Object.fromEntries(['master', ...HEARD].filter(c => now[c]).map(c => [c, now[c].level])), mix: now.chatMix?.level, configs }
}
export async function wearOther(from, to) {
  let ears = {}; try { ears = JSON.parse(fs.readFileSync(EARS, 'utf8')) } catch {}
  const now = await profile(), next = ears[to] || {}, volumes = next.volumes || {}, own = HEARD.filter(c => c in volumes && c in now.volumes)
  // What is to be lower gets lower first, so nothing is too loud in the ears for a moment. If the output cannot be changed, all is as before.
  const lower = own.filter(c => volumes[c] < now.volumes[c])
  try { for (const c of lower) await setLevel(c, volumes[c]); await setOutput(to) } catch (e) { for (const c of lower) await setLevel(c, now.volumes[c]).catch(() => {}); throw e }
  if (from) { ears[from] = now; fs.writeFileSync(EARS, JSON.stringify(ears)) }
  // Each part gets its chance, even if one of them fails.
  const bad = [], go = f => f().catch(e => bad.push(e.message)), all = next.configs ? await call('/configs').catch(() => []) : []
  for (const channel of HEARD) {
    const mine = next.configs?.[channel], c = mine && all.find(c => c.id === mine.id && c.virtualAudioDevice === channel); if (!c) continue
    if (mine.curve) curves[c.id] = mine.curve
    if (JSON.stringify(c.data) !== JSON.stringify(mine.data)) await go(() => call('/configs', 'PUT', JSON.stringify({ ...c, data: mine.data })))
    if (c.id !== now.configs[channel]?.id) await go(() => choose(c.id))
  }
  if (Object.keys(curves).length) fs.writeFile(CURVES, JSON.stringify(curves), () => {})
  // The master moves the others with it, so it goes first.
  if ('master' in volumes && volumes.master !== now.volumes.master) { await go(() => setLevel('master', volumes.master)); for (const c of own) await go(() => setLevel(c, volumes[c])) } else for (const c of own) if (volumes[c] > now.volumes[c]) await go(() => setLevel(c, volumes[c]))
  if (typeof next.mix === 'number' && next.mix !== now.mix) await go(() => setBalance(next.mix))
  if (bad.length) throw new Error('not all of the profile could be set: ' + bad[0])
}
// The presets of a channel: the favourites as they stand in Sonar, then your own, then the ones that come with it.
export const presets = async channel => (await call('/configs')).filter(c => c.virtualAudioDevice === channel)
  .sort((a, b) => b.isFavorite - a.isFavorite || (a.isFavorite ? a.favoritePosition - b.favoritePosition : a.isPreset - b.isPreset || a.name.localeCompare(b.name)))
  .map(c => ({ id: c.id, name: c.name, star: !!c.isFavorite }))
export const choose = id => call(`/configs/${id}/select`, 'PUT')
// Several at once, so a pull never has to wait for one call for each step. The rest of the preset goes back as it was.
export async function setEq(channel, wanted) {
  const c = await chosen(channel); let any = false
  for (const one of Object.values(controls(c)).flat()) if (one.key in wanted) { one.set(Math.max(one.min, Math.min(one.max, wanted[one.key]))); any = true }
  if (!any) return
  await call('/configs', 'PUT', JSON.stringify(c))
  if (curves[c.id]) fs.writeFile(CURVES, JSON.stringify(curves), () => {})
}
export const setMuted = (channel, muted) => call(`/volumeSettings/classic/${channel}/Mute/${muted}`, 'PUT')
