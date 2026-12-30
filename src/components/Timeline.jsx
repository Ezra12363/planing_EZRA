// Planning heure par heure (même présentation que le planning des thérapeutes)
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { addDays, mgNow, tm, FLAGS } from '../data'
import { guest, nightSpan, blockSpans } from '../cdc'
import { COLORS as C } from './slotColors'
import { status } from './Folio'
import { Shape, Dispo } from './Cdc'
import { floorOf, Th } from './sort'
import FitBox from './FitBox'
import { slotsAt, resasOf } from '../lookup'

export const ACTS = [
  { k: 'spa', label: 'SPA', type: 'SPA', open: 6, close: 22, dur: 60, price: 50000 },
  { k: 'salle', label: 'Location de salle', type: 'Salle', open: 7, close: 22, dur: 240, price: 100000 },
  { k: 'nuit', label: 'Hôtel nuitée', type: 'Chambre', price: 0 },
  { k: 'resto', label: 'Restaurant', type: 'Table', open: 10, close: 23, dur: 120, price: 0 },
  { k: 'dayuse', label: 'Hôtel day use', type: 'Chambre', open: 8, close: 20, dur: 180, price: 40000 },
  { k: 'terrain', label: 'Tennis / Padel', type: 'Terrain', open: 6, close: 21, dur: 60, price: 30000 }]
const DAY = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const label = (d) => DAY[new Date(d + 'T12:00').getDay()] + '. ' + d.slice(8) + '/' + d.slice(5, 7)

