// The channels in SteelSeries Sonar. GG tells where Sonar listens, and that changes each time it starts. Everything stays on this computer.
import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'

export const CHANNELS = ['master', 'game', 'chatRender', 'media', 'aux', 'chatCapture']
const PROPS = 'C:/ProgramData/SteelSeries/SteelSeries Engine 3/coreProps.json'
let where = ''

function ask(url, method = 'GET') {
  const { protocol, hostname } = new URL(url)
  if (hostname !== '127.0.0.1') return Promise.reject(new Error('Sonar is not on this computer'))
  // GG signs its own certificate, which is fine since nothing leaves the computer.
  return new Promise((done, fail) => {
    const r = (protocol === 'https:' ? https : http).request(url, { method, timeout: 1500, rejectUnauthorized: false, headers: { 'Content-Length': 0 } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', d => { text += d }); res.on('error', fail)
      res.on('end', () => { if (res.statusCode !== 200) return fail(new Error('Sonar answered ' + res.statusCode)); try { done(JSON.parse(text)) } catch (e) { fail(e) } })
    })
    r.on('timeout', () => r.destroy(new Error('Sonar did not answer'))); r.on('error', fail); r.end()
  })
}
async function call(what, method) {
  if (!where) {
    const { ggEncryptedAddress } = JSON.parse(fs.readFileSync(PROPS, 'utf8')), sonar = (await ask(`https://${ggEncryptedAddress}/subApps`)).subApps?.sonar
    if (!sonar?.isRunning || !sonar.metadata?.webServerAddress) throw new Error('Sonar is not running')
    where = sonar.metadata.webServerAddress
  }
  try { return await ask(where + what, method) } catch (e) { where = ''; throw e }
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
export const setMuted = (channel, muted) => call(`/volumeSettings/classic/${channel}/Mute/${muted}`, 'PUT')
