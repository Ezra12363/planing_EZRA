// Fenêtre de transfert : 1. quoi ? 2. vers où ? 3. confirmer
import { useState } from 'react'
import { backdrop } from './backdrop'
import { pmsData } from './Pms'
import { tableOf } from './Folio'
import { ar, addDays, bookingAmt, lineTTC, qtyTxt, COUNTER_ID } from '../data'
import { movable, movedAmt, tkLabel, transfer } from '../transfer'
import './Transfer.css'

const TABS = [['ticket', '🧾 Ticket'], ['Table', '🍽️ Table'], ['Chambre', '🛏️ Chambre'], ['SPA', '💆 Box'], ['Salle', '🏛️ Salle']]

export default function Transfer({ db, me, today, src, clientName, onDone, onClose }) {
  const items = movable(src)
  const [sel, setSel] = useState(() => (items.length === 1 ? { [items[0].i]: items[0].l.qty } : {}))
  const [tab, setTab] = useState('ticket')
  const [find, setFind] = useState('')
  const [dest, setDest] = useState(null)
  const [err, setErr] = useState('')

  const open = [...db.bks, ...(db.sales || [])].filter((x) => x.tk && !x.fct && !x.avoir && !x.transTo && x.id !== src.id)
  const whole = items.every(({ l, i }) => (sel[i] || 0) >= l.qty)
  const count = items.reduce((a, { i }) => a + (sel[i] || 0), 0)
  const amount = movedAmt(src.lines, sel)

  let cards
  if (tab === 'ticket') {
    cards = [...open].sort((a, b) => a.tk - b.tk).map((t) => ({
      key: t.id, title: tkLabel(t.tk), sub: (t.table ? t.table + ' · ' : '') + clientName(t), amt: bookingAmt(t), to: { id: t.id },
    }))
  } else {
    const d = pmsData(db, null, today)
    const resas = [...(d.resas || []), ...(d.slots || [])].filter((r) => r.st !== 'done' &&
      (r.h1 != null ? r.from === today : r.from <= today && today <= addDays(r.from, r.nights)))
    cards = d.rooms.filter((r) => (tab === 'Salle' ? r.type === 'Salle' || r.type === 'Terrain' : r.type === tab)).map((room) => {
      const table = tableOf(room)
      const r = resas.find((x) => x.room === room.id)
      const t = open.find((x) => x.table === table && x.date >= (r ? r.from : today))
      const cl = t ? t.cl : r?.cl
      const who = t ? clientName(t) : r ? (r.cl ? clientName(r) : r.name) : ''
      const free = !t && !r
      return { key: room.id, title: room.name, sub: who || (free ? 'Libre' + (tab === 'Table' ? ' · ' + room.places + 'P' : '') : ''),
        amt: t ? bookingAmt(t) : null, busy: !free, off: (free && tab === 'Chambre') || table === src.table,
        to: t ? { id: t.id } : { table, cl: cl && cl !== COUNTER_ID ? cl : null } }
    }).sort((a, b) => b.busy - a.busy || a.title.localeCompare(b.title, 'fr', { numeric: true }))
  }
  const shown = cards.filter((c) => (c.title + ' ' + c.sub).toLowerCase().includes(find.trim().toLowerCase()))

  const step = (i, max, d) => { setErr(''); setSel((s) => ({ ...s, [i]: Math.max(0, Math.min(max, (s[i] || 0) + d)) })) }
  const all = () => { setErr(''); setSel(whole ? {} : Object.fromEntries(items.map(({ l, i }) => [i, l.qty]))) }
  const go = () => {
    const now = new Date()
    const res = transfer(db, src.id, sel, dest.to, { today, year: +today.slice(0, 4), sm: now.getHours() * 60 + now.getMinutes(), by: me.name })
    if (res.err) return setErr(res.err)
    onDone(res, ar(res.amount) + ' transféré vers ' + dest.title)
  }

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal tf" role="dialog" aria-label="Transfert">
        <div className="mh">
          <h2>⇄ Transfert · {src.tk ? tkLabel(src.tk) : 'ticket'}<small>{(src.table ? src.table + ' · ' : '') + clientName(src)}</small></h2>
          <button type="button" className="ibtn" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        <div className="mb tf-body">
          <section>
            <h3>1. Quoi transférer ?</h3>
            <button type="button" className={'btn' + (whole ? ' blue' : '')} aria-pressed={whole} onClick={all}>{whole ? '✓ ' : ''}Tout le ticket · {ar(bookingAmt(src))}</button>
            {items.map(({ l, i }) => (
              <div key={i} className={'tf-line' + (sel[i] ? ' on' : '')}>
                <button type="button" className="tf-name" onClick={() => step(i, l.qty, sel[i] >= l.qty ? -l.qty : l.qty)}><b>{l.label}</b><small>{qtyTxt(l.qty)} × {ar(l.pu)} = {ar(lineTTC(l))}</small></button>
                <button type="button" className="tf-q" aria-label={'Moins de ' + l.label} disabled={!sel[i]} onClick={() => step(i, l.qty, -1)}>−</button>
                <output>{qtyTxt(sel[i] || 0)}</output>
                <button type="button" className="tf-q" aria-label={'Plus de ' + l.label} disabled={(sel[i] || 0) >= l.qty} onClick={() => step(i, l.qty, 1)}>+</button>
              </div>
            ))}
          </section>
          <section>
            <h3>2. Vers où ?</h3>
            <div className="tf-tabs">{TABS.map(([k, l]) => <button type="button" key={k} className={'btn' + (tab === k ? ' blue' : '')} onClick={() => { setTab(k); setDest(null); setFind('') }}>{l}</button>)}</div>
            <input type="search" aria-label="Chercher la destination" placeholder="Chercher un numéro ou un client" value={find} onChange={(e) => setFind(e.target.value)} />
            <div className="tf-grid">
              {shown.map((c) => (
                <button type="button" key={c.key} disabled={c.off} aria-pressed={dest?.key === c.key} className={'tf-card' + (c.busy ? ' busy' : '') + (dest?.key === c.key ? ' on' : '')} onClick={() => { setErr(''); setDest(c) }}>
                  <b>{c.title}</b><small>{c.sub}</small>{c.amt != null && <em>{ar(c.amt)}</em>}
                </button>
              ))}
              {!shown.length && <p className="note">Aucune destination trouvée.</p>}
            </div>
          </section>
        </div>
        <div className="mf tf-foot">
          <span role="status">{err ? <b className="tf-err">{err}</b> : <><b>{qtyTxt(count)}</b> article(s) · <b>{ar(amount)}</b> → <b>{dest ? dest.title : '…'}</b></>}</span>
          <button type="button" className="btn" onClick={onClose}>Annuler</button>
          <button type="button" className="btn pr" disabled={!count || !dest} onClick={go}>Transférer</button>
        </div>
      </div>
    </div>
  )
}
