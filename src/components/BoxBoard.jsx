// Planning des box SPA et coiffure : par jour et par heure
import { useState } from 'react'
import '../start.css'
import { tm, addDays, COUNTER_ID } from '../data'
import { pmsData } from './Pms'

export const BOXES = [['BOX-01', 'BOX-L', '🛏️', '1 lit', 1], ['BOX-02', 'BOX-L', '🛏️', '1 lit', 1], ['BOX-03', 'BOX-T', '🛏️🛏️', '2 lits (Twin)', 2], ['BOX-04', 'BOX-C', '💺', '1 chaise', 1],
  ['BOX-05', 'BOX-C', '💺', '1 chaise', 1], ['BOX-06', 'BOX-L', '🛏️', '1 lit', 1], ['COIFF-01', 'COIFF', '💇', '1 coiffeuse', 1], ['COIFF-02', 'COIFF', '💇', '1 coiffeuse', 1]]
// anciens codes déjà enregistrés dans des réservations
const OLD = { 'BOX-L 01': 'BOX-01', 'BOX-L 02': 'BOX-02', 'BOX-L 03': 'BOX-03', 'BOX-L 04': 'BOX-06', 'BOX-C 05': 'BOX-04', 'BOX-C 06': 'BOX-05', 'COIFF 01': 'COIFF-01', 'COIFF 02': 'COIFF-02' }
const HOURS = Array.from({ length: 15 }, (_, i) => 6 + i)

export default function BoxBoard({ db, today, onOpen }) {
  const [date, setDate] = useState(today)
  const list = db.bks.filter((b) => b.date === date && b.box)
  const at = (box, h) => list.find((b) => (OLD[b.box] || b.box) === box && b.sm < (h + 1) * 60 && b.sm + b.dm > h * 60)
  const slots = pmsData(db, null, today).slots.filter((x) => x.from === date)
  const slot = (box, h) => slots.find((x) => x.room === box && x.h1 < (h + 1) * 60 && x.h2 > h * 60)
  const name = (b) => (b.cl === COUNTER_ID ? 'Comptoir' : db.clients.find((c) => c.id === b.cl)?.name || '—')
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Planning des box SPA</h2><button className="btn" onClick={() => setDate(addDays(date, -1))}>◀</button><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><button className="btn" onClick={() => setDate(addDays(date, 1))}>▶</button></div>
      <div className="rs-scroll"><table className="pms">
        <thead><tr>{['N° box', 'Cat.', 'Forme', 'Cap.'].map((h) => <th key={h}>{h}</th>)}{HOURS.map((h) => <th key={h}>{h}H</th>)}</tr></thead>
        <tbody>{BOXES.map(([box, cat, ic, form, cap]) => (
          <tr key={box}><th>{box}</th><td>{cat}</td><td title={form}>{ic}</td><td>{cap}P</td>
            {HOURS.map((h) => {
              const b = at(box, h), x = !b && slot(box, h)
              if (x) return <td key={h} className={'cell blk-' + (x.st === 'done' ? 'done' : x.st === 'in' ? 'arr' : x.arr ? 'pay' : 'res')} title={x.name + ' · ' + tm(x.h1) + ' – ' + tm(x.h2)}>{x.name.split(' ')[0]}</td>
              return <td key={h} className={b ? 'cell blk-' + b.st : ''} title={b ? name(b) + ' · ' + tm(b.sm) + ' – ' + tm(b.sm + b.dm) : ''} onClick={() => b && onOpen(b)}>{b ? name(b).split(' ')[0] : ''}</td>
            })}</tr>
        ))}</tbody>
        <tfoot>{['BOX-L', 'BOX-T', 'BOX-C', 'COIFF'].map((cat) => {
          const all = BOXES.filter((x) => x[1] === cat)
          return <tr key={cat}><th colSpan="2">{cat} libres</th><td>{all.length}</td><td>{all.reduce((a, x) => a + x[4], 0)}P</td>{HOURS.map((h) => <td key={h}>{all.filter((x) => !at(x[0], h) && !slot(x[0], h)).length}</td>)}</tr>
        })}</tfoot>
      </table></div>
      <p>La box se choisit dans le formulaire de réservation.</p>
    </main>
  )
}
