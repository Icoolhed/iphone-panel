// What you do on your PlayStation, read from Sony's own app service. Sony has not published it, so it can stop working.
// The calls are the ones the psn-api library makes (github.com/achievements-app/psn-api, MIT).
// psn-login.mjs signs in once. Only the token it gets is kept, outside this folder.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const FILE = path.join(os.homedir(), '.secrets', 'psn.json')
const AUTH = 'https://ca.account.sony.com/api/authz/v3/oauth', API = 'https://m.np.playstation.com/api'
// The id of Sony's phone app. Everyone who reads this service uses it, so it is not a secret of yours.
const APP = 'MDk1MTUxNTktNzIzNy00MzcwLTliNDAtMzgwNmU2N2MwODkxOnVjUGprYTV0bnRCMktxc1A='

export async function tokens(grant, ask = fetch) {
  const r = await ask(AUTH + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + APP },
    body: new URLSearchParams({ token_format: 'jwt', ...grant }).toString(), signal: AbortSignal.timeout(15000) })
  const t = await r.json()
  if (!t.access_token) throw Object.assign(new Error('PlayStation did not accept the sign-in'), { out: r.status === 400 || r.status === 401 })
  return t
}

export const keep = (t, file = FILE) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify({ refresh: t.refresh_token, until: Date.now() + t.refresh_token_expires_in * 1000 }), { mode: 0o600 })
}

const hours = d => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(d || ''); return m ? Number(m[1] || 0) + Number(m[2] || 0) / 60 : null }
const picture = url => !/^https:\/\//.test(url || '') ? '' : url.startsWith('https://image.api.playstation.com/') && !url.includes('?') ? url + '?w=440' : url
const count = c => c ? c.bronze + c.silver + c.gold + c.platinum : 0

export default function reader({ file = FILE, ask = fetch } = {}) {
  let access = '', until = 0, me = '', slow = {}, next = 0, seen = 0
  return async function read() {
    let saved
    try { saved = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) } catch { return { signedIn: false } }
    // A new sign-in starts over.
    const at = fs.statSync(file).mtimeMs
    if (at !== seen) { seen = at; access = ''; me = ''; next = 0; slow = {} }
    if (Date.now() > until || !access) {
      try {
        const t = await tokens({ grant_type: 'refresh_token', refresh_token: saved.refresh, scope: 'psn:mobile.v2.core psn:clientapp' }, ask)
        access = t.access_token; until = Date.now() + (t.expires_in - 60) * 1000
      } catch (e) { if (e.out) return { signedIn: false }; throw e }
    }
    const get = async url => {
      const r = await ask(API + url, { headers: { Authorization: 'Bearer ' + access, 'Accept-Language': 'en-US' }, signal: AbortSignal.timeout(15000) })
      if (r.status === 401) access = ''
      if (!r.ok) throw new Error(`PlayStation answered ${r.status} for ${url.split('?')[0]}`)
      return r.json()
    }
    // Trophies and hours change slowly. They are asked for every five minutes.
    if (Date.now() > next) {
      const [sum, played, titles] = await Promise.all([get('/trophy/v1/users/me/trophySummary'), get('/gamelist/v2/users/me/titles?limit=1'), get('/trophy/v1/users/me/trophyTitles?limit=1')])
      me = sum.accountId; next = Date.now() + 300000
      const last = played.titles?.[0], set = titles.trophyTitles?.[0]
      slow = {
        level: Number(sum.trophyLevel), progress: sum.progress, trophies: count(sum.earnedTrophies), platinum: sum.earnedTrophies?.platinum ?? 0,
        last: last && { name: last.localizedName || last.name, icon: picture(last.localizedImageUrl || last.imageUrl), hours: hours(last.playDuration), when: last.lastPlayedDateTime },
        set: set && { name: set.trophyTitleName, progress: set.progress, earned: count(set.earnedTrophies), of: count(set.definedTrophies) },
      }
    }
    // Who is playing what is asked every time. An account that hides it still gets the rest.
    let now = {}
    try { now = (await get(`/userProfile/v1/internal/users/${me}/basicPresences?type=primary`)).basicPresence || {} } catch {}
    const game = now.gameTitleInfoList?.[0]
    return { signedIn: true, ...slow, online: (now.primaryPlatformInfo?.onlineStatus || now.onlineStatus) === 'online',
      playing: game ? { name: game.titleName, icon: picture(game.conceptIconUrl || game.npTitleIconUrl) } : null }
  }
}