const HELP = { resa: 'Réservation en attente d’arrhes', conf: 'Réservation confirmée, avec ou sans arrhes', opt: 'Réservation avec doute', expired: 'Date et heure limite dépassées : à supprimer ou à déplacer', web: 'Réservation en ligne (web, Booking…)', in: 'Client arrivé, note ouverte', paid: 'Départ avec facture payée intégralement', debt: 'Départ avec facture payée partiellement ou totalement impayée' }
export default function Timeline({ act, rooms, slots, db, cats, today, resas, bar, ix, viewBtn, sort, setSort, date, setDate, blocks, onBlock, onNew, onOpen, onNight }) {
  const [step, setStep] = useState(60)
  const [zoom, setZoom] = useState(100)
  const [filter, setFilter] = useState('')
  const ref = useRef(null), feet = useRef(null)
  const sync = (from, to) => { if (from.current && to.current && to.current.scrollLeft !== from.current.scrollLeft) to.current.scrollLeft = from.current.scrollLeft }
  const hours = Array.from({ length: act.close - act.open }, (_, i) => act.open + i)
  // à 100 % les heures remplissent exactement la largeur ; sur petit écran elles gardent 45 px et défilent
  const [fit, setFit] = useState(100 / 60)
  const ppm = (fit * zoom) / 100
  useLayoutEffect(() => {
    const el = ref.current
    const size = () => {
      const name = el.querySelector('.tl-name')
      if (name && el.clientWidth) setFit(Math.max(0.75, (el.clientWidth - name.offsetWidth - 3) / (hours.length * 60)))
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)
    ro.observe(document.body)
    window.addEventListener('resize', size)
    return () => { ro.disconnect(); window.removeEventListener('resize', size) }
  }, [hours.length, act.type])
  const width = hours.length * 60 * ppm
  const now = mgNow()
  const live = date === now.iso && now.min >= act.open * 60 && now.min <= act.close * 60
  useEffect(() => { if (ref.current && live) ref.current.scrollLeft = Math.max(0, (now.min - 90 - act.open * 60) * ppm) }, [act.k, date, zoom, now.min, fit])
  const at = (e, el) => Math.max(act.open * 60, Math.floor((act.open * 60 + (e.clientX - el.getBoundingClientRect().left) / ppm) / step) * step)
  const monday = addDays(date, -((new Date(date + 'T12:00').getDay() + 6) % 7))
  // colonne supplémentaire : lieu (restaurant) ou literie (hôtel)
  const extra = act.type === 'Table' ? ['Lieu', 'lieu'] : act.type === 'Chambre' ? ['Literie', 'form'] : null
  const lieu = !!extra
  const hotel = act.type === 'Chambre'
  // nuitées qui occupent la chambre ce jour-là (planning day use)
  const nights = (room, d) => (hotel ? resasOf(resas, room.id).map((r) => ({ r, span: nightSpan(r, d) })).filter((x) => x.span) : [])
  const catOf = (id) => cats.find((c) => c.id === id) || {}
  const NUM = { SPA: 'N° box', Salle: 'Nom salle', Table: 'N° tab', Chambre: 'N° #', Terrain: 'Terrain' }
  // disponibilités : par heure (pied du planning) et par jour (tableau du bas)
  const taken = (room, d, h) => slotsAt(slots, room.id, d).some((s) => s.h1 < (h + 1) * 60 && s.h2 > h * 60) || nights(room, d).some(({ span }) => span[0] < (h + 1) * 60 && span[1] > h * 60) || blockSpans(blocks, room.id, d).some(([a, b]) => a < (h + 1) * 60 && b > h * 60)
  const used = cats.filter((c) => rooms.some((r) => r.catId === c.id))
  const pax = (list) => list.reduce((a, r) => a + +r.places, 0)
  const free = hours.map((h) => new Set(rooms.filter((r) => !taken(r, date, h)).map((r) => r.id)))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const freeHours = week.map((d) => Object.fromEntries(rooms.map((r) => [r.id, hours.filter((h) => !taken(r, d, h)).length])))
  const rate = (i) => Math.round((100 * rooms.reduce((a, r) => a + freeHours[i][r.id], 0)) / (rooms.length * hours.length || 1))
  const tools = (
    <div className="cdc-tools"><button className="btn" aria-label="Jour précédent" onClick={() => setDate(addDays(date, -1))}>‹</button><button className="btn" onClick={() => setDate(today)}>Aujourd’hui</button><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><button className="btn" aria-label="Jour suivant" onClick={() => setDate(addDays(date, 1))}>›</button>
      <span>PAS</span>{[60, 15, 5, 1].map((s) => <button key={s} className={'btn' + (step === s ? ' blue' : '')} onClick={() => setStep(s)}>{s === 60 ? '1 h' : s + ' min'}</button>)}
      <input type="range" aria-label="Zoom" title={'Zoom ' + zoom + ' %'} min="100" max="300" step="20" value={zoom} onChange={(e) => setZoom(+e.target.value)} /><span>{zoom} %</span></div>
  )
  return (
    <>
      {bar && createPortal(<><select className="day-list" aria-label="Choisir le jour" value={date} onChange={(e) => setDate(e.target.value)}>{week.map((d) => <option key={d} value={d}>{label(d)} · {rooms.reduce((n, r) => n + slotsAt(slots, r.id, d).length, 0)} rés.</option>)}</select>{tools}</>, bar)}
      
      <div className="row"><span>STATUT</span><button className={'xs ' + (filter ? 'line' : 'dark')} onClick={() => setFilter('')}>Tous</button>{Object.entries(C).map(([k, [n, c]]) => <button key={k} title={HELP[k]} className={'xs ' + (filter === k ? 'dark' : 'line')} onClick={() => setFilter(k)}><i className="tl-sw" style={{ background: c }} />{n}</button>)}</div>
      <FitBox>
      <div className={'tl cdc tl-main' + (lieu ? ' lieu' : '') + (hotel ? ' etage' : '')} ref={ref} onScroll={() => sync(ref, feet)}>
        <div className="tl-row tl-head"><div className="tl-name"><span><Th k="name" label={NUM[act.type]} sort={sort} setSort={setSort} /></span><span><Th k="cat" label="Cat." sort={sort} setSort={setSort} /></span><span className="x"><Th k="form" label="Forme" sort={sort} setSort={setSort} /></span>{extra && <span className="x"><Th k={extra[1] === 'lieu' ? 'lieu' : 'lit'} label={extra[0]} sort={sort} setSort={setSort} /></span>}{hotel && <span className="x"><Th k="floor" label="Étage" sort={sort} setSort={setSort} /></span>}<span className="x"><Th k="places" label="Pers" sort={sort} setSort={setSort} /></span></div><div className="tl-track" style={{ width }}>{hours.map((h) => <span key={h} style={{ width: 60 * ppm }}>{String(h).padStart(2, '0')}H<small><em>15</em><em>30</em><em>45</em></small></span>)}</div></div>
        {rooms.map((room) => (
          <div className="tl-row" key={room.id}>
            <div className="tl-name"><b>{act.type === 'Table' ? room.name.replace('Table ', '') : room.name}</b><span className="cat" style={{ background: catOf(room.catId).color }}>{catOf(room.catId).code}</span><span className="x"><Shape room={room} /></span>{extra && <span className="x">{room[extra[1]]}</span>}{hotel && <span className="x">{floorOf(room)}</span>}<span className="x">{room.places}P</span></div>
            <div className="tl-track" style={{ width, backgroundSize: 15 * ppm + 'px 100%' }} onDoubleClick={(e) => e.target === e.currentTarget && onNew(room, date, at(e, e.currentTarget))} data-room={room.id} data-day={date} data-pas={step} data-open={act.open * 60} data-close={act.close * 60} data-step={step === 60 ? 15 : step}>
              {live && <i className="tl-now" style={{ left: (now.min - act.open * 60) * ppm }} />}
              {blockSpans(blocks, room.id, date).map(([x, y, k]) => { const a = Math.max(x, act.open * 60), b = Math.min(y, act.close * 60); return b > a && <button key={k.id} className="tl-bk blocked" style={{ left: (a - act.open * 60) * ppm, width: (b - a) * ppm }} title={k.reason + ' · ' + k.comment} onClick={() => onBlock(k)}><b>⛔ {k.reason}</b><small>{k.comment}</small></button> })}
              {nights(room, date).map(({ r, span }) => { const a = Math.max(span[0], act.open * 60), b = Math.min(span[1], act.close * 60); return b > a && <button key={r.id} className="tl-bk night" style={{ left: (a - act.open * 60) * ppm, width: (b - a) * ppm }} title={'Nuitée · ' + guest(r, db).label} onClick={() => onNight(room, r)}><b>🌙 NUITÉE · {guest(r, db).label}</b></button> })}
              {slotsAt(slots, room.id, date).filter((s) => (!filter || status(s, db, today) === filter)).map((old) => {
                // pendant le glissement, le bloc montre déjà sa nouvelle durée / heure
                const dragging = ix.preview?.id === old.id
                const s = dragging ? { ...old, ...ix.preview.next, room: old.room } : old
                const st = status(s, db, today)
                const g = guest(s, db), who = g.label + ' – ' + s.pers + 'P'
                return <button key={s.id} className={'tl-bk' + (dragging ? ' dragging' : '')} {...ix.bind(old, room)} onClick={() => onOpen(room, old)} aria-label={who + ' · ' + tm(s.h1) + ' – ' + tm(s.h2)}
                  style={{ left: (s.h1 - act.open * 60) * ppm, width: (s.h2 - s.h1) * ppm, background: C[st][1], color: st === 'paid' ? '#fff' : '#1f2937' }}><b>{FLAGS[g.fl] && <i className="fl" style={{ background: FLAGS[g.fl].bg }} />}{who}</b><small>{tm(s.h1)} – {tm(s.h2)}</small>{ix.handles(old, room)}</button>
              })}
            </div>
          </div>
        ))}
      </div>
      <div className={'tl cdc tl-under' + (lieu ? ' lieu' : '') + (hotel ? ' etage' : '')} ref={feet} onScroll={() => sync(feet, ref)}>
        <div className="tl-feet">
        <div className="tl-row tl-foot total"><div className="tl-name"><span>DISPO</span><span /><span className="x qty">{rooms.length}</span>{extra && <span className="x" />}{hotel && <span className="x" />}<span className="x">{pax(rooms)}P</span></div><div className="tl-track" style={{ width }}>{hours.map((h, i) => <span key={h} style={{ width: 60 * ppm }}><u>{free[i].size} / {pax(rooms.filter((r) => free[i].has(r.id)))}P</u></span>)}</div></div>
        {used.map((c) => { const list = rooms.filter((r) => r.catId === c.id); return (
          <div className="tl-row tl-foot" key={c.id}><div className="tl-name"><span /><span className="cat" style={{ background: c.color }}>{c.code}</span><span className="x qty" title={list.length + ' × ' + c.label}><Shape room={list[0]} />{list.length}</span>{extra && <span className="x" />}{hotel && <span className="x" />}<span className="x">{pax(list)}P</span></div>
            <div className="tl-track" style={{ width }}>{hours.map((h, i) => { const ok = list.filter((r) => free[i].has(r.id)); return <span key={h} style={{ width: 60 * ppm }} title={c.label + ' · ' + h + 'H : ' + ok.length + ' libre(s), ' + pax(ok) + ' pax'}><u className={ok.length ? '' : 'full'}>{ok.length} / {pax(ok)}P</u></span> })}</div></div>
        ) })}
        </div>
        <div className="tl-more">
        <Dispo rooms={rooms} cats={used} days={week.map((d) => label(d))} current={week.indexOf(date)} freeHours={freeHours} open={hours.length} />
        <p>Glisser sur des cases libres (au doigt : appui long) = réserver, Ctrl = plusieurs plages · survol = détails et boutons · glisser un bloc = déplacer · tirer un bord = prolonger ou réduire · double-clic = nouvelle réservation.</p>
        </div>
      </div>
      </FitBox>
    </>
  )
}
