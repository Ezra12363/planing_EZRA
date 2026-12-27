// Listes des tickets et des factures, en lignes
import { useState, Fragment, useMemo } from 'react'
import { pmsData } from './Pms'
import { tableOf } from './Folio'
import '../start.css'
import PayModal from './PayModal'
import { ar, tm, addDays, bookingAmt, settle, COUNTER_ID } from '../data'
const fr = (d) => d.split('-').reverse().join('/').replace(/\d\d(\d\d)$/, '$1')
const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const place = (b) => (!b.table ? '—' : /^(#|BOX|COIFF|Salle|Terrain|Padel)/.test(b.table) ? b.table : 'TB ' + b.table)
const pdv = (b) => (!b.table ? (b.counter ? 'COMPTOIR' : 'SPA') : b.table[0] === '#' ? 'CHAMBRE' : /^(BOX|COIFF)/.test(b.table) ? 'SPA' : /^(Salle|Terrain|Padel)/.test(b.table) ? 'SALLE' : 'RESTAURANT')

export default function Tickets({ page, db, setDb, me, today, canCA, go, onOpen, onNew, q = '' }) {
  const isF = page === 'factures'
  const [from, setFrom] = useState(() => addDays(today, -7))
  const [to, setTo] = useState(today)
  const [p, setP] = useState('TOUS')
  const client = (b) => {
    if (b.cl === COUNTER_ID) return 'Comptoir'
    const c = db.clients.find((x) => x.id === b.cl)
    return c ? [c.civ || (c.sex === 'H' ? 'M.' : c.sex === 'F' ? 'Mme' : ''), c.name].join(' ').trim() : '—'
  }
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
  const [order, setOrder] = useState(['no', 1])
  const [group, setGroup] = useState('')
  const sumOf = (l) => (l || []).reduce((a, x) => a + (+x.a || 0), 0)
  const KEY = { no: (x) => x.no, by: (x) => x.b.by || '', place: (x) => place(x.b), date: (x) => x.b.date + hm(x.b.sm), cl: (x) => client(x.b).replace(/^(M\.|Mme|Mtre|Dr|Mme \/ M\.) /, ''),
    total: (x) => x.total, acompte: (x) => sumOf(x.b.acomptes), arrhes: (x) => sumOf(x.b.arrhes), paye: (x) => x.paye, reste: (x) => x.reste }
  const cmp = (k) => (a, b) => { const u = KEY[k](a), v = KEY[k](b); return typeof u === 'number' ? u - v : u.localeCompare(v, 'fr', { numeric: true }) }
  const sorted = [...list].sort((a, b) => (group ? cmp(group)(a, b) : 0) || order[1] * cmp(order[0])(a, b))
  const head = [['no', isF ? 'N° facture' : 'N° ticket'], ['by', 'Créé par'], ['place', 'N° ch. / box / table / salle'], ['date', 'Date de création'], ['cl', 'Client'],
    ...(isF ? [['total', 'Total'], ['acompte', 'Acomptes'], ['arrhes', 'Arrhes'], ['paye', 'Payé'], ['reste', 'Reste à payer'], ['', 'Statut'], ['', 'Avoir'], ['', 'Paiement']] : [['reste', 'Montant'], ['', 'Action']])]
  const patch = (b, p) => { const k = db.bks.some((x) => x.id === b.id) ? 'bks' : 'sales'; setDb((d) => ({ ...d, [k]: d[k].map((x) => (x.id === b.id ? { ...x, ...p } : x)) })) }
  const bill = (b) => {
    const n = Math.max(db.counters.fct || 0, ...[...db.bks, ...(db.sales || [])].map((x) => +x.fct || 0)) + 1
    patch(b, { fct: n, fctYear: +today.slice(0, 4) }); setDb((d) => ({ ...d, counters: { ...d.counters, fct: n } }))
  }
  // destinations : chambres, box, tables et salles occupés ou réservés aujourd’hui
  const places = useMemo(() => {
    if (isF) return []
    const d = pmsData(db, null, today)
    const h = (m) => Math.floor(m / 60) + 'H' + (m % 60 ? String(m % 60).padStart(2, '0') : '')
    const who = (r) => { const c = db.clients.find((x) => x.id === r.cl); return c ? [c.civ || (c.sex === 'F' ? 'Mme' : 'M.'), c.name].join(' ') : r.name }
    const out = []
    for (const r of [...(d.resas || []), ...(d.slots || [])]) {
      const room = d.rooms.find((x) => x.id === r.room)
      const hourly = r.h1 != null
      if (!room || r.st === 'done' || (hourly ? r.from !== today : !(r.from <= today && today <= addDays(r.from, r.nights)))) continue
      const to = tableOf(room)
      const when = hourly ? 'HA ' + h(r.h1) + ' – HD ' + h(r.h2) + ' : ' + Math.round((r.h2 - r.h1) / 6) / 10 + 'H'
        : 'DA ' + fr(r.from) + ' – DD ' + fr(addDays(r.from, r.nights)) + ' : ' + r.nights + (r.nights > 1 ? ' NTS' : ' NT')
      out.push({ id: r.id, to, label: (room.type === 'Table' ? 'TB ' : '') + to + ' – ' + (r.pers || 1) + 'P – ' + when + ' : ' + who(r) })
    }
    return out.sort((a, b) => a.label.localeCompare(b.label, 'fr', { numeric: true }))
  }, [db, today, isF])
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Gestion des {isF ? 'factures' : 'tickets'}</h2>
        <button className="btn" onClick={() => go(isF ? 'notes' : 'factures')}>Voir {isF ? 'tickets' : 'factures'}</button>
        {!isF && <button className="btn blue" onClick={onNew}>+ Nouveau ticket</button>}</div>
      <div className="row gbar">
        {['TOUS', 'SPA', 'CHAMBRE', 'RESTAURANT', 'SALLE', 'COMPTOIR'].map((k) => <button key={k} className={'btn' + (p === k ? ' blue' : '')} onClick={() => setP(k)}>{k === 'TOUS' ? 'Tous' : k[0] + k.slice(1).toLowerCase()} ({period.filter((x) => k === 'TOUS' || pdv(x.b) === k).length})</button>)}
        <div className="dates"><label>Du <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label><label>au <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label></div>
      </div>
      <div className="kpis">
        {[['🗂️', 'Total ' + (isF ? 'factures' : 'tickets') + ' (' + list.length + ')', sum('total'), ''], ...(isF ? [['✅', 'Encaissé', sum('paye'), 'blue'], ['⏳', 'Reste à percevoir', sum('reste'), 'red']] : [])].map(([i, l, v, c]) => (
          <div className="kpi" key={l}><i>{i}</i><div><small>{l}</small><b className={c}>{money(v)}</b></div></div>
        ))}
      </div>
      <div className="row"><label className="grp">Regrouper par <select value={group} onChange={(e) => setGroup(e.target.value)}><option value="">Aucun</option><option value="no">N° {isF ? 'facture' : 'ticket'}</option><option value="place">Chambre / box / table / salle</option><option value="date">Date</option><option value="by">Utilisateur</option><option value="cl">Nom client</option><option value="reste">Montant</option></select></label></div>
      <div className="rs-scroll"><table className={'lst' + (isF ? '' : ' compact')}><thead><tr>{head.map(([k, h], i) => <th key={i} style={k ? { cursor: 'pointer' } : null} onClick={k ? () => setOrder([k, order[0] === k ? -order[1] : 1]) : undefined}>{h}{order[0] === k ? (order[1] > 0 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead><tbody>
        {sorted.map((x, i) => {
          const { b, no, total, paye, reste, pays } = x
          const g = group && KEY[group](x), ac = sumOf(b.acomptes), ar_ = sumOf(b.arrhes)
          const label = group === 'date' ? fr(b.date) : group === 'no' ? no : String(g || '—')
          const prev = sorted[i - 1]
          const same = prev && (group === 'date' ? prev.b.date === b.date : KEY[group]?.(prev) === g)
          return (
            <Fragment key={b.id}>
              {group && !same && <tr className="grow-row"><td colSpan={head.length}>{label}</td></tr>}
              <tr><td><b className="num">{no}</b><small>{pdv(b)}</small></td><td>{b.by || '-'}</td><td>{place(b)}</td><td>{fr(b.date)} {hm(b.sm)}</td><td>{client(b)}</td>
                {isF ? <><td><b>{money(total)}</b></td><td>{money(ac)}</td><td>{money(ar_)}</td><td><b className="green">{money(Math.max(0, paye - ac - ar_))}</b></td><td><b className="orange">{money(reste)}</b></td>
                  <td><span className={'pill ' + (b.avoir ? 'av' : reste ? 'due' : 'ok')}>{b.avoir ? 'AVOIR' : reste ? 'DÉBIT' : 'SOLDÉ'}</span></td>
                  <td>{!b.avoir && (me.role === 'sup' || me.role === 'resp') && <button className="xs avoir" onClick={() => (ask === b.id ? avoir(b) : setAsk(b.id))}>{ask === b.id ? 'Confirmer' : 'Avoir'}</button>}</td>
                  <td><button className="xs pay" aria-label="Paiement" onClick={() => setPayId(b.id)}>💳 {pays}</button></td></>
                  : <><td><b className="orange">{money(reste)}</b></td><td><button className="xs pay" onClick={() => onOpen(b)}>Ouvrir</button> <button className="xs avoir" onClick={() => bill(b)}>À facturer</button>{' '}
                    {b.counter && <select className="xs line xfer" aria-label="À transférer vers" value="" onChange={(e) => { const x = places.find((q) => q.id === e.target.value); if (x) patch(b, { table: x.to }) }}><option value="">À transférer vers…</option>{places.length ? <optgroup label="À TRANSFÉRER VERS …">{places.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</optgroup> : <option disabled>Aucune réservation aujourd’hui</option>}</select>}</td></>}
              </tr>
            </Fragment>
          )
        })}
      </tbody></table>{!list.length && <p>Aucun résultat sur cette période.</p>}</div>
      <div className="lfoot"><span>Nb {isF ? 'factures' : 'tickets'} : <b>{list.length}</b></span>
        {isF && <><span>Avoirs ({list.filter((x) => x.b.avoir).length})</span><span>Paiements ({list.reduce((a, x) => a + x.pays, 0)})</span></>}</div>
      {cur && <PayModal b={cur.b} total={cur.total} no={cur.no} onSave={savePays} onClose={() => setPayId(null)} onOpen={() => { setPayId(null); onOpen(cur.b) }} />}
    </main>
  )
}
