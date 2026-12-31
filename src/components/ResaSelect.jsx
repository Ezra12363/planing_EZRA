import { useEffect, useRef, useState } from 'react'
import { PhoneInput } from './Phone'

// Prise de réservation à la souris ou au doigt (appui long), sur tous les plannings.
// Ctrl (ou « Ajouter une plage » sur tablette) = plusieurs plages avant de confirmer.
//  - grille des nuitées  : td.cell[data-room][data-day]
//  - planning par heure  : .tl-track[data-room]
//  - vues semaine / mois : .prd td[data-room][data-day]
const add = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const fr = (d) => d.slice(8) + '/' + d.slice(5, 7)
const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5)
const GRID = '.pms.cdc td.cell, .tl.cdc .tl-track[data-room], .prd td[data-room]'
const kindOf = (el) => (el.classList.contains('tl-track') ? 'time' : el.closest('.prd') ? 'period' : 'night')
const between = (list, a, b) => { const i = list.indexOf(a), j = list.indexOf(b); return i < 0 || j < 0 ? [b] : list.slice(Math.min(i, j), Math.max(i, j) + 1) }
const span = (a, b) => { const [x, y] = a < b ? [a, b] : [b, a], out = []; for (let d = x; d <= y && out.length < 400; d = add(d, 1)) out.push(d); return out }
// réunit des intervalles puis retire les heures occupées
const freeParts = (wanted, busy) => {
  const merged = [...wanted].sort((a, b) => a[0] - b[0]).reduce((out, [a, b]) => {
    const last = out[out.length - 1]
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else out.push([a, b])
    return out
  }, [])
  return busy.reduce((parts, [x, y]) => parts.flatMap(([a, b]) => (y <= a || x >= b ? [[a, b]] : [[a, x], [y, b]].filter(([c, d]) => d > c))), merged)
}

