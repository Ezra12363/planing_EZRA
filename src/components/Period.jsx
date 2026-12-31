import { useRef } from 'react'
// Vues « période » d'un planning : semaine, quinzaine, 3 semaines, mois, trimestre, semestre, année
import FitBox from './FitBox'
import { addDays, mondayOf, MONTHS, FLAGS, tm } from '../data'
import { guest, blockSpans } from '../cdc'
import { status } from './Folio'
import { COLORS } from './slotColors'
import { Th } from './sort'
import { slotsAt, resasOf } from '../lookup'

const DOW = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const dm = (d) => d.slice(8) + '/' + d.slice(5, 7)
const cap = (s) => s[0].toUpperCase() + s.slice(1)

export default function Period({ act, rooms, slots, resas, blocks, cats, db, today, days, onDay, onOpen, ix, sort, setSort }) {
  const top = useRef(null), foot = useRef(null)
  const night = act.k === 'nuit'
  const itemsOf = (room, day) => night
    ? resasOf(resas, room.id).filter((r) => day >= r.from && day < addDays(r.from, r.nights))
    : [...slotsAt(slots, room.id, day)].sort((a, b) => a.h1 - b.h1)
  // colonnes : un jour, puis une semaine (trimestre), puis un mois (semestre, année)
  const unit = days.length <= 31 ? 'day' : days.length <= 92 ? 'week' : 'month'
  const cols = []
  for (const day of days) {
    const key = unit === 'day' ? day : unit === 'week' ? mondayOf(day) : day.slice(0, 7)
    const last = cols[cols.length - 1]
    if (last?.key === key) last.days.push(day)
    else cols.push({ key, days: [day] })
  }
  const head = (c) => unit === 'month' ? cap(MONTHS[+c.key.slice(5) - 1]) + ' ' + c.key.slice(0, 4)
    : unit === 'week' ? <>Sem. du<br />{dm(c.days[0])}</> : <>{DOW[new Date(c.key + 'T12:00').getDay()]}<br />{dm(c.key)}</>
  const months = []
  for (const c of cols) {
    const k = c.days[0].slice(0, 7), last = months[months.length - 1]
    if (last?.k === k) last.n++
    else months.push({ k, n: 1 })
  }
  const detail = days.length <= 7, pills = days.length <= 21
  const open = night ? 1 : (act.close - act.open) * 60
  const rate = (room, list) => {
    const used = list.reduce((a, d) => a + itemsOf(room, d).reduce((n, x) => n + (night ? 1 : x.h2 - x.h1), 0), 0)
    return Math.min(100, Math.round((100 * used) / (list.length * open || 1)))
  }
  const count = (list) => rooms.reduce((a, r) => a + list.reduce((n, d) => n + itemsOf(r, d).length, 0), 0)
  const colW = detail ? 128 : 40
  const width = { tableLayout: 'fixed', minWidth: 160 + cols.length * colW }
  const colgroup = <colgroup><col style={{ width: 160 }} />{cols.map((c) => <col key={c.key} />)}</colgroup>
  const who = (x) => guest(x, db)

  return (
    <FitBox><div className="rs-scroll prd-scroll" ref={top} onScroll={(e) => { foot.current.scrollLeft = e.currentTarget.scrollLeft }}>
      <table className={'prd' + (detail ? ' detail' : '')} style={width}>
        {colgroup}
        <thead>
          <tr><th rowSpan={2} className="res"><Th k="name" label={night ? 'Chambre' : 'Ressource'} sort={sort} setSort={setSort} /> <Th k="cat" label="Cat." sort={sort} setSort={setSort} /> <Th k="places" label="Pers" sort={sort} setSort={setSort} /></th>{months.map((m) => <th key={m.k} colSpan={m.n} className="mo">{cap(MONTHS[+m.k.slice(5) - 1])} {m.k.slice(0, 4)}</th>)}</tr>
          <tr>{cols.map((c) => <th key={c.key} className={c.days.includes(today) ? 'now' : ''}><button type="button" title="Voir cette journée" onClick={() => onDay(c.days.includes(today) ? today : c.days[0])}>{head(c)}</button></th>)}</tr>
        </thead>
        <tbody>
          {rooms.map((room) => (
            <tr key={room.id}>
              <th className="res"><b>{room.name}</b><small><i style={{ background: cats.find((c) => c.id === room.catId)?.color }} />{cats.find((c) => c.id === room.catId)?.code} · {room.places}P</small></th>
              {cols.map((c) => {
                if (!pills) {
                  const n = c.days.reduce((a, d) => a + itemsOf(room, d).length, 0), p = rate(room, c.days)
                  return <td key={c.key} data-room={unit === 'day' && !night ? room.id : undefined} data-day={c.key} className="heat" style={{ '--p': p + '%' }} title={room.name + ' · ' + n + ' réservation(s) · ' + p + ' % occupé'} onClick={() => onDay(c.days[0])}>{n ? <><b>{n}</b><small>{p} %</small></> : ''}</td>
                }
                const day = c.key
                return (
                  <td key={c.key} data-room={room.id} data-day={day} onClick={() => onDay(day)}>
                    {blockSpans(blocks, room.id, day).map(([a, b, k]) => <div key={k.id} className="chip blk" title={k.reason + ' · ' + k.comment}>⛔ {detail ? k.reason : ''}</div>)}
                    {itemsOf(room, day).map((x) => {
                      const st = status(x, db, today), g = who(x), time = night ? '' : tm(x.h1)
                      return (
                        <button type="button" key={x.id} className="chip" style={{ background: COLORS[st][1], color: st === 'paid' ? '#fff' : '#1f2937' }}
                          aria-label={g.label} {...ix.bind(x, room)}
                          onClick={(e) => { e.stopPropagation(); onOpen(room, x) }}>
                          {detail ? <>{time && <em>{time}</em>} {FLAGS[g.fl] && <i className="fl" style={{ background: FLAGS[g.fl].bg }} />}{g.label}</> : night ? '●' : time.slice(0, 2) + 'h'}
                        </button>
                      )
                    })}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="pms-footscroll" ref={foot} onScroll={(e) => { top.current.scrollLeft = e.currentTarget.scrollLeft }}>
      <table className={'prd' + (detail ? ' detail' : '')} style={width}>
        {colgroup}
        <tfoot><tr><th className="res">Réservations</th>{cols.map((c) => <th key={c.key}>{count(c.days)}</th>)}</tr>
          <tr><th className="res">Occupation</th>{cols.map((c) => <th key={c.key}>{Math.round(rooms.reduce((a, r) => a + rate(r, c.days), 0) / (rooms.length || 1))} %</th>)}</tr></tfoot>
      </table>
    </div></FitBox>
  )
}
