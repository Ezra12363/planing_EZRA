// Pages du menu : dashboard mensuel, notes, factures, réservations, prévisionnel, CA, statistiques, maintenance
import { ar, tm, bookingAmt, COUNTER_ID } from '../data'

const day = (d) => d.split('-').reverse().join('/')
const sum = (l) => l.reduce((a, b) => a + bookingAmt(b), 0)
const group = (l, key) => l.reduce((m, x) => { const k = key(x); (m[k] = m[k] || []).push(x); return m }, {})

export const REPORTS = ['mois', 'notes', 'factures', 'resas', 'prev', 'carea', 'stats', 'maint']

// données de démonstration
const MAINT = [
  ['🛏️', 'Table de massage n°2', 'Vérifier les pieds réglables', 'À faire'],
  ['🕯️', 'Chauffe-pierres', 'Contrôle du thermostat', 'En cours'],
  ['🚿', 'Douche cabine 1', 'Remplacer le joint', 'Terminé'],
  ['🛵', 'Scooter de déplacement', 'Vidange', 'À faire'],
  ['❄️', 'Climatiseur accueil', 'Nettoyage des filtres', 'Terminé']
]

export default function Reports({ page, db, today, canCA, q = '' }) {
  const all = [...db.bks, ...(db.sales || [])]
  const name = (l, id) => (l.find((x) => x.id === id) || {}).name || '—'
  const cl = (b) => (b.cl === COUNTER_ID ? 'Comptoir' : name(db.clients, b.cl))
  const money = (v) => (canCA ? ar(v) : '—')
  const month = all.filter((b) => b.date.slice(0, 7) === today.slice(0, 7))
  const byDate = (l) => [...l].sort((a, b) => a.date.localeCompare(b.date) || a.sm - b.sm)
  const bkRow = (b) => [day(b.date), tm(b.sm), cl(b), name(db.th, b.th), b.lines.map((l) => l.label).join(', '), money(bookingAmt(b))]
  const BK = ['Date', 'Heure', 'Client', 'Thérapeute', 'Prestations', 'Montant']
  const perDay = (l) => Object.entries(group(byDate(l), (b) => b.date)).map(([d, x]) => [day(d), x.length, x.filter((b) => b.fct).length, money(sum(x)), money(sum(x.filter((b) => b.fct)))])
  const DAYS = ['Date', 'Opérations', 'Facturées', 'CA réalisé', 'CA facturé']
  const rank = (key) => Object.entries(group(month.flatMap((b) => b.lines.map((l) => ({ ...l, b }))), key))
    .map(([k, l]) => [k, l.reduce((a, x) => a + (+x.qty || 0), 0)]).sort((a, b) => b[1] - a[1])

  let title, head, rows, stats = []
  if (page === 'mois') {
    title = 'Dashboard mensuel'; head = DAYS; rows = perDay(month)
    stats = [['📅', 'Opérations du mois', month.length], ['💰', 'CA réalisé', money(sum(month))], ['🧾', 'CA facturé', money(sum(month.filter((b) => b.fct)))], ['👥', 'Clients servis', new Set(month.map((b) => b.cl)).size]]
  } else if (page === 'notes') {
    const l = byDate(all.filter((b) => !b.fct && b.date <= today))
    title = 'Notes en cours'; head = BK; rows = l.map(bkRow)
    stats = [['📝', 'Notes ouvertes', l.length], ['💰', 'Montant', money(sum(l))]]
  } else if (page === 'factures') {
    const l = byDate(all.filter((b) => b.fct))
    title = 'Factures en cours'; head = ['N° facture', ...BK]; rows = l.map((b) => [b.fct, ...bkRow(b)])
    stats = [['🧾', 'Factures', l.length], ['💰', 'Total', money(sum(l))]]
  } else if (page === 'resas') {
    title = 'Liste des réservations'; head = BK; rows = byDate(db.bks).reverse().map(bkRow)
    stats = [['🗓️', 'Réservations', db.bks.length]]
  } else if (page === 'prev') {
    const l = db.bks.filter((b) => b.date >= today)
    title = 'Prévisionnel des réservations'; head = DAYS; rows = perDay(l)
    stats = [['🔮', 'À venir', l.length], ['💰', 'CA prévu', money(sum(l))]]
  } else if (page === 'carea') {
    title = 'CA réalisé et facturé'; head = DAYS; rows = perDay(all).reverse()
    stats = [['💰', 'CA réalisé', money(sum(all))], ['🧾', 'CA facturé', money(sum(all.filter((b) => b.fct)))]]
  } else if (page === 'stats') {
    title = 'Statistiques diverses'; head = ['Prestation ou produit (mois en cours)', 'Quantité']; rows = rank((x) => x.label)
    const th = Object.entries(group(month.filter((b) => b.th), (b) => b.th)).sort((a, b) => b[1].length - a[1].length)[0]
    stats = [['🏆', 'Meilleure vente', rows[0] ? rows[0][0] : '—'], ['💆', 'Thérapeute la plus active', th ? name(db.th, th[0]) : '—']]
  } else {
    title = 'Maintenance'; head = ['', 'Équipement', 'Intervention', 'État']; rows = MAINT
    stats = [['🔧', 'En attente', MAINT.filter((m) => m[3] !== 'Terminé').length]]
  }
  const list = rows.filter((r) => r.join(' ').toLowerCase().includes(q.toLowerCase()))

  return (
    <main className="shop">
      <h2>{title}</h2>
      <div className="row">{stats.map(([i, k, v]) => <div className="card stat" key={k}><span style={{ fontSize: 28 }}>{i}</span><b>{v}</b><span>{k}</span></div>)}</div>
      <section className="card">
        <div className="scroll"><table className="grid">
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {list.slice(0, 200).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}
            {!list.length && <tr><td colSpan={head.length}>Aucune donnée.</td></tr>}
          </tbody>
        </table></div>
        {list.length > 200 && <small>200 premières lignes sur {list.length} : utilisez la recherche.</small>}
      </section>
    </main>
  )
}
