// The files are looked at many times a second. Asking when one was changed is quick, opening it is not, so what has been read is kept until the file changes.
import fs from 'node:fs'
const kept = new Map()
export function readText(file) {
  const { mtimeMs, size, ino } = fs.statSync(file), now = `${mtimeMs} ${size} ${ino}`, was = kept.get(file); if (was?.now === now) return was.text
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); if (size < 1e6) kept.set(file, { now, text }); return text
}
