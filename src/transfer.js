// Transfert d'un ticket (entier ou par article) vers un autre ticket, une table, une chambre, un box ou une salle
import { settle, bookingAmt, lineTTC } from './data.js'

const isNote = (l) => l.pid === 'xfer'                     // ligne témoin « Transféré vers … »
export const movable = (b) => b.lines.map((l, i) => ({ l, i })).filter((x) => !isNote(x.l))
export const tkLabel = (n) => 'TK ' + String(n).padStart(6, '0')

// quantités choisies { index: qté } -> [lignes qui partent, lignes qui restent]
export function splitLines(lines, sel) {
  const moved = [], kept = []
  const free = ({ sh, ...l }) => l   // le partage entre clients ne suit pas l'article transféré
  lines.forEach((l, i) => {
    const q = Math.min(sel[i] || 0, l.qty)
    if (isNote(l) || q <= 0) return kept.push(l)
    if (q >= l.qty) return moved.push(free({ ...l, main: false }))
    moved.push(free({ ...l, qty: q, main: false }))
    kept.push({ ...l, qty: Math.round((l.qty - q) * 100) / 100, main: false })
  })
  return [moved, kept]
}
export const movedAmt = (lines, sel) => splitLines(lines, sel)[0].reduce((a, l) => a + lineTTC(l), 0)

// rend explicites les paiements (un ticket « payé » sans détail ne doit pas changer de montant tout seul)
const freeze = (b) => ({ ...b, pays: settle(b, bookingAmt(b)).pays })
const status = (b) => {
  const reste = settle(b, bookingAmt(b)).reste
  return { ...b, pay: b.pays[0]?.m || null, st: reste && b.st === 'pay' ? 'res' : b.st }
}

// dest = { id } (ticket existant) ou { table, cl } (emplacement sans ticket)
export function transfer(db, srcId, sel, dest, ctx) {
  const all = [...db.bks, ...(db.sales || [])]
  const found = all.find((x) => x.id === srcId)
  if (!found || found.fct) return { err: 'Ticket introuvable ou déjà facturé.' }
  const src = freeze(found)
  const [moved, kept] = splitLines(src.lines, sel)
  if (!moved.length) return { err: 'Choisissez au moins un article.' }
  const whole = !kept.some((l) => !isNote(l))
  let tk = Math.max(db.counters.tk || 0, ...all.map((x) => +x.tk || 0))
  const counters = { ...db.counters }
  const nextTk = () => { counters.tk = ++tk; return tk }

  const target = dest.id ? all.find((x) => x.id === dest.id) : null
  if (dest.id && (!target || target.fct || target.avoir || target.id === srcId)) return { err: 'Ticket de destination non disponible.' }
  if (!target && !dest.table) return { err: 'Choisissez une destination.' }

  if (!whole) {
    const s = settle(src, bookingAmt(src))
    const paid = s.aco + s.arr + s.pays.reduce((a, p) => a + (+p.a || 0), 0)
    if (paid > bookingAmt({ lines: kept })) return { err: 'Les montants déjà versés dépassent le reste du ticket : transférez tout le ticket.' }
  }

  const changes = new Map()
  let added = null, destId = dest.id
  if (!target && whole) {
    // tout le ticket change simplement d'emplacement : il garde son numéro
    changes.set(src.id, { ...found, tk: found.tk || nextTk(), tkYear: found.tkYear || ctx.year, table: dest.table, cl: dest.cl || found.cl })
    destId = src.id
  } else {
    const srcNo = src.tk || nextTk()
    let to = target && freeze(target)
    if (to && !to.tk) to = { ...to, tk: nextTk(), tkYear: ctx.year }
    if (!to) {
      destId = 'x' + Date.now().toString(36)
      added = { id: destId, by: ctx.by, counter: true, date: ctx.today, sm: ctx.sm, cl: dest.cl || src.cl, table: dest.table, tk: nextTk(), tkYear: ctx.year,
        fct: null, pay: null, st: 'res', mode: src.mode || 'det', acomptes: [], arrhes: [], pays: [], lines: moved }
    } else {
      const next = { ...to, lines: [...to.lines.filter((l) => !isNote(l)), ...moved] }
      if (whole) for (const k of ['acomptes', 'arrhes', 'pays']) next[k] = [...(to[k] || []), ...(src[k] || []).map(({ who, ...p }) => p)]
      changes.set(to.id, status(next))
    }
    const destNo = added ? added.tk : to.tk
    let left = { ...src, tk: srcNo, tkYear: src.tkYear || ctx.year, lines: kept }
    if (whole) {
      left = { ...left, acomptes: [], arrhes: [], pays: [], pay: null, transTo: destNo,
        lines: [{ pid: 'xfer', code: 'XFER', label: 'Transféré vers ' + tkLabel(destNo), fam: '', tva: '', rate: 0, unit: 'u', qty: 1, pu: 0, disc: 0 }] }
      if (added) { added.acomptes = src.acomptes || []; added.arrhes = src.arrhes || []; added.pays = src.pays; added.pay = src.pays[0]?.m || null }
    }
    changes.set(src.id, whole ? left : status(left))
  }

  const apply = (l) => (l || []).map((x) => changes.get(x.id) || x)
  const out = { ...db, counters, bks: apply(db.bks), sales: [...apply(db.sales), ...(added ? [added] : [])] }
  // le séjour (chambre) suit son ticket, pour que le check-out facture le bon
  if (whole && db.pms && destId !== srcId) out.pms = { ...db.pms, resas: (db.pms.resas || []).map((r) => (r.sale === srcId ? { ...r, sale: destId } : r)) }
  return { db: out, amount: moved.reduce((a, l) => a + lineTTC(l), 0), no: changes.get(destId)?.tk || added?.tk }
}