export default function ResaSelect({ enabled, night, act, rooms, clients, free, busy, onCreate, nat, onClient, note }) {
  const [picks, setPicks] = useState([])
  const [ask, setAsk] = useState(false)
  const [cl, setCl] = useState('')
  const [same, setSame] = useState(false)
  const [nc, setNc] = useState({})        // choix « note en continu » ligne par ligne
  const [hours, setHours] = useState(null)
  const [nw, setNw] = useState(null)      // création rapide d'un client
  const [out, setOut] = useState([])      // lignes retirées de la sélection
  const addNew = () => {
    const last = nw.last.trim(), first = nw.first.trim()
    const id = 'c' + Date.now().toString(36)
    onClient({ visits: 0, ca: 0, fav: 'cash', quality: 'NOUVEAU CLIENT', ...nw, id, last, first, name: [last, first].filter(Boolean).join(' ') })
    setCl(id); setNw(null)
  }
  const nwOk = nw && nw.civ && nw.last.trim() && nw.tel.replace(/^\+\d+\s*/, '').trim() && nw.fl && nw.sex
  const drag = useRef(null)
  const data = useRef({})
  data.current = { rooms, picks, ask, busy }

  const paint = (list) => {
    document.querySelectorAll('.sel-box').forEach((x) => x.remove())
    document.querySelectorAll(GRID).forEach((el) => {
      const kind = kindOf(el), room = el.dataset.room
      if (kind === 'time') {
        const o = +el.dataset.open, len = +el.dataset.close - o
        const res = data.current.rooms.find((r) => r.id === room)
        const wanted = list.filter((p) => p.kind === 'time' && p.day === el.dataset.day && p.rooms.includes(room)).map((p) => [p.t1, p.t2])
        ;(res ? freeParts(wanted, data.current.busy(res, el.dataset.day)) : []).forEach(([t1, t2]) => {
          const box = document.createElement('i')
          box.className = 'sel-box'
          box.style.left = (100 * (t1 - o)) / len + '%'
          box.style.width = (100 * (t2 - t1)) / len + '%'
          box.textContent = hm(t1) + ' – ' + hm(t2)
          el.appendChild(box)
        })
      } else {
        const own = Array.from({ length: +el.dataset.span || 1 }, (_, i) => add(el.dataset.day, i))
        el.classList.toggle('sel', !el.classList.contains('stay') && list.some((p) => p.kind === kind && p.rooms.includes(room) && own.some((d) => p.days.includes(d))))
      }
    })
  }

  useEffect(() => {
    if (!enabled) return
    let timer = null
    // ce que désigne le pointeur : ressource + jour, ou ressource + tranche horaire
    const read = (el, x, kind) => {
      const node = el?.closest?.(GRID)
      if (!node || (kind && kindOf(node) !== kind)) return null
      const k = kindOf(node), box = node.getBoundingClientRect(), ratio = Math.min(0.9999, Math.max(0, (x - box.left) / box.width))
      if (k === 'time') {
        const o = +node.dataset.open, pas = +node.dataset.pas
        const t = o + Math.floor((ratio * (+node.dataset.close - o)) / pas) * pas
        return { kind: k, room: node.dataset.room, day: node.dataset.day, t, pas, close: +node.dataset.close }
      }
      return { kind: k, room: node.dataset.room, day: add(node.dataset.day, Math.floor(ratio * (+node.dataset.span || 1))) }
    }
    const pickOf = (a, b) => {
      const ids = data.current.rooms.map((r) => r.id)
      return a.kind === 'time'
        ? { kind: a.kind, rooms: between(ids, a.room, b.room), day: a.day, t1: Math.min(a.t, b.t), t2: Math.min(a.close, Math.max(a.t, b.t) + a.pas) }
        : { kind: a.kind, rooms: between(ids, a.room, b.room), days: span(a.day, b.day) }
    }
    const current = () => [...data.current.picks, pickOf(drag.current.start, drag.current.cur)]
    const down = (e) => {
      if (data.current.ask || e.button !== 0 || e.target.closest?.('.rsv, .du, .tl-bk, .chip')) return
      const start = read(e.target, e.clientX)
      if (!start) return
      const touch = e.pointerType === 'touch'
      drag.current = { start, cur: start, x: e.clientX, y: e.clientY, live: !touch, moved: false }
      // au doigt : appui long, sinon le geste sert à faire défiler
      if (touch) timer = setTimeout(() => { if (!drag.current) return; drag.current.live = drag.current.moved = true; paint(current()); navigator.vibrate?.(30) }, 350)
    }
    const move = (e) => {
      const g = drag.current
      if (!g) return
      const far = Math.hypot(e.clientX - g.x, e.clientY - g.y)
      if (!g.live) { if (far > 10) { clearTimeout(timer); drag.current = null } return }
      const p = read(document.elementFromPoint(e.clientX, e.clientY), e.clientX, g.start.kind)
      if (p) g.cur = p
      // par jour : il faut changer de case ; par heure : quelques pixels suffisent
      if (far > 6 || g.cur.room !== g.start.room || g.cur.day !== g.start.day) g.moved = true
      if (g.moved) paint(current())
    }
    const up = (e) => {
      clearTimeout(timer)
      const g = drag.current
      if (!g) return
      const ctrl = e.ctrlKey || e.metaKey
      if (g.live && (g.moved || ctrl)) {
        // Ctrl + clic sur une case déjà choisie : on la retire
        const at = g.start
        const has = (p) => p.kind === at.kind && p.days && p.rooms.includes(at.room) && p.days.includes(at.day)
        const next = ctrl && !g.moved && data.current.picks.some(has)
          ? data.current.picks.flatMap((p) => (has(p)
            ? [{ ...p, rooms: p.rooms.filter((x) => x !== at.room) }, { ...p, rooms: [at.room], days: p.days.filter((d) => d !== at.day) }].filter((q) => q.rooms.length && q.days.length)
            : [p]))
          : current()
        setPicks(next)
        if (!ctrl) setAsk(true)
        // le clic qui suit ne doit pas ouvrir une autre fenêtre
        const stop = (ev) => { ev.stopPropagation(); ev.preventDefault() }
        window.addEventListener('click', stop, true)
        setTimeout(() => window.removeEventListener('click', stop, true), 50)
      }
      drag.current = null
    }
    const cancel = () => { clearTimeout(timer); drag.current = null; paint(data.current.picks) }
    const noScroll = (e) => { if (drag.current?.live) e.preventDefault() }
    const noMenu = (e) => { if (drag.current?.live && e.target.closest?.(GRID)) e.preventDefault() }
    const key = (e) => {
      if ((e.key === 'Control' || e.key === 'Meta') && data.current.picks.length) setAsk(true)
      if (e.key === 'Escape' && !data.current.ask) setPicks([])
    }
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', cancel], ['contextmenu', noMenu], ['keyup', key]]
    on.forEach(([k, f]) => window.addEventListener(k, f))
    window.addEventListener('touchmove', noScroll, { passive: false })
    return () => { clearTimeout(timer); drag.current = null; on.forEach(([k, f]) => window.removeEventListener(k, f)); window.removeEventListener('touchmove', noScroll) }
  }, [enabled])

  // la sélection reste visible après chaque nouvel affichage du planning
  useEffect(() => { if (!drag.current) paint(picks) })
  useEffect(() => () => paint([]), [])

  const close = () => { setPicks([]); setAsk(false); setCl(''); setSame(false); setNc({}); setHours(null); setNw(null); setOut([]) }
  if (!ask) return null

  const periodPick = picks.some((p) => p.kind === 'period')
  const [from, to] = hours || (act.k === 'nuit' ? ['', ''] : [hm(act.open * 60), hm(Math.min(act.close * 60, act.open * 60 + act.dur))])
  const hoursOk = !periodPick || (toMin(to) > toMin(from) && toMin(from) >= act.open * 60 && toMin(to) <= act.close * 60)
  const lines = () => {
    const found = {}   // ressource|jour
    picks.forEach((p) => rooms.filter((r) => p.rooms.includes(r.id)).forEach((room) => {
      (p.kind === 'time' ? [p.day] : p.days).forEach((day) => {
        const x = (found[room.id + '|' + day] ||= { room, day, wanted: [] })
        if (p.kind === 'time') x.wanted.push([p.t1, p.t2])
        if (p.kind === 'period' && hoursOk) x.wanted.push([toMin(from), toMin(to)])
      })
    }))
    const all = Object.values(found).sort((a, b) => rooms.indexOf(a.room) - rooms.indexOf(b.room) || a.day.localeCompare(b.day))
    if (night) return all.filter((x) => free(x.room, x.day)).reduce((out, { room, day }) => {
      const last = out[out.length - 1]
      if (last && last.room === room && add(last.from, last.nights) === day) last.nights++
      else out.push({ room, from: day, nights: 1 })
      return out
    }, [])
    return all.flatMap(({ room, day, wanted }) => freeParts(wanted, busy(room, day)).filter(([a, b]) => b - a >= Math.min(15, wanted[0][1] - wanted[0][0]))
      .map(([h1, h2]) => ({ room, from: day, nights: 1, h1, h2 })))
  }
  const keyOf = (l) => l.room.id + '|' + l.from + '|' + (l.h1 ?? '')
  const list = lines().filter((l) => !out.includes(keyOf(l)))
  const many = list.length > 1
  const ncOf = (l) => many && (nc[keyOf(l)] ?? same)   // une seule personne : OUI par défaut
  const setAll = (v) => setNc(Object.fromEntries(list.map((l) => [keyOf(l), v])))
  return (
    <div className="rs-modal"><div className="rs-box" role="dialog" aria-modal="true" aria-label="Confirmer la réservation">
      <h3>Confirmer la réservation{!night && ' · ' + act.label}</h3>
      {periodPick && <div className="rs-hours">
        <label>De <input type="time" value={from} onChange={(e) => setHours([e.target.value, to])} /></label>
        <label>à <input type="time" value={to} onChange={(e) => setHours([from, e.target.value])} /></label>
      </div>}
      {!hoursOk && <p role="alert">Choisissez des heures entre {hm(act.open * 60)} et {hm(act.close * 60)}.</p>}
      {hoursOk && list.length === 0 && <p>Rien de libre dans la sélection.</p>}
      {list.length > 0 && <div className="rs-lines"><table className="lst">
        <thead><tr><th>{night ? 'Chambre' : 'Ressource'}</th><th>{night ? 'Arrivée → départ' : 'Date'}</th><th>{night ? 'Nuitées' : 'Heures'}</th>
          {many && <th><label title="Note en continu"><input type="checkbox" aria-label="Note en continu pour toutes les lignes" checked={list.every(ncOf)} onChange={(e) => setAll(e.target.checked)} /> NC</label></th>}<th /></tr></thead>
        <tbody>{list.map((l) => <tr key={keyOf(l)}>
          <td><b>{l.room.name}</b>{night && note(l.room, l.from, l.nights) && <small className="rs-warn">⚠ {note(l.room, l.from, l.nights)}</small>}</td>
          <td>{night ? fr(l.from) + ' → ' + fr(add(l.from, l.nights)) : fr(l.from)}</td>
          <td>{night ? l.nights : hm(l.h1) + ' – ' + hm(l.h2)}</td>
          {many && <td><label><input type="checkbox" aria-label={'Note en continu ' + l.room.name} checked={ncOf(l)} onChange={(e) => setNc({ ...nc, [keyOf(l)]: e.target.checked })} /> {ncOf(l) ? 'OUI' : 'NON'}</label></td>}
          <td>{many && <button type="button" className="rs-del" aria-label={'Retirer ' + l.room.name} title="Retirer de la sélection" onClick={() => setOut([...out, keyOf(l)])}>✕</button>}</td>
        </tr>)}</tbody>
      </table></div>}
      <label className="fld">Client *<select value={cl} onChange={(e) => setCl(e.target.value)}><option value="">— choisir —</option>{clients.map((c) => <option key={c.id} value={c.id}>{[c.civ, c.name].filter(Boolean).join(' ')}</option>)}</select></label>
      {!nw && <button type="button" className="btn" onClick={() => { setCl(''); setNw({ civ: '', last: '', first: '', tel: '', fl: nat[0]?.k || 'MG', sex: '' }) }}>+ Nouveau client</button>}
      {nw && <div className="rs-new">
        <label className="fld">Titre *<select value={nw.civ} onChange={(e) => { const civ = e.target.value; setNw({ ...nw, civ, sex: civ === 'M.' ? 'H' : civ === 'Mme' ? 'F' : nw.sex }) }}>{['', 'M.', 'Mme', 'Mtre', 'Mme / M.', 'Dr'].map((c) => <option key={c} value={c}>{c || '— choisir —'}</option>)}</select></label>
        <label className="fld">Sexe *<select value={nw.sex} onChange={(e) => setNw({ ...nw, sex: e.target.value })}><option value="">— choisir —</option><option value="H">H</option><option value="F">F</option></select></label>
        <label className="fld">Nom *<input autoFocus value={nw.last} onChange={(e) => setNw({ ...nw, last: e.target.value })} /></label>
        <label className="fld">Prénom<input value={nw.first} onChange={(e) => setNw({ ...nw, first: e.target.value })} /></label>
        <div className="fld">Téléphone *<PhoneInput value={nw.tel} fl={nw.fl} onChange={(tel) => setNw((p) => ({ ...p, tel }))} /></div>
        <label className="fld">Nationalité *<select value={nw.fl} onChange={(e) => setNw({ ...nw, fl: e.target.value })}>{nat.map((x) => <option key={x.k} value={x.k}>{x.lab}</option>)}</select></label>
        <button type="button" className="btn" onClick={() => setNw(null)}>Annuler la création</button>
        <button type="button" className="btn blue" disabled={!nwOk} onClick={addNew}>Créer le client</button>
      </div>}
      {many && <>
        <label><input type="radio" checked={!same} onChange={() => { setSame(false); setNc({}) }} /> Réservation groupée (chacune à part)</label>
        <label><input type="radio" checked={same} onChange={() => { setSame(true); setNc({}) }} /> Une seule personne</label>
      </>}
      <div className="rs-act">
        <button className="btn" onClick={close}>Annuler</button>
        <button className="btn" onClick={() => setAsk(false)}>+ Ajouter une plage</button>
        <button className="btn blue" disabled={!cl || !list.length} onClick={() => { onCreate(list.map((l) => ({ ...l, nc: ncOf(l) })), { cl, same }); close() }}>Confirmer</button>
      </div>
    </div></div>
  )
}
