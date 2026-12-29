import { useState } from 'react'

const add = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const fr = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)

export default function SplitResa({ r, room, rooms, cats, free, onClose, onSplit }) {
  const [at, setAt] = useState(add(r.from, 1))
  const [to, setTo] = useState(room.id)
  const [nc, setNc] = useState(true)
  const end = add(r.from, r.nights)
  const dates = Array.from({ length: r.nights - 1 }, (_, i) => add(r.from, i + 1))
  const rest = dates.length - dates.indexOf(at)
  const choices = rooms.filter((x) => x.id === room.id || Array.from({ length: rest }, (_, i) => add(at, i)).every((day) => free(x, day)))
  const target = choices.find((x) => x.id === to) || room
  return (
    <div className="rs-modal"><div className="rs-box" role="dialog" aria-modal="true">
      <h3>Découper la réservation · {room.name}</h3>
      <label className="fld">À partir du<select value={at} onChange={(e) => setAt(e.target.value)}>{dates.map((x) => <option key={x} value={x}>{fr(x)}</option>)}</select></label>
      <label className="fld">Vers la chambre<select value={target.id} onChange={(e) => setTo(e.target.value)}>{choices.map((x) => <option key={x.id} value={x.id}>{x.name} · {cats.find((c) => c.id === x.catId)?.code}</option>)}</select></label>
      <label><input type="checkbox" checked={nc} onChange={(e) => setNc(e.target.checked)} /> Note en continu (NC)</label>
      <p>Souhaitez-vous découper cette réservation du {fr(at)} au {fr(end)} vers la chambre {target.name} ?</p>
      <div className="rs-act"><button className="btn" onClick={onClose}>NON</button><button className="btn blue" onClick={() => onSplit(at, target, nc)}>OUI</button></div>
    </div></div>
  )
}
