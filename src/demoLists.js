// Données de démonstration : n° de ticket uniques, quelques clients sociétés
import { addDays, bookingAmt } from './data'
const ORG = [['Fondation', 'FONDATION HAUTE SAVOIE'], ['Entreprise', 'MADAGASCAR AIRLINES']]
// factures de démonstration sur les 7 derniers jours : soldées, partielles, impayées et un avoir
function demoInvoices(db, today) {
  const sales = db.sales || []
  const models = sales.filter((x) => x.lines?.length).slice(0, 12)
  if (!models.length || sales.some((x) => String(x.id).startsWith('df') && x.date >= addDays(today, -7))) return db
  const clients = db.clients.filter((c) => !c.counter)
  let fct = Math.max(db.counters?.fct || 0, ...[...db.bks, ...sales].map((b) => +b.fct || 0))
  const extra = models.map((m, i) => {
    const b = { ...m, id: 'df' + today + i, date: addDays(today, -(i % 6)), sm: 540 + i * 40, cl: clients[(i * 7) % clients.length]?.id || m.cl,
      tk: null, fct: ++fct, fctYear: +today.slice(0, 4), pay: 'cash', pays: [], st: 'pay', acomptes: [], arrhes: [], avoir: i === 7 }
    if (i % 3 === 0) return b
    return { ...b, pay: null, st: 'res', pays: i % 3 === 1 ? [{ m: 'cash', a: Math.round(bookingAmt(b) / 2) }] : [] }
  })
  return { ...db, sales: [...sales, ...extra], counters: { ...db.counters, fct } }
}

// plan de table : tickets ouverts (rouge) et réglés (vert) du jour, dans les 3 salles
const BUSY = ['02', '06', 'R3', 'BC2', 'C212', 'R214', 'BC218', 'VIP317']
const PAID = ['04', 'R2', 'C210', 'VIP316']
function demoTables(db, today) {
  const sales = db.sales || []
  const models = sales.filter((x) => x.lines?.length).slice(0, 12)
  if (!models.length || sales.some((x) => x.table && x.date === today)) return db
  let fct = Math.max(db.counters?.fct || 0, ...[...db.bks, ...sales].map((b) => +b.fct || 0))
  const extra = [...BUSY, ...PAID].map((table, i) => {
    const paid = i >= BUSY.length
    return { ...models[i % models.length], id: 'dt' + today + table, table, date: today, sm: 690 + i * 10, tk: null, avoir: false, acomptes: [], arrhes: [], pays: [],
      fct: paid ? ++fct : null, fctYear: paid ? +today.slice(0, 4) : null, pay: paid ? 'cash' : null, st: paid ? 'pay' : 'res' }
  })
  return { ...db, sales: [...sales, ...extra], counters: { ...db.counters, fct } }
}

export function withLists(source, today) {
  const db = demoTables(demoInvoices(source, today), today)
  const used = new Set()
  let tk = Math.max(db.counters?.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0))
  const num = (b) => {
    const k = b.tkYear + ':' + b.tk
    if (b.tk && !used.has(k)) { used.add(k); return b }
    tk += 1
    return { ...b, tk, tkYear: +b.date.slice(0, 4) }
  }
  const bks = db.bks.map(num), sales = (db.sales || []).map(num)
  let n = 0
  const clients = db.clients.some((c) => c.kind !== undefined) ? db.clients : db.clients.map((c, i) => {
    if (c.counter || i % 7 !== 2 || n > 3) return c
    const [kind, company] = ORG[n++ % 2]
    return { ...c, kind, company }
  })
  // portraits de démonstration (randomuser.me), uniquement pour les fiches de démo
  const photos = clients.map((c, i) => (c.photo || c.counter || !/@example\.com$/.test(c.email || '') ? c
    : { ...c, photo: `https://randomuser.me/api/portraits/${c.sex === 'F' ? 'women' : 'men'}/${(i * 7) % 99}.jpg` }))
  return { ...db, bks, sales, clients: photos, counters: { ...db.counters, tk } }
}
