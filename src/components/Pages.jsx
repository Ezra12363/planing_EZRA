// Fenêtres : Fichier clients, Thérapeutes, Paiements, Fidélité et primes
import Phone from './Phone'
import { useState } from 'react'
import { ar, tm, PAY, COUNTER_ID, bookingAmt, levelOf } from '../data'

const LEVELS = ['Nouveau', 'Bronze', 'Argent', 'Or']
const mode = (k) => (PAY[k] && (PAY[k].n || PAY[k].lab)) || k || '—'
const day = (d) => d.split('-').reverse().join('/')
const sum = (l) => l.reduce((a, b) => a + bookingAmt(b), 0)

function Table({ head, rows, onPick }) {
  const [q, setQ] = useState('')
  const [n, setN] = useState(50)
  const list = rows.filter((r) => r.c.map((v) => v?.props?.tel ?? v).join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <section className="card">
      <div className="row"><input type="search" placeholder="Filtrer la liste" aria-label="Filtrer la liste" value={q} onChange={(e) => setQ(e.target.value)} /><span>{list.length} lignes</span></div>
      <div className="scroll"><table className="grid">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{list.slice(0, n).map((r) => <tr key={r.id} onClick={onPick && (() => onPick(r.id))}>{r.c.map((v, i) => <td key={i}>{i === 0 && onPick ? <button type="button" className="link">{v}</button> : v}</td>)}</tr>)}</tbody>
      </table></div>
      {list.length > n && <button className="btn" onClick={() => setN(n + 50)}>Afficher 50 lignes de plus</button>}
    </section>
  )
}

export default function Pages({ page, db, canCA }) {
  const [sel, setSel] = useState(null)
  const all = [...db.bks, ...(db.sales || [])]
  const cl = (id) => (db.clients.find((c) => c.id === id) || {}).name || '—'
  const clients = db.clients.filter((c) => c.id !== COUNTER_ID)
  const hide = (cols) => (canCA ? cols : [])
  let title, body, stats = []

  if (page === 'clients') {
    title = 'Fichier clients'
    body = <Table onPick={setSel} head={['Client', 'Téléphone', 'Visites', ...hide(['CA', 'Paiement préféré'])]}
      rows={clients.map((c) => ({ id: c.id, c: [c.name, <Phone tel={c.tel} />, c.visits, ...hide([ar(c.ca), mode(c.fav)])] }))} />
  } else if (page === 'th') {
    title = 'Thérapeutes'
    body = <Table onPick={setSel} head={['Thérapeute', 'Téléphone', 'Spécialités', 'Quartier', 'Note', 'Séances', ...hide(['CA'])]}
      rows={db.th.map((t) => ({ id: t.id, c: [t.name, <Phone tel={t.tel} />, (t.spec || []).join(', '), t.zone, t.rate, db.bks.filter((b) => b.th === t.id).length, ...hide([ar(t.ca)])] }))} />
  } else if (page === 'pay') {
    title = 'Paiements'
    const paid = all.filter((b) => b.pay && b.st !== 'res').sort((a, b) => (b.date + String(1e5 + b.sm)).localeCompare(a.date + String(1e5 + a.sm)))
    stats = [...new Set(paid.map((b) => b.pay))].map((k) => [mode(k), ar(sum(paid.filter((b) => b.pay === k)))])
    stats.unshift(['Total encaissé', ar(sum(paid))])
    body = <Table head={['Date', 'Heure', 'Ticket', 'Client', 'Mode', 'Montant']}
      rows={paid.map((b) => ({ id: b.id, c: [day(b.date), tm(b.sm), b.tk ? 'TK ' + String(b.tk).padStart(6, '0') : '—', cl(b.cl), mode(b.pay), ar(bookingAmt(b))] }))} />
  } else {
    title = 'Fidélité et primes'
    const top = [...clients].sort((a, b) => b.ca - a.ca)
    stats = LEVELS.map((l, i) => [l, top.filter((c) => levelOf(c.ca) === i).length + ' clients'])
    body = <>
      <Table head={['Client', 'Niveau', 'Visites', 'CA', 'Points']} rows={top.map((c) => ({ id: c.id, c: [c.name, LEVELS[levelOf(c.ca)], c.visits, ar(c.ca), Math.floor(c.ca / 10000)] }))} />
      <h3>Primes des thérapeutes (5 % du CA, taux de démonstration)</h3>
      <Table head={['Thérapeute', 'CA', 'Prime']} rows={[...db.th].sort((a, b) => b.ca - a.ca).map((t) => ({ id: t.id, c: [t.name, ar(t.ca), ar(Math.round(t.ca * 0.05))] }))} />
    </>
  }

  const who = sel && (page === 'th' ? db.th : db.clients).find((x) => x.id === sel)
  const hist = who ? all.filter((b) => (page === 'th' ? b.th : b.cl) === sel).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30) : []
  return (
    <main className="shop">
      <h2>{title}</h2>
      {stats.length > 0 && <div className="row">{stats.map(([k, v]) => <div className="card stat" key={k}><b>{v}</b><span>{k}</span></div>)}</div>}
      {body}
      {who && (
        <div className="veil" onClick={() => setSel(null)}>
          <div className="card win" role="dialog" aria-label={who.name} onClick={(e) => e.stopPropagation()}>
            <div className="row"><h3 className="grow">{who.name}</h3><button className="btn" onClick={() => setSel(null)}>Fermer</button></div>
            <p><Phone tel={who.tel} /></p>
            <div className="scroll"><table className="grid"><tbody>
              {hist.map((b) => <tr key={b.id}><td>{day(b.date)}</td><td>{tm(b.sm)}</td><td>{b.lines.map((l) => l.label).join(', ')}</td>{canCA && <td>{ar(bookingAmt(b))}</td>}</tr>)}
              {!hist.length && <tr><td>Aucun historique pour le moment.</td></tr>}
            </tbody></table></div>
          </div>
        </div>
      )}
    </main>
  )
}
