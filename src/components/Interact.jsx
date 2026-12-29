// Actions communes à tous les plannings (comme le planning des thérapeutes) :
// détails au survol, boutons rapides, glisser pour déplacer, tirer un bord pour prolonger / réduire, toujours confirmé.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { addDays, ar, tm, settle, bookingAmt, FLAGS, byDay, versText } from '../data'
import { guest } from '../cdc'
import { slotsAt, resasOf } from '../lookup'
import { status, tableOf } from './Folio'
import { COLORS } from './slotColors'
import Phone from './Phone'

const fr = (d) => d.split('-').reverse().join('/')
const dm = (d) => d.slice(8) + '/' + d.slice(5, 7)
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5)
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5)
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const hourly = (r) => r.h1 != null
const moveable = (r) => r.st !== 'in' && r.st !== 'done'
const when = (r) => hourly(r) ? fr(r.from) + ' · ' + tm(r.h1) + ' – ' + tm(r.h2) : fr(r.from) + ' → ' + fr(addDays(r.from, r.nights)) + ' (' + r.nights + ' nuit' + (r.nights > 1 ? 's' : '') + ')'

const Ico = ({ children }) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>

export function useInteract({ db, setDb, rooms, resas, slots, save, boss, today, amount, clash, nightFree, open, say }) {
  const [hover, setHover] = useState(null)   // { r, room, rect }
  const [drag, setDrag] = useState(null)     // { id, next, x, y, label }
  const [ask, setAsk] = useState(null)       // boîte de confirmation / formulaire
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  // un défilement déplace les blocs : on referme l'infobulle
  useEffect(() => {
    if (!hover) return
    const hide = () => setHover(null)
    window.addEventListener('scroll', hide, true)
    return () => window.removeEventListener('scroll', hide, true)
  }, [hover])

  const keep = () => clearTimeout(timer.current)
  const leave = () => { keep(); timer.current = setTimeout(() => setHover(null), 180) }
  const nameOf = (r) => guest(r, db).label
  const roomOf = (id) => rooms.find((x) => x.id === id)
  const free = (r) => (hourly(r) ? !clash(r) : nightFree(r))

  // enregistre le changement et met à jour le ticket déjà ouvert par le check-in
  const apply = (r, next) => {
    const key = hourly(r) ? 'slots' : 'resas'
    const list = hourly(r) ? slots : resas
    save({ [key]: list.map((x) => (x.id === r.id ? { ...x, ...next } : x)) })
    if (!r.sale) return
    const n = { ...r, ...next }
    setDb((p) => ({
      ...p, sales: (p.sales || []).map((s) => {
        if (s.id !== r.sale || s.fct) return s
        if (hourly(r)) {
          const qty = Math.round((n.h2 - n.h1) / 6) / 10
          // sur une note continue, on ne modifie que la ligne de cette réservation
          const time = hhmm(r.h1) + ' – ' + hhmm(r.h2)
          const at = s.lines.findIndex((l) => l.pid === 'htl' && l.label.startsWith(dm(r.from) + ' · ' + tableOf(roomOf(r.room)) + ' · ' + time))
          return { ...s, lines: s.lines.map((l, i) => (i === at ? { ...l, qty, label: l.label.replace(time, hhmm(n.h1) + ' – ' + hhmm(n.h2)) } : l)) }
        }
        const before = Array.from({ length: r.nights }, (_, i) => dm(addDays(r.from, i)))
        const after = Array.from({ length: n.nights }, (_, i) => dm(addDays(n.from, i)))
        const last = before[before.length - 1] + ' · '
        const night = s.lines.find((l) => l.pid === 'htl' && l.label.startsWith(last + tableOf(roomOf(r.room)) + ' · ')) || s.lines.find((l) => l.pid === 'htl' && l.label.startsWith(last))
        if (!night) return s
        const kept = s.lines.filter((l) => !(l.pid === 'htl' && before.includes(l.label.slice(0, 5)) && !after.includes(l.label.slice(0, 5)) && l.label.slice(5) === night.label.slice(5)))
        const added = after.filter((d) => !before.includes(d)).map((d) => ({ ...night, label: d + night.label.slice(5) }))
        return { ...s, lines: [...kept, ...added] }
      })
    }))
  }

  // vérifications puis confirmation d'un déplacement ou d'un changement de durée
  const propose = (r, next, kind) => {
    const n = { ...r, ...next }
    const sale = (db.sales || []).find((s) => s.id === r.sale)
    if (sale?.fct) return say('Facture déjà émise : modification impossible.', 'err')
    if (!free(n)) return say('Créneau occupé ou bloqué.', 'err')
    const paid = (r.arr || []).reduce((a, x) => a + +x.a, 0)
    if (paid > amount(n, roomOf(n.room))) return say('Les arrhes versées dépassent le nouveau montant.', 'err')
    const longer = hourly(r) ? n.h2 - n.h1 > r.h2 - r.h1 : n.nights > r.nights
    const title = kind === 'move' ? 'DÉPLACEMENT' : longer ? 'PROLONGATION' : 'RÉDUCTION'
    setAsk({
      title, who: nameOf(r),
      big: hourly(n) ? 'De ' + tm(n.h1) + ' à ' + tm(n.h2) : 'Du ' + fr(n.from) + ' au ' + fr(addDays(n.from, n.nights)),
      note: roomOf(r.room)?.name + ' · ' + when(r) + '  →  ' + roomOf(n.room)?.name + ' · ' + when(n),
      price: ar(amount(r, roomOf(r.room))) + ' → ' + ar(amount(n, roomOf(n.room))),
      yes: () => { apply(r, next); say(title[0] + title.slice(1).toLowerCase() + ' validée.') }
    })
  }

  // ---------- glisser ----------
  const begin = (r, room, mode) => (e) => {
    if (!boss || e.button !== 0 || e.pointerType === 'touch') return
    if (mode === 'move' ? !moveable(r) : r.st === 'done') return
    e.stopPropagation(); e.preventDefault()
    keep(); setHover(null)
    const x0 = e.clientX, y0 = e.clientY
    const track = e.currentTarget.closest('.tl-track')
    const cellDay = (ev) => {
      const c = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-room][data-day]')
      if (!c) return null
      const b = c.getBoundingClientRect(), span = +c.dataset.span || 1
      return { room: c.dataset.room, day: addDays(c.dataset.day, Math.max(0, Math.min(span - 1, Math.floor((ev.clientX - b.left) / (b.width / span))))) }
    }
    const start = track ? null : cellDay(e)
    const compute = (ev) => {
      if (track) {
        const o = +track.dataset.open, c = +track.dataset.close, step = +track.dataset.step
        const d = Math.round((ev.clientX - x0) / (track.getBoundingClientRect().width / (c - o)) / step) * step
        if (mode === 'l') return { h1: Math.max(o, Math.min(r.h2 - Math.min(step, 15), r.h1 + d)) }
        if (mode === 'r') return { h2: Math.min(c, Math.max(r.h1 + Math.min(step, 15), r.h2 + d)) }
        const dur = r.h2 - r.h1, h1 = Math.max(o, Math.min(c - dur, r.h1 + d))
        const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.tl-track[data-room]')
        return { h1, h2: h1 + dur, room: row ? row.dataset.room : r.room }
      }
      const at = cellDay(ev)
      if (!at || !start) return null
      const end = addDays(r.from, r.nights)
      if (mode === 'r') return { nights: Math.max(1, daysBetween(r.from, at.day) + 1) }
      if (mode === 'l') { const from = at.day < end ? at.day : addDays(end, -1); return { from, nights: daysBetween(from, end) } }
      return { room: at.room, from: addDays(r.from, daysBetween(start.day, at.day)) }
    }
    let next = null, moved = false
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return
      moved = true
      next = compute(ev) || next
      if (next) { const n = { ...r, ...next }; setDrag({ id: r.id, next, x: ev.clientX, y: ev.clientY, label: (roomOf(n.room)?.name || '') + ' · ' + when(n), bad: !free(n) }) }
    }
    const stop = (ev) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop)
      setDrag(null)
      if (!moved) return
      // le clic qui suit un glissement ne doit pas ouvrir la réservation
      const eat = (c) => { c.stopPropagation(); c.preventDefault() }
      window.addEventListener('click', eat, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', eat, true), 60)
      if (ev.type === 'pointerup' && next && Object.entries(next).some(([k, v]) => r[k] !== v)) propose(r, next, mode === 'move' ? 'move' : 'size')
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop)
  }

  // ---------- boutons rapides ----------
  const elsewhere = (r, mode) => {
    const from = mode === 'dup' ? addDays(r.from, hourly(r) ? 1 : r.nights) : r.from
    setAsk({ title: mode === 'dup' ? 'DUPLIQUER' : 'DÉPLACER', who: nameOf(r), r, mode, form: { room: r.room, from, h1: hourly(r) ? hhmm(r.h1) : '' }, err: '' })
  }
  const submitElsewhere = () => {
    const { r, mode, form } = ask
    const next = { room: form.room, from: form.from }
    if (hourly(r)) { next.h1 = toMin(form.h1); next.h2 = next.h1 + r.h2 - r.h1 }
    const n = { ...r, ...next, ...(mode === 'dup' ? { id: uid(), st: 'resa', arr: [], sale: undefined, no: undefined, due: false } : {}) }
    const bad = !form.from || (hourly(r) && !(n.h2 <= 1440)) ? 'Date ou heure invalide.' : !free(n) ? 'Créneau occupé ou bloqué.' : ''
    if (bad) return setAsk({ ...ask, err: bad })
    if (mode === 'move') return propose(r, next, 'move')
    const key = hourly(r) ? 'slots' : 'resas'
    save({ [key]: [...(hourly(r) ? slots : resas), n] })
    setAsk(null); say('Réservation dupliquée : ' + when(n))
  }
  const remove = (r) => {
    if (!moveable(r)) return say('Impossible après le check-in.', 'err')
    if ((r.arr || []).length) return say('Des arrhes existent : retirez-les d’abord dans la réservation.', 'err')
    setAsk({ title: 'SUPPRESSION', who: nameOf(r), big: when(r), note: roomOf(r.room)?.name, yes: () => { const key = hourly(r) ? 'slots' : 'resas'; save({ [key]: (hourly(r) ? slots : resas).filter((x) => x.id !== r.id) }); say('Réservation supprimée.') } })
  }

  // propriétés à poser sur un bloc de réservation
  const bind = (r, room) => ({
    onPointerEnter: (e) => { if (e.pointerType !== 'mouse' || drag) return; keep(); const cs = getComputedStyle(e.currentTarget); setHover({ r, room, rect: e.currentTarget.getBoundingClientRect(), bg: cs.backgroundColor, fg: cs.color }) },
    onPointerLeave: leave,
    onPointerDown: begin(r, room, 'move')
  })
  const handles = (r, room) => boss && r.st !== 'done' && <>
    <i className="ix-rz l" title="Tirer pour modifier le début" onPointerDown={begin(r, room, 'l')} onClick={(e) => e.stopPropagation()} />
    <i className="ix-rz r" title="Tirer pour prolonger ou réduire" onPointerDown={begin(r, room, 'r')} onClick={(e) => e.stopPropagation()} />
  </>

  let tip = null
  if (hover && !drag && !ask) {
    const { r: old, room, rect, bg, fg } = hover
    const r = (hourly(old) ? slotsAt(slots, old.room, old.from) : resasOf(resas, old.room)).find((x) => x.id === old.id) || old
    const g = guest(r, db), st = status(r, db, today), cl = db.clients.find((c) => c.id === r.cl)
    const sale = (db.sales || []).find((s) => s.id === r.sale)
    const total = sale ? bookingAmt(sale) : amount(r, room)
    const s = sale ? settle(sale, total) : null
    const arrhes = s ? s.arr : (r.arr || []).reduce((a, x) => a + +x.a, 0)
    const reste = s ? s.reste : st === 'paid' ? 0 : Math.max(0, total - arrhes)
    const row = (k, v) => <div className="rw"><span>{k}</span><b>{v}</b></div>
    const W = 300, H = 330
    const top = rect.bottom + 8 + H < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - H - 36)
    const act = (title, onClick, icon, cls) => <button type="button" className={cls} title={title} aria-label={title} onClick={() => { setHover(null); onClick() }}><Ico>{icon}</Ico></button>
    tip = <>
      {boss && <div className="ix-acts" style={{ left: Math.max(4, Math.min(rect.left, window.innerWidth - 180)), top: Math.max(2, rect.top - 22) }} onPointerEnter={keep} onPointerLeave={leave}>
        {r.st !== 'done' && act(r.st === 'in' ? 'Faire le check-out' : 'Faire le check-in', () => open(room, r), <path d="M5 12l4.5 4.5L19 7" />)}
        {act('Dupliquer', () => elsewhere(r, 'dup'), <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>)}
        {moveable(r) && act('Déplacer vers un autre jour', () => elsewhere(r, 'move'), <><rect x="3" y="5" width="14" height="14" rx="2" /><path d="M3 10h14M8 3v4M12 3v4M19 12l3 3-3 3M22 15h-7" /></>)}
        {act('Modifier', () => open(room, r), <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></>)}
        {moveable(r) && act('Supprimer', () => remove(r), <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, 'del')}
      </div>}
      <div className="ix-tip" role="tooltip" style={{ left: Math.max(8, Math.min(rect.left, window.innerWidth - W - 8)), top, width: W, background: bg || COLORS[st][1], borderColor: bg || COLORS[st][1], color: fg || '#111' }}>
        <div className="tn">{FLAGS[g.fl] && <i style={{ background: FLAGS[g.fl].bg }} />}<b>{g.label}</b><em style={{ background: bg || COLORS[st][1], color: fg || '#111', border: '1px solid currentColor' }}>{COLORS[st][0]}</em></div>
        {row('Téléphone', cl?.tel || r.tel ? <Phone tel={cl?.tel || r.tel} /> : '—')}
        {FLAGS[g.fl] && row('Nationalité', FLAGS[g.fl].lab)}
        {hourly(r) ? <>{row('Date', fr(r.from))}{row('Horaire', tm(r.h1) + ' – ' + tm(r.h2) + ' (' + Math.round((r.h2 - r.h1) / 6) / 10 + ' h)')}</> : <>{row('Arrivée', fr(r.from))}{row('Départ', fr(addDays(r.from, r.nights)))}{row('Nuitées', r.nights)}</>}
        {row(room.type === 'Chambre' ? 'Chambre' : 'Ressource', room.name)}
        {row('Personnes', r.pers || 1)}
        {r.note && row('Note', r.note)}
        {r.no && row('Devis', r.no)}
        <hr />
        {row('Montant', ar(total))}
        {row('Arrhes', ar(arrhes))}
        {byDay(sale ? sale.arrhes : r.arr).map((x, i) => <div className="rw det" key={i}><span>{x.no && x.no + ' · '}{versText('Arrhes', x)}</span><b>{ar(+x.a)}</b></div>)}
        <div className="rw tot"><span>Reste à payer</span><b>{ar(reste)}</b></div>
        {sale && row('Ticket', sale.tk)}
      </div>
    </>
  }

  const ui = createPortal(<>
    {tip}
    {drag && <div className={'ix-ghost' + (drag.bad ? ' bad' : '')} style={{ left: Math.min(drag.x + 14, window.innerWidth - 320), top: drag.y + 16 }}>{drag.bad ? '⛔ ' : ''}{drag.label}</div>}
    {ask && <div className="ix-back" onPointerDown={(e) => e.target === e.currentTarget && setAsk(null)}>
      <div className="ix-box" role="alertdialog" aria-label={ask.title}>
        <h2>{ask.title}</h2>
        {ask.form ? <form onSubmit={(e) => { e.preventDefault(); submitElsewhere() }}>
          <p><b>{ask.who}</b></p>
          <label>Ressource<select value={ask.form.room} onChange={(e) => setAsk({ ...ask, err: '', form: { ...ask.form, room: e.target.value } })}>{rooms.filter((x) => x.type === roomOf(ask.r.room)?.type && x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label>Date<input type="date" required value={ask.form.from} onChange={(e) => setAsk({ ...ask, err: '', form: { ...ask.form, from: e.target.value } })} /></label>
          {hourly(ask.r) && <label>Heure de début<input type="time" required value={ask.form.h1} onChange={(e) => setAsk({ ...ask, err: '', form: { ...ask.form, h1: e.target.value } })} /></label>}
          {ask.err && <p className="err" role="alert">{ask.err}</p>}
          <div className="ix-btns"><button className="yes">VALIDER</button><button type="button" className="no" onClick={() => setAsk(null)}>ANNULER</button></div>
        </form> : <>
          <p>Validez-vous {ask.title === 'SUPPRESSION' ? 'la suppression de la' : 'la'} réservation de <b>{ask.who}</b> ?</p>
          <p className="big">{ask.big}</p>
          <p className="note">{ask.note}</p>
          {ask.price && <p className="note">Montant : {ask.price}</p>}
          <div className="ix-btns"><button type="button" className="yes" autoFocus onClick={() => { ask.yes(); setAsk(null) }}>OUI</button><button type="button" className="no" onClick={() => setAsk(null)}>NON</button></div>
        </>}
      </div>
    </div>}
  </>, document.body)

  return { bind, handles, ui, preview: drag }
}
