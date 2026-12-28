// Colonnes du cahier de charge : dessin de la « FORME » et tableau récapitulatif CAT / NBRE / PAX
import '../cdc.css'

const seat = (x, y, k) => <rect key={k} x={x} y={y} width="8" height="6" rx="2" className="s" />
const bed = (x, w, k) => <g key={k}><rect x={x} y="3" width={w} height="26" rx="2" className="m" /><rect x={x + 2} y="5" width={w - 4} height="6" rx="1.5" className="p" /></g>

function drawing(room) {
  const f = room.form || ''
  if (room.type === 'Chambre') {
    if (f === 'TWIN') return [bed(7, 12, 1), bed(29, 12, 2)]
    if (f === 'TRIPLE') return [bed(2, 12, 1), bed(18, 12, 2), bed(34, 12, 3)]
    if (f === '2 DBLE') return [bed(3, 19, 1), bed(26, 19, 2)]
    return bed(12, 24, 1)
  }
  if (room.type === 'Terrain') return <><rect x="4" y="3" width="40" height="26" rx="2" className={/Padel/.test(f) ? 'w' : 'm'} /><path d={/Padel/.test(f) ? 'M24 3v26M13 3v26M35 3v26M13 16h22' : 'M24 3v26M4 9h40M4 23h40M14 9v14M34 9v14M14 16h20'} className="l" /></>
  if (/chaise/.test(f)) return <><rect x="14" y="4" width="20" height="6" rx="3" className="s" /><rect x="16" y="11" width="16" height="13" rx="4" className="m" /><rect x="11" y="13" width="4" height="10" rx="2" className="s" /><rect x="33" y="13" width="4" height="10" rx="2" className="s" /></>
  if (/Coiff/.test(f)) return <><rect x="10" y="3" width="28" height="4" rx="1" className="p" /><rect x="13" y="7" width="22" height="3" className="s" /><circle cx="24" cy="21" r="8" className="m" /><rect x="18" y="27" width="12" height="4" rx="2" className="s" /></>
  if (/Twin/.test(f)) return [bed(8, 12, 1), bed(28, 12, 2)]
  if (/1 lit/.test(f)) return bed(17, 14, 1)
  if (room.type === 'Salle') return <><rect x="3" y="3" width="42" height="26" rx="2" className="w" /><rect x="14" y="12" width="20" height="8" rx="1" className="m" />{[15, 25].flatMap((x) => [seat(x, 5, 'a' + x), seat(x, 21, 'b' + x)])}</>
  if (/ronde/.test(f)) return <><circle cx="24" cy="16" r="8" className="m" />{[seat(20, 1, 1), seat(20, 25, 2), seat(7, 13, 3), seat(33, 13, 4)]}</>
  if (/carrée 2/.test(f)) return <><rect x="17" y="9" width="14" height="14" rx="1.5" className="m" />{[seat(7, 13, 1), seat(33, 13, 2)]}</>
  if (/carrée 4/.test(f)) return <><rect x="16" y="8" width="16" height="16" rx="1.5" className="m" />{[seat(20, 1, 1), seat(20, 25, 2), seat(6, 13, 3), seat(34, 13, 4)]}</>
  if (/rectangle/.test(f)) return <><rect x="8" y="9" width="32" height="14" rx="1.5" className="m" />{[10, 20, 30].flatMap((x) => [seat(x, 1, 'a' + x), seat(x, 25, 'b' + x)])}</>
  if (/salon/.test(f)) return <><path d="M4 3h40v26h-9V12H13v17H4z" className="s" /><rect x="17" y="16" width="14" height="11" rx="2" className="m" /></>
  if (/bar/.test(f)) return <><rect x="6" y="4" width="36" height="7" rx="2" className="m" /><circle cx="24" cy="21" r="6" className="s" /></>
  return <><rect x="6" y="4" width="36" height="24" rx="2" className="w" /><path d="M24 4v24" className="l" /></>
}

export const Shape = ({ room }) => <svg className="shape" viewBox="0 0 48 32" width="48" height="32" role="img" aria-label={room.form}><title>{room.form}</title>{drawing(room)}</svg>

// calculé à partir des ressources : reste juste après un ajout ou une suppression
export function Recap({ rooms, cats }) {
  const used = cats.filter((c) => rooms.some((r) => r.catId === c.id))
  const pax = (list) => list.reduce((a, r) => a + +r.places, 0)
  return (
    <table className="recap">
      <caption>Nom des catégories</caption>
      <thead><tr><th>N°</th><th>Cat.</th><th>Désignation</th><th>Nbre</th><th>Pax</th></tr></thead>
      <tbody>{used.map((c, i) => { const list = rooms.filter((r) => r.catId === c.id); return <tr key={c.id}><td>{String(i + 1).padStart(2, '0')}</td><td><span style={{ background: c.color }}>{c.code}</span></td><td>{c.label}</td><td>{list.length}</td><td>{pax(list)}</td></tr> })}</tbody>
      <tfoot><tr><th colSpan="3">Total</th><th>{rooms.length}</th><th>{pax(rooms)}</th></tr></tfoot>
    </table>
  )
}

// disponibilité par jour : heures libres par catégorie sur la semaine affichée
export function Dispo({ rooms, cats, days, current, freeHours, open }) {
  const pax = (list) => list.reduce((a, r) => a + +r.places, 0)
  const cell = (list, i) => { const h = list.reduce((a, r) => a + freeHours[i][r.id], 0), p = Math.round((100 * h) / (list.length * open || 1)); return <td key={i} className={(i === current ? 'now ' : '') + (p < 25 ? 'low' : '')}><b>{h} h</b> <small>{p} %</small></td> }
  return (
    <div className="rs-scroll"><table className="recap dispo">
      <caption>Calcul DISPO par jour (heures libres)</caption>
      <thead><tr><th>Cat.</th><th>Nbre</th><th>Pax</th>{days.map((d) => <th key={d}>{d}</th>)}</tr></thead>
      <tbody>{cats.map((c) => { const list = rooms.filter((r) => r.catId === c.id); return <tr key={c.id}><td><span style={{ background: c.color }}>{c.code}</span></td><td>{list.length}</td><td>{pax(list)}</td>{days.map((_, i) => cell(list, i))}</tr> })}</tbody>
      <tfoot><tr><th>Total</th><th>{rooms.length}</th><th>{pax(rooms)}</th>{days.map((_, i) => <th key={i}>{rooms.reduce((a, r) => a + freeHours[i][r.id], 0)} h</th>)}</tr></tfoot>
    </table></div>
  )
}
