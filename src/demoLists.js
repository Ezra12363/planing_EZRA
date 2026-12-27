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

// exemple de multi-paiements : 50 % MVola, 35 % Visa, 20 % espèces dont 5 % rendus
const demoMulti = (db) => ({ ...db, sales: (db.sales || []).map((b) => {
  if (!String(b.id).startsWith('df') || b.pays?.length || b.pay !== 'cash' || +String(b.id).slice(12) % 3) return b
  const t = bookingAmt(b), mv = Math.round(t * 0.5), vs = Math.round(t * 0.35)
  return { ...b, pay: 'mvola', pays: [{ m: 'mvola', a: mv }, { m: 'visa', a: vs }, { m: 'cash', a: t - mv - vs + Math.round(t * 0.05) }] }
}) })

function demoExample(db, today) {
  const sales = db.sales || []
  const m = sales.find((x) => x.lines?.length)
  if (!m || sales.some((x) => x.id === 'dm' + today)) return db
  const fct = Math.max(db.counters?.fct || 0, ...[...db.bks, ...sales].map((b) => +b.fct || 0)) + 1
  const b = { ...m, id: 'dm' + today, table: '', date: today, sm: 720, tk: null, fct, fctYear: +today.slice(0, 4), avoir: false, st: 'pay', pay: 'mvola', acomptes: [], arrhes: [],
    lines: [{ ...m.lines[0], qty: 1, pu: 100000, disc: 0 }], pays: [{ d: today, m: 'mvola', a: 50000 }, { d: today, m: 'visa', a: 35000 }, { d: today, m: 'cash', a: 20000 }] }
  return { ...db, sales: [...sales, b], counters: { ...db.counters, fct } }
}

// prestation coiffure citée dans le planning SPA
const withHair = (db) => (db.catalog.some((p) => p.id === 'coiff1') ? db : { ...db, catalog: [...db.catalog, { id: 'coiff1', code: 'SRV-COIF', label: 'Coupe et Brushing', fam: 'SOINS', unit: 'u', prices: (db.levels || [0, 0, 0]).map(() => 100000) }] })

export function withLists(source, today) {
  source = withHair(source)
  const db = demoMulti(demoExample(demoTables(demoInvoices(source, today), today), today))
  const used = new Set()
  let tk = Math.max(db.counters?.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0))
  const num = (b) => {
    const k = b.tkYear + ':' + b.tk
    if (b.tk && !used.has(k)) { used.add(k); return b }
    tk += 1
    return { ...b, tk, tkYear: +b.date.slice(0, 4) }
  }
  const who = (b, i) => (b.by ? b : { ...b, by: ['ZEBUTECH', 'Responsable Client', 'Employé'][i % 3] })
  const bks = db.bks.map(num).map(who), sales = (db.sales || []).map(num).map(who)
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
