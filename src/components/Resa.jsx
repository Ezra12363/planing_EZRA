import { useState } from 'react'
import { mgNow, addDays, tmc } from '../data'
import '../start.css'

const ROOMS = [...[201, 202, 203, 204, 205, 206, 207, 208].map((n) => [n, 'STD', 2]), [209, 'FAM', 3], ...[301, 302, 303, 304, 401, 402, 403, 404].map((n) => [n, 'APPT', 4]), [501, 'APPT', 2]]
  .map(([n, cat, cap]) => ({ id: 'r' + n, n: String(n), cat, cap, etage: String(n)[0] }))
const TABLES = Array.from({ length: 12 }, (_, i) => ({ id: 't' + (i + 1), n: 'Table ' + (i + 1), cap: i < 6 ? 2 : i < 10 ? 4 : 8 }))
const COLS = { cap: 'Capacité', etage: 'Étage', bat: 'Bâtiment', vue: 'Vue', etat: 'État', it: 'IT', temp: 'Temp°', cles: 'Nb clés' }
const SLOTS = Array.from({ length: 64 }, (_, i) => 360 + i * 15) // 06:00 → 22:00
const read = () => { try { return JSON.parse(localStorage.getItem('zt-resa')) || [] } catch { return [] } }
const fr = (d) => d.slice(8) + '/' + d.slice(5, 7)

export default function Resa({ kind, say }) {
  const isH = kind === 'hotel', rows = isH ? ROOMS : TABLES
  const [list, setList] = useState(read)
  const [date, setDate] = useState(() => mgNow().iso)
  const [cols, setCols] = useState([])
  const [menu, setMenu] = useState(null)
  const [f, setF] = useState(null)
  const save = (l) => { setList(l); try { localStorage.setItem('zt-resa', JSON.stringify(l)) } catch { say('Enregistrement impossible sur cet appareil.', 'err') } }
  const days = Array.from({ length: 8 }, (_, i) => addDays(date, i - 1))
  // bornes en minutes absolues : nuitée de 12h à 12h, sinon heures choisies
  const span = (b) => { const d = Date.parse(b.date) / 60000; return b.type === 'nuit' ? [d + 720, d + b.nights * 1440 + 720] : [d + b.start, d + b.end] }
  const at = (id, a, z) => list.find((b) => b.res === id && span(b)[0] < z && span(b)[1] > a)
  const add = (res, d, start) => setF({ res, date: d, type: isH ? 'nuit' : 'heure', nights: 1, start: start ?? 720, end: (start ?? 720) + 60, name: '' })
  const submit = (e) => {
    e.preventDefault()
    const [a, z] = span(f)
    if (z <= a) return say('L’heure de fin doit suivre l’heure de début.', 'err')
    if (at(f.res, a, z)) return say('Créneau déjà réservé.', 'err')
    save([...list, { ...f, id: Date.now() }]); setF(null)
  }
  const remove = (b) => setF({ del: b })
  const row = f && rows.find((r) => r.id === f.res)
  const hours = (ids, d) => (
    <div className="rs-scroll"><table className="rs hr"><thead><tr><th />{SLOTS.filter((m) => !(m % 60)).map((m) => <th key={m} colSpan={4}>{tmc(m)}</th>)}</tr></thead>
      <tbody>{ids.map((r) => <tr key={r.id}><th>{r.n} <small>{r.cap} p.</small></th>{SLOTS.map((m) => {
        const t = Date.parse(d) / 60000 + m, b = at(r.id, t, t + 15)
        return <td key={m} className={b ? 'busy' : ''} title={b ? b.name : r.n + ' ' + tmc(m)} onClick={() => (b ? remove(b) : add(r.id, d, m))} />
      })}</tr>)}</tbody></table></div>
  )
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">{isH ? 'Planning hôtel' : 'Planning restaurant, plan de table'}</h2>
        <input type="date" aria-label="Date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        {isH && <button className="btn" onClick={(e) => setMenu({ x: e.clientX - 160, y: e.clientY + 12 })}>Colonnes</button>}</div>
      {!isH ? hours(TABLES, date) : (
        <div className="rs-scroll"><table className="rs"><thead onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }) }}>
          <tr><th>Chambre</th><th>Cat.</th>{cols.map((c) => <th key={c}>{COLS[c]}</th>)}{days.map((d) => <th key={d}>{fr(d)}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><th>{r.n}</th><th className={'c-' + r.cat}>{r.cat}</th>{cols.map((c) => <td key={c}>{r[c] || '—'}</td>)}
            {days.map((d) => { const t = Date.parse(d) / 60000, all = list.filter((b) => b.res === r.id && span(b)[0] < t + 1440 && span(b)[1] > t + 720)
              return <td key={d} className="day" onClick={() => add(r.id, d)}>{all.map((b) => <button key={b.id} className={b.type} onClick={(e) => { e.stopPropagation(); remove(b) }}>{b.name}{b.type !== 'nuit' && ' ' + tmc(b.start)}</button>)}</td> })}</tr>)}</tbody></table></div>
      )}
      {menu && <div className="rs-veil" onClick={() => setMenu(null)}><div className="rs-menu" style={{ left: menu.x, top: menu.y }} onClick={(e) => e.stopPropagation()}>
        {Object.entries(COLS).map(([k, l]) => <label key={k}><input type="checkbox" checked={cols.includes(k)} onChange={() => setCols((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))} /> {l}</label>)}</div></div>}
      {f && <div className="veil"><form className="card win" onSubmit={submit}>
        {f.del ? <><h3>Supprimer la réservation de {f.del.name} ?</h3><div className="row"><button type="button" className="btn gred" onClick={() => { save(list.filter((b) => b.id !== f.del.id)); setF(null) }}>Supprimer</button><button type="button" className="btn" onClick={() => setF(null)}>Fermer</button></div></> : <>
          <h3>Réservation {row.n}, {fr(f.date)}</h3>
          <input required autoFocus placeholder="Nom du client" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          {isH && <div className="row">{[['nuit', 'Nuitée'], ['day', 'Day use']].map(([k, l]) => <button type="button" key={k} className={'btn' + (f.type === k ? ' blue' : '')} onClick={() => setF({ ...f, type: k })}>{l}</button>)}</div>}
          {f.type === 'nuit' ? <label>Nombre de nuits (de 12h à 12h) <input type="number" min="1" max="60" value={f.nights} onChange={(e) => setF({ ...f, nights: Math.max(1, +e.target.value) })} /></label>
            : <div className="row">{[['start', 'De'], ['end', 'À']].map(([k, l]) => <label key={k}>{l} <select value={f[k]} onChange={(e) => setF({ ...f, [k]: +e.target.value })}>{[...SLOTS, 1320].map((m) => <option key={m} value={m}>{tmc(m)}</option>)}</select></label>)}</div>}
          {isH && f.type === 'day' && <div className="rs-scroll"><p>Occupation de la chambre ce jour : {list.filter((b) => b.res === f.res && b.date === f.date && b.type !== 'nuit').map((b) => tmc(b.start) + '–' + tmc(b.end)).join(', ') || 'libre'}</p></div>}
          <div className="row"><button className="btn blue">Enregistrer</button><button type="button" className="btn" onClick={() => setF(null)}>Annuler</button></div></>}
      </form></div>}
      {isH && <><h3>Day use du {fr(date)}, par quart d’heure</h3>{hours(ROOMS, date)}</>}
    </main>
  )
}
