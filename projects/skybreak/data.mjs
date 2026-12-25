// Skybreak already keeps its steps and pictures for its status page, so they are read from there.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const dash = path.join(os.homedir(), 'GitHub', 'skybreak', '.superpowers', 'dash')
const STATE = { klart: 'done', nu: 'now', kvar: 'left' }

export default () => {
  const d = JSON.parse(fs.readFileSync(path.join(dash, 'status.json'), 'utf8'))
  return {
    steps: d.steg.map(([text, state, note]) => ({ text, note, state: STATE[state] || 'left' })),
    pictures: Object.fromEntries(d.media.filter(m => m[2]).slice(0, 6).map((m, i) => [i, { file: path.join(dash, m[2]), text: m[3] }])),
  }
}
