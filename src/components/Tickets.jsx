// Listes des tickets et des factures, en lignes
import { useState } from 'react'
import '../start.css'
import PayModal from './PayModal'
import { ar, tm, addDays, bookingAmt, settle, COUNTER_ID } from '../data'
const fr = (d) => d.split('-').reverse().join('/')
const pdv = (b) => (b.table ? 'RESTAURANT' : b.counter ? 'COMPTOIR' : 'SPA')

export default function Tickets({ page, db, setDb, me, today, canCA, go, onOpen, onNew, q = '' }) {
  const isF = page === 'factures'
  const [from, setFrom] = useState(() => addDays(today, -7))
  const [to, setTo] = useState(today)
  const [p, setP] = useState('TOUS')
  const client = (b) => (b.cl === COUNTER_ID ? 'Comptoir' : (db.clients.find((c) => c.id === b.cl) || {}).name || '—')
  const all = [...db.bks, ...(db.sales || [])].map((b) => {
    const total = bookingAmt(b), reste = b.avoir ? 0 : settle(b, total).reste
    return { b, total, reste, paye: b.avoir ? 0 : total - reste, no: (isF ? 'FC-' : 'TK-') + String((isF ? b.fct : b.tk) || 0).padStart(8, '0'),
      pays: b.pays?.length || (b.pay && total - reste > 0 ? 1 : 0) }
  })
  const period = all.filter(({ b }) => (isF ? b.fct : !b.fct) && b.date >= from && b.date <= to)
  const list = period.filter(({ b, no }) => (p === 'TOUS' || pdv(b) === p) && [no, client(b), b.table].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.b.date.localeCompare(a.b.date) || b.b.sm - a.b.sm)
  const sum = (k) => list.reduce((a, x) => a + (x.b.avoir ? 0 : x[k]), 0)
  const money = (v) => (canCA ? ar(v) : '—')
  const avoir = (b) => {
    const k = db.bks.some((x) => x.id === b.id) ? 'bks' : 'sales'
    setDb((d) => ({ ...d, [k]: d[k].map((x) => (x.id === b.id ? { ...x, avoir: true } : x)) }))
  }
  const [ask, setAsk] = useState(null)
  const [payId, setPayId] = useState(null)
  const cur = all.find((x) => x.b.id === payId)
  const savePays = (pays, reste) => {
    const k = db.bks.some((x) => x.id === payId) ? 'bks' : 'sales'
    setDb((d) => ({ ...d, [k]: d[k].map((x) => (x.id === payId ? { ...x, pays, pay: pays[0]?.m || null, st: !reste && x.st === 'res' ? 'pay' : reste && x.st === 'pay' ? 'res' : x.st } : x)) }))
    setPayId(null)
  }
  const head = isF ? ['N° facture', 'Créé par', 'Date', 'Total', 'Payé', 'Reste', 'Client', 'Statut', 'Avoir', 'Paiement'] : ['N° ticket', 'PDV / table', 'Date', 'Client', 'À régler', '']
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Gestion des {isF ? 'factures' : 'tickets'}</h2>
        <button className="btn" onClick={() => go(isF ? 'notes' : 'factures')}>Voir {isF ? 'tickets' : 'factures'}</button>
        {!isF && <button className="btn blue" onClick={onNew}>+ Nouveau ticket</button>}</div>
      <div className="row gbar">
        {['TOUS', 'SPA', 'RESTAURANT', 'COMPTOIR'].map((k) => <button key={k} className={'btn' + (p === k ? ' blue' : '')} onClick={() => setP(k)}>{k === 'TOUS' ? 'Tous' : k[0] + k.slice(1).toLowerCase()} ({period.filter((x) => k === 'TOUS' || pdv(x.b) === k).length})</button>)}
        <div className="dates"><label>Du <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label><label>au <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label></div>
      </div>
      <div className="kpis">
        {[['🗂️', 'Total ' + (isF ? 'factures' : 'tickets') + ' (' + list.length + ')', sum('total'), ''], ...(isF ? [['✅', 'Encaissé', sum('paye'), 'blue'], ['⏳', 'Reste à percevoir', sum('reste'), 'red']] : [])].map(([i, l, v, c]) => (
          <div className="kpi" key={l}><i>{i}</i><div><small>{l}</small><b className={c}>{money(v)}</b></div></div>
        ))}
      </div>
      <div className="rs-scroll"><table className="lst"><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>
        {list.map(({ b, no, total, paye, reste, pays }) => (
          <tr key={b.id}><td><b className="num">{no}</b><small>{pdv(b)} {b.table || ''}</small></td>
            {isF && <td>{b.by || '-'}</td>}
            <td>{fr(b.date)}<small>{tm(b.sm)}</small></td>
            {isF ? <><td><b>{money(total)}</b></td><td><b className="green">{money(paye)}</b></td><td><b className="orange">{money(reste)}</b></td><td>{client(b)}</td>
              <td><span className={'pill ' + (b.avoir ? 'av' : reste ? 'due' : 'ok')}>{b.avoir ? 'AVOIR' : reste ? 'DÉBIT' : 'SOLDÉ'}</span></td>
              <td>{!b.avoir && (me.role === 'sup' || me.role === 'resp') && <button className="xs avoir" onClick={() => (ask === b.id ? avoir(b) : setAsk(b.id))}>{ask === b.id ? 'Confirmer' : 'Avoir'}</button>}</td>
              <td><button className="xs pay" aria-label="Paiement" title="Paiement" onClick={() => setPayId(b.id)}>💳 {pays}</button></td></>
              : <><td>{client(b)}</td><td><b className="orange">{money(reste)}</b></td><td><button className="xs pay" onClick={() => onOpen(b)}>Ouvrir</button> <button className="xs line" onClick={() => setPayId(b.id)}>Payer</button></td></>}
          </tr>
        ))}
      </tbody></table>{!list.length && <p>Aucun résultat sur cette période.</p>}</div>
      <div className="lfoot"><span>Nb {isF ? 'factures' : 'tickets'} : <b>{list.length}</b></span>
        {isF && <><span>Avoirs ({list.filter((x) => x.b.avoir).length})</span><span>Paiements ({list.reduce((a, x) => a + x.pays, 0)})</span></>}</div>
      {cur && <PayModal b={cur.b} total={cur.total} no={cur.no} onSave={savePays} onClose={() => setPayId(null)} onOpen={() => { setPayId(null); onOpen(cur.b) }} />}
    </main>
  )
}
