// Makes a QR code of a text: bytes, the lowest error correction, up to version 20. Gives rows of true and false.
const ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8]
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285 }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0
const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36 } return Math.floor(n / 8) }
function rest(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const next = [...g, 0]; g.forEach((c, j) => { next[j + 1] ^= mul(c, EXP[i]) }); g = next }
  const r = [...data, ...Array(n).fill(0)]
  for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) g.forEach((x, j) => { r[i + j] ^= mul(x, c) }) }
  return r.slice(data.length)
}
export default function qr(text) {
  const bytes = [...new TextEncoder().encode(text)]; let v = 1
  while (v <= 20 && bytes.length + (v < 10 ? 2 : 3) > raw(v) - ECC[v] * BLOCKS[v]) v++
  if (v > 20) return null
  const room = raw(v) - ECC[v] * BLOCKS[v], bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1) }
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8)
  put(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0)
  const all = []; for (let i = 0; i < bits.length; i += 8) all.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let p = 236; all.length < room; p ^= 253) all.push(p)
  const B = BLOCKS[v], short = Math.floor(room / B), long = room % B, parts = []; for (let i = 0, k = 0; i < B; i++) { const n = short + (i >= B - long); parts.push(all.slice(k, k += n)) }
  const ecc = parts.map(p => rest(p, ECC[v])), out = []
  for (let i = 0; i <= short; i++) for (const p of parts) if (i < p.length) out.push(p[i])
  for (let i = 0; i < ECC[v]; i++) for (const e of ecc) out.push(e[i])

  const N = v * 4 + 17, m = Array.from({ length: N }, () => Array(N).fill(false)), held = m.map(r => r.slice()), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < N && y < N) { m[y][x] = !!on; held[y][x] = true } }
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0) }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4) }
  if (v > 1) {
    const n = Math.floor(v / 7) + 2, step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, at = [6]; for (let p = N - 7; at.length < n; p -= step) at.splice(1, 0, p)
    at.forEach((cx, i) => at.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1) }))
  }
  const format = mask => {
    const d = 1 << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537
    const f = (d << 10 | r) ^ 0x5412, b = i => f >> i & 1
    for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i))
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, b(i)); set(8, N - 8, 1)
  }
  format(0)
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, b = Math.floor(i / 3); set(a, b, f >> i & 1); set(b, a, f >> i & 1) } }
  let i = 0
  for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1) & 2 ? k : N - 1 - k; if (!held[y][x] && i < out.length * 8) { m[y][x] = !!(out[i >> 3] >> (7 - (i & 7)) & 1); i++ } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2]
  const turn = k => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!held[y][x] && MASK[k](x, y) === 0) m[y][x] = !m[y][x] }
  // Even ground and few long runs are easiest for a camera.
  const score = () => { let s = 0, dark = 0; for (const get of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < N; a++) for (let b = 1, n = 1; b < N; b++) { if (get(a, b) === get(a, b - 1)) { n++; if (n === 5) s += 3; else if (n > 5) s++ } else n = 1 } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3 } return s + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10 }
  let best = 0, least = Infinity; for (let k = 0; k < 8; k++) { turn(k); format(k); const s = score(); if (s < least) { least = s; best = k } turn(k) }
  turn(best); format(best); return m
}
