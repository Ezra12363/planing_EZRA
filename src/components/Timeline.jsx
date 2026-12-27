// Planning heure par heure (même présentation que le planning des thérapeutes)
import { useEffect, useRef, useState } from 'react'
import { addDays, mgNow, tm } from '../data'
import { status } from './Folio'
import { Shape, Recap } from './Cdc'

export const ACTS = [
  { k: 'spa', label: 'SPA', type: 'SPA', open: 6, close: 22, dur: 60, price: 50000 },
  { k: 'salle', label: 'Location de salle', type: 'Salle', open: 7, close: 22, dur: 240, price: 100000 },
  { k: 'nuit', label: 'Hôtel nuitée', type: 'Chambre', price: 0 },
  { k: 'resto', label: 'Restaurant', type: 'Table', open: 10, close: 23, dur: 120, price: 0 },
  { k: 'dayuse', label: 'Hôtel day use', type: 'Chambre', open: 8, close: 20, dur: 180, price: 40000 },
  { k: 'terrain', label: 'Tennis / Padel', type: 'Terrain', open: 6, close: 21, dur: 60, price: 30000 }]
const C = { resa: ['Réservé', '#fff0b3'], conf: ['Confirmé (payé)', '#c9e0fa'], opt: ['Option', '#f4c7a1'], expired: ['Option dépassée', '#ffc0cb'], web: ['Internet', '#ffd27f'], in: ['Check-in', '#cbebd9'], paid: ['Check-out payé', '#9b1c1c'], debt: ['Check-out débiteur', '#d8b4fe'] }
const DAY = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const label = (d) => DAY[new Date(d + 'T12:00').getDay()] + '. ' + d.slice(8) + '/' + d.slice(5, 7)

export default function Timeline({ act, rooms, slots, db, cats, today, onNew, onOpen, onMove }) {
  const [date, setDate] = useState(today)
  const [step, setStep] = useState(60)
  const [zoom, setZoom] = useState(100)
  const [filter, setFilter] = useState('')
  const ref = useRef(null)
  const ppm = (100 * zoom) / 100 / 60
  const hours = Array.from({ length: act.close - act.open }, (_, i) => act.open + i)
  const width = hours.length * 60 * ppm
  const now = mgNow()
  const live = date === now.iso && now.min >= act.open * 60 && now.min <= act.close * 60
  const day = slots.filter((s) => s.from === date && rooms.some((r) => r.id === s.room))
  useEffect(() => { if (ref.current && live) ref.current.scrollLeft = Math.max(0, (now.min - 90 - act.open * 60) * ppm) }, [act.k, date, zoom, now.min])
  const at = (e, el) => Math.max(act.open * 60, Math.floor((act.open * 60 + (e.clientX - el.getBoundingClientRect().left) / ppm) / step) * step)
  const monday = addDays(date, -((new Date(date + 'T12:00').getDay() + 6) % 7))
  const lieu = act.type === 'Table'
  const catOf = (id) => cats.find((c) => c.id === id) || {}
  const NUM = { SPA: 'N° box', Salle: 'Nom salle', Table: 'N° tab', Chambre: 'N° #', Terrain: 'Terrain' }
  const busy = (h) => new Set(day.filter((s) => s.h1 < (h + 1) * 60 && s.h2 > h * 60).map((s) => s.room)).size
  return (
    <>
      <div className="row"><button className="btn" aria-label="Jour précédent" onClick={() => setDate(addDays(date, -1))}>‹</button><button className="btn" onClick={() => setDate(today)}>Aujourd’hui</button><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><button className="btn" aria-label="Jour suivant" onClick={() => setDate(addDays(date, 1))}>›</button>
        <span>PAS</span>{[60, 15, 5, 1].map((s) => <button key={s} className={'btn' + (step === s ? ' blue' : '')} onClick={() => setStep(s)}>{s === 60 ? '1 h' : s + ' min'}</button>)}
        <span>ZOOM</span><input type="range" aria-label="Zoom" min="60" max="300" step="20" value={zoom} onChange={(e) => setZoom(+e.target.value)} /><span>{zoom} %</span></div>
      <div className="tl-days">{Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => <button key={d} className={d === date ? 'on' : ''} onClick={() => setDate(d)}><b>{label(d)}</b><small>{slots.filter((s) => s.from === d && rooms.some((r) => r.id === s.room)).length} réservations</small></button>)}</div>
      <div className="row"><span>STATUT</span><button className={'xs ' + (filter ? 'line' : 'dark')} onClick={() => setFilter('')}>Tous</button>{Object.entries(C).map(([k, [n, c]]) => <button key={k} className={'xs ' + (filter === k ? 'dark' : 'line')} onClick={() => setFilter(k)}><i className="tl-sw" style={{ background: c }} />{n}</button>)}</div>
      <div className={'tl cdc' + (lieu ? ' lieu' : '')} ref={ref}>
        <div className="tl-row tl-head"><div className="tl-name"><span>{NUM[act.type]}</span><span>Cat.</span><span className="x">Forme</span>{lieu && <span className="x">Lieu</span>}<span className="x">Cap.</span></div><div className="tl-track" style={{ width }}>{hours.map((h) => <span key={h} style={{ width: 60 * ppm }}>{String(h).padStart(2, '0')}H<small><em>15</em><em>30</em><em>45</em></small></span>)}</div></div>
        {rooms.map((room) => (
          <div className="tl-row" key={room.id}>
            <div className="tl-name"><b>{lieu ? room.name.replace('Table ', '') : room.name}</b><span className="cat" style={{ background: catOf(room.catId).color }}>{catOf(room.catId).code}</span><span className="x"><Shape room={room} /></span>{lieu && <span className="x">{room.lieu}</span>}<span className="x">{room.places}P</span></div>
            <div className="tl-track" style={{ width, backgroundSize: 15 * ppm + 'px 100%' }} onDoubleClick={(e) => e.target === e.currentTarget && onNew(room, date, at(e, e.currentTarget))}
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const [id, off] = e.dataTransfer.getData('text').split('|'); const s = slots.find((x) => x.id === id); if (s) onMove(s, room, date, at({ clientX: e.clientX - +off }, e.currentTarget)) }}>
              {live && <i className="tl-now" style={{ left: (now.min - act.open * 60) * ppm }} />}
              {day.filter((s) => s.room === room.id && (!filter || status(s, db, today) === filter)).map((s) => {
                const st = status(s, db, today)
                return <button key={s.id} className="tl-bk" draggable={s.st !== 'in' && s.st !== 'done'} onDragStart={(e) => e.dataTransfer.setData('text', s.id + '|' + (e.clientX - e.currentTarget.getBoundingClientRect().left))} onClick={() => onOpen(room, s)} title={s.name + ' · ' + tm(s.h1) + ' – ' + tm(s.h2)}
                  style={{ left: (s.h1 - act.open * 60) * ppm, width: (s.h2 - s.h1) * ppm, background: C[st][1], color: st === 'paid' ? '#fff' : '#1f2937' }}><b>{s.name}</b><small>{tm(s.h1)} – {tm(s.h2)} · {s.pers} pers</small></button>
              })}
            </div>
          </div>
        ))}
        <div className="tl-row tl-foot"><div className="tl-name">Libres / occupés</div><div className="tl-track" style={{ width }}>{hours.map((h) => <span key={h} style={{ width: 60 * ppm }}><u>{rooms.length - busy(h)}</u><u>{busy(h)}</u></span>)}</div></div>
      </div>
      <Recap rooms={rooms} cats={cats} />
      <p>Double-clic sur une case libre = nouvelle réservation · glisser un bloc = déplacer.</p>
    </>
  )
}
