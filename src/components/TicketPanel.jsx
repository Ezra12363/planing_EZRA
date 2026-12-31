// Vente comptoir : question « créer un ticket ? », liste du jour et ticket en cours (totaux fixés en bas)
import { useState } from 'react'
import { ar, PAY, COUNTER_ID, settle, totals, lineTTC, qtyTxt, byDay, sumA } from '../data'

const num6 = (n) => String(n).padStart(6, '0')
const d8 = (d) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '')
export const tkLabel = (db, s) => db.settings.tkPre + '/' + (s.tkYear || db.settings.year) + '/' + num6(s.tk)
const clientName = (db, id) => db.clients.find((c) => c.id === id)?.name || 'Client comptoir'
// reste à payer d'un ticket (arrhes, acomptes et paiements déduits)
export const resteOf = (s) => settle(s, totals(s.lines).ttc).reste

const Win = ({ title, onClose, children }) => (
  <div className="veil" onClick={onClose}>
    <div className="card win tkwin" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <div className="row"><h3 className="grow">{title}</h3><button type="button" className="btn" aria-label="Fermer" onClick={onClose}>✕</button></div>
      {children}
    </div>
  </div>
)

export function AskTicket({ db, onNo, onYes }) {
  const [cl, setCl] = useState(COUNTER_ID)
  const [name, setName] = useState('')
  return (
    <Win title="Ticket" onClose={onNo}>
      <p>Voulez-vous créer un ticket ?</p>
      <label className="fld">Client (facultatif)
        <select value={cl} disabled={!!name.trim()} onChange={(e) => setCl(e.target.value)}>
          <option value={COUNTER_ID}>Sans nom (client comptoir)</option>
          {db.clients.filter((c) => c.id !== COUNTER_ID && !c.counter).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="fld">ou nom d’un nouveau client<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="row yn"><button type="button" className="btn no" onClick={onNo}>NON</button><button type="button" className="btn yes" autoFocus onClick={() => onYes(cl, name.trim())}>OUI</button></div>
    </Win>
  )
}

export function DayTickets({ db, list, onPick, onClose }) {
  return (
    <Win title={'Liste des tickets du jour (' + list.length + ')'} onClose={onClose}>
      {!list.length && <p>Aucun ticket aujourd’hui.</p>}
      {list.map((s) => (
        <button type="button" key={s.id} className="tkline" onClick={() => onPick(s.id)}>
          <b>{tkLabel(db, s)}</b><span>{clientName(db, s.cl)}{s.fct ? ' · facturé' : ''}</span>
          <span>{ar(totals(s.lines).ttc)}</span><span className={resteOf(s) ? 'due' : 'ok'}>Reste {ar(resteOf(s))}</span>
        </button>
      ))}
    </Win>
  )
}

export function TicketPanel({ db, sale, canSell, onRemove, onOpen }) {
  const [info, setInfo] = useState(null)   // détail des arrhes / acomptes
  const lines = sale?.lines || []
  const total = totals(lines).ttc
  const reste = sale ? resteOf(sale) : 0
  const paid = sale ? sumA(settle(sale, total).pays) : 0
  const vers = (label, list) => (
    <div className="tk-sum"><span>{label} <button type="button" className="info" aria-label={'Détail ' + label} disabled={!sumA(list)} onClick={() => setInfo([label, byDay(list)])}>ⓘ</button></span><b>{ar(sumA(list))}</b></div>
  )
  return (
    <aside className="card ticket">
      <h3>{sale ? 'TICKET N° ' + tkLabel(db, sale) : 'Aucun ticket ouvert'}</h3>
      {sale && <small>{clientName(db, sale.cl)}{sale.by ? ' · Service : ' + sale.by : ''}</small>}
      <div className="tk-lines">
        {lines.map((l, i) => (
          <div className="row" key={i}><span className="grow">{l.label} × {qtyTxt(l.qty)}</span><b>{ar(lineTTC(l))}</b>
            {!sale.fct && canSell && <button type="button" className="btn" aria-label={'Retirer un ' + l.label} onClick={() => onRemove(i)}>−</button>}</div>
        ))}
      </div>
      <div className="tk-foot">
        <div className="tk-sum net"><span>NET A PAYER</span><b>{ar(total)}</b></div>
        {vers('ARRHES', sale?.arrhes)}
        {vers('ACOMPTES', sale?.acomptes)}
        {paid > 0 && <div className="tk-sum"><span>PAIEMENTS</span><b>{ar(paid)}</b></div>}
        <div className="tk-sum net"><span>RESTE A PAYER</span><b>{ar(reste)}</b></div>
        {canSell && <button type="button" className="btn blue" disabled={!lines.length} onClick={() => onOpen(sale)}>Encaisser</button>}
      </div>
      {info && (
        <Win title={info[0]} onClose={() => setInfo(null)}>
          <table className="lst"><tbody>{info[1].map((x, i) => <tr key={i}><td>{info[0]}</td><td>{PAY[x.m]?.n || x.m}</td><td>{d8(x.d)}</td><td>{ar(+x.a)}</td></tr>)}</tbody></table>
        </Win>
      )}
    </aside>
  )
}
