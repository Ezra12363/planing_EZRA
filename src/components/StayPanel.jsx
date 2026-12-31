// Planning nuitée : colonne « En arrivée · Présents · Départ · Départ définitif » avec le détail de chaque réservation
import { useState } from 'react'
import { ar, addDays, totals, sumA, FLAGS } from '../data'
import { guest } from '../cdc'
import { telTxt } from './Phone'
import { COLORS, status, detail, rowsOf } from './Folio'

const d8 = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4)
const amt = (l) => Math.round(l.qty * l.pu * (1 - l.disc / 100))
const CANAL_WEB = ['Résa en ligne', 'Internet']
const SECTIONS = [['in', 'En Arrivée (Check-In)'], ['stay', 'Présents (StayOver)'], ['out', 'Départ (Check-Out)'], ['done', 'Départ définitif (Cl-Out)']]

function sectionOf(r, today) {
  const end = addDays(r.from, r.nights)
  if (r.st === 'done') return r.doneOn === today || end === today ? 'done' : null
  if (r.st === 'in') return end <= today ? 'out' : 'stay'
  return r.from <= today && end > today ? 'in' : null
}

export default function StayPanel({ db, resas, rooms, today, prest, price, onOpen }) {
  const [open, setOpen] = useState(true)      // fenêtre ouverte / fermée
  const [full, setFull] = useState(true)      // détail affiché / réduit
  if (!open) return <aside className="stayp closed"><button type="button" className="btn" title="Ouvrir la fenêtre" aria-label="Ouvrir la fenêtre" onClick={() => setOpen(true)}>▶</button></aside>
  const list = resas.map((r) => ({ r, room: rooms.find((x) => x.id === r.room), sec: sectionOf(r, today) })).filter((x) => x.room && x.sec)
  const sales = db.sales || []
  const amounts = (r, room) => {
    const sale = sales.find((x) => x.id === r.sale)
    const est = () => detail(r, room, r.rows || rowsOf(prest, room, r, r.pers || 1), (day) => r.pu || price(r, room, day))
    const extras = (r.extras || []).map((id) => sales.find((x) => x.id === id)).filter(Boolean)
    return {
      main: sale ? totals(sale.lines).ttc : est().filter((l) => !l.extra).reduce((a, l) => a + amt(l), 0),
      extra: sale ? extras.reduce((a, x) => a + totals(x.lines).ttc, 0) : est().filter((l) => l.extra).reduce((a, l) => a + amt(l), 0),
      arr: sumA(sale ? sale.arrhes : r.arr), aco: sumA(sale?.acomptes) + extras.reduce((a, x) => a + sumA(x.acomptes), 0)
    }
  }
  const card = ({ r, room }) => {
    const c = db.clients.find((x) => x.id === r.cl), g = guest(r, db), st = status(r, db, today)
    const who = c ? [c.civ || (c.sex === 'F' ? 'Mme' : 'M.'), c.name].join(' ') : g.label
    const m = full && amounts(r, room)
    return (
      <button type="button" key={r.id} className="sp-resa" style={{ background: COLORS[st][1], color: ['paid', 'debt'].includes(st) ? '#fff' : '#111' }} title={COLORS[st][0]} onClick={() => onOpen(room, r)}>
        <b># {room.name} – {r.pers || 1}A – {r.kids || 0}E · {who}
          {FLAGS[g.fl] && <i className="fl" style={{ background: FLAGS[g.fl].bg }} title={FLAGS[g.fl].lab} />}
          {CANAL_WEB.includes(r.canal) && <em className="sp-canal" title={'Canal : ' + r.canal}>WEB</em>}</b>
        {full && <>
          <span>📞 {c?.tel || r.tel ? telTxt(c?.tel || r.tel) : '—'}</span>
          <span>Résa N° {r.resa ? (r.resaYear || today.slice(0, 4)) + '/' + String(r.resa).padStart(6, '0') : r.no || '—'}</span>
          <span>Créée le {r.created ? d8(r.created.at) + ' ' + r.created.at.slice(11) + ' par « ' + r.created.by + ' »' : '—'}</span>
          <span>(DA) {d8(r.from)} au (DD) {d8(addDays(r.from, r.nights))} – {r.nights} Nuit{r.nights > 1 ? 's' : ''}</span>
          {m.arr > 0 && <span className="sp-amt-row">Arrhes versées <b>{ar(m.arr)}</b></span>}
          {m.aco > 0 && <span className="sp-amt-row">Acomptes versés <b>{ar(m.aco)}</b></span>}
          <span className="sp-amt-row">Montant # {room.name} <b>{ar(m.main)}</b></span>
          {m.extra > 0 && <span className="sp-amt-row">Montant Extra # {room.name} <b>{ar(m.extra)}</b></span>}
        </>}
      </button>
    )
  }
  return (
    <aside className="stayp" aria-label="Arrivées et départs du jour">
      <div className="sp-tools">
        <button type="button" className="btn" aria-pressed={!full} onClick={() => setFull(!full)}>{full ? '▴ Réduire le détail' : '▾ Afficher le détail'}</button>
        <button type="button" className="btn" title="Fermer la fenêtre" aria-label="Fermer la fenêtre" onClick={() => setOpen(false)}>◀</button>
      </div>
      <div className="sp-scroll">
        {SECTIONS.map(([k, label]) => {
          const mine = list.filter((x) => x.sec === k)
          const a = mine.reduce((n, x) => n + (+x.r.pers || 0), 0), e = mine.reduce((n, x) => n + (+x.r.kids || 0), 0)
          return (
            <section key={k}>
              <h4><i>{mine.length}</i><span>{label}</span><em title="Total adultes">{a} A</em><em title="Total enfants">{e} E</em></h4>
              {mine.map(card)}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
