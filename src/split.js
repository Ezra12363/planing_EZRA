// Partage d'un ticket entre plusieurs clients (parts égales ou par article)
// b.split = { n, mode: 'eq' | 'art', names: [] } · ligne.sh = [n° des personnes qui partagent l'article]
// paiement d'une personne : b.pays[] = { d, m, a, who }
import { settle, totals, lineTTC, lineSplit } from './data.js'

// répartit un montant entier selon des poids, sans perdre ni créer un seul Ariary
export function allocate(total, weights, start = 0) {
  const n = weights.length
  if (!n) return []
  const sum = weights.reduce((a, w) => a + w, 0)
  const w = sum ? weights : weights.map(() => 1)
  const s = sum || n
  const raw = w.map((x) => (total * x) / s)
  const out = raw.map(Math.floor)
  const order = raw.map((x, i) => ({ i, f: x - out[i] }))
    .sort((a, b) => b.f - a.f || ((a.i - start + n) % n) - ((b.i - start + n) % n))
  for (let k = 0, rest = total - out.reduce((a, x) => a + x, 0); k < rest; k++) out[order[k % n].i] += 1
  return out
}

export const personName = (split, i) => (split?.names?.[i] || '').trim() || 'Client ' + (i + 1)
export const sharersOf = (l, n) => {
  const s = (l.sh || []).filter((i) => i < n)
  return s.length ? s : Array.from({ length: n }, (_, i) => i)   // rien de coché = partagé entre tous
}

export function splitShares(b, split = b.split) {
  const n = Math.max(1, split?.n || 1)
  const byArt = split?.mode === 'art'
  const ttc = totals(b.lines).ttc
  const st = settle(b, ttc)
  const persons = Array.from({ length: n }, (_, i) => ({ i, name: personName(split, i), gross: 0, items: [], rates: {} }))

  b.lines.forEach((l, li) => {
    const amt = lineTTC(l)
    const who = byArt ? sharersOf(l, n) : persons.map((p) => p.i)
    const parts = allocate(amt, who.map(() => 1), li % who.length)
    const tax = lineSplit(l)
    who.forEach((pi, k) => {
      const p = persons[pi]
      p.items.push({ l, amount: parts[k], of: who.length })
      p.gross += parts[k]
      tax.forEach((x) => { p.rates[x.rate] = (p.rates[x.rate] || 0) + (amt ? (x.ttc * parts[k]) / amt : 0) })
    })
  })
  if (!byArt) allocate(ttc, persons.map(() => 1)).forEach((v, i) => { persons[i].gross = v })

  // acomptes et arrhes déjà versés : déduits au prorata
  const shares = allocate(st.net, persons.map((p) => p.gross))
  persons.forEach((p, i) => {
    p.share = shares[i]
    p.pays = st.pays.filter((x) => x.who === i)
    p.paid = p.pays.reduce((a, x) => a + (+x.a || 0), 0)
    p.reste = Math.min(st.reste, Math.max(0, p.share - p.paid))
    const keys = Object.keys(p.rates)
    const vals = allocate(p.gross, keys.map((k) => p.rates[k]))
    p.tax = keys.map((k, j) => ({ rate: +k, ttc: vals[j] }))
  })
  const other = st.pays.filter((x) => x.who == null || x.who >= n).reduce((a, x) => a + (+x.a || 0), 0)
  return { n, ttc, net: st.net, reste: st.reste, persons, other }
}
