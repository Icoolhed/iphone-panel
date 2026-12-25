// Signs the panel in to your PlayStation account. Run it yourself: node psn-login.mjs
// What you paste is never shown, never saved and only sent to Sony.
import readline from 'node:readline'
import { Writable } from 'node:stream'
import { tokens, keep, FILE } from './psn.mjs'

console.log(`
1. Sign in on https://www.playstation.com in your browser.
2. Then open https://ca.account.sony.com/api/v1/ssocookie in the same browser.
3. Copy everything on that page, paste it here and press Enter. Nothing shows while you paste.
`)
let quiet = false
const out = new Writable({ write(chunk, _, done) { if (!quiet) process.stdout.write(chunk); done() } })
const rl = readline.createInterface({ input: process.stdin, output: out, terminal: true })
rl.question('Paste: ', async answer => {
  quiet = false; rl.close(); console.log()
  const code = /"npsso"\s*:\s*"([^"]+)"/.exec(answer)?.[1] || answer.trim()
  try {
    if (!/^[A-Za-z0-9]{60,70}$/.test(code)) throw new Error('That does not look like the text on the page. It has "npsso" and a long row of letters and numbers.')
    const redirect = 'com.scee.psxandroid.scecompcall://redirect'
    const r = await fetch('https://ca.account.sony.com/api/authz/v3/oauth/authorize?' + new URLSearchParams({ access_type: 'offline', client_id: '09515159-7237-4370-9b40-3806e67c0891', redirect_uri: redirect, response_type: 'code', scope: 'psn:mobile.v2.core psn:clientapp' }), { headers: { Cookie: 'npsso=' + code }, redirect: 'manual' })
    const granted = new URL(r.headers.get('location') || 'x:/').searchParams.get('code')
    if (!granted) throw new Error('Sony did not accept it. Sign in again and copy the page anew.')
    const t = await tokens({ grant_type: 'authorization_code', code: granted, redirect_uri: redirect })
    keep(t)
    console.log(`Signed in until about ${new Date(Date.now() + t.refresh_token_expires_in * 1000).toLocaleDateString('en-GB')}. Saved in ${FILE}`)
  } catch (e) { console.error(e.message); process.exitCode = 1 }
})
quiet = true
