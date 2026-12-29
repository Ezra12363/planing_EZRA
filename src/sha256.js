// SHA-256 synchrone : empreinte imprimée sous « Sign: » sur le ticket et la facture
const K = []
const H0 = []
for (let n = 2; K.length < 64; n++) {
  let prime = true
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break }
  if (!prime) continue
  const frac = (x) => ((x - Math.floor(x)) * 0x100000000) >>> 0
  if (H0.length < 8) H0.push(frac(Math.sqrt(n)))
  K.push(frac(Math.cbrt(n)))
}
const rot = (x, n) => (x >>> n) | (x << (32 - n))

export function sha256(text) {
  const bytes = new TextEncoder().encode(text)
  const len = (((bytes.length + 8) >> 6) + 1) * 64
  const buf = new Uint8Array(len)
  buf.set(bytes)
  buf[bytes.length] = 0x80
  const view = new DataView(buf.buffer)
  view.setUint32(len - 4, (bytes.length * 8) >>> 0)
  view.setUint32(len - 8, Math.floor(bytes.length / 0x20000000))
  const h = H0.slice(), w = new Array(64)
  for (let off = 0; off < len; off += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getUint32(off + i * 4)
      else {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)
        const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10)
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
      }
    }
    let [a, b, c, d, e, f, g, k] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    ;[a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] = (h[i] + v) >>> 0 })
  }
  return h.map((v) => v.toString(16).padStart(8, '0')).join('').toUpperCase()
}
