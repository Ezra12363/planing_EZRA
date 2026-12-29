// Tri croissant / décroissant des chambres et ressources (clic sur le titre de colonne)
export const floorOf = (r) => String(r.floor || '').replace('EME', '')
const txt = (a, b) => String(a).localeCompare(String(b), 'fr', { numeric: true })

export function sortRooms(rooms, sort, cats) {
  if (!sort) return rooms
  const code = (r) => cats.find((c) => c.id === r.catId)?.code || ''
  const val = { name: (r) => r.name, cat: code, form: (r) => r.form || '', lit: (r) => r.form || '', lieu: (r) => r.lieu || '', floor: floorOf, places: (r) => +r.places || 0 }[sort.key]
  return [...rooms].sort((a, b) => sort.dir * (txt(val(a), val(b)) || txt(a.name, b.name)))
}

export const Th = ({ k, label, sort, setSort }) => {
  const dir = sort?.key === k ? sort.dir : 0
  return (
    <button type="button" className={'srt' + (dir ? ' on' : '')} title={'Trier : ' + label + (dir === 1 ? ' (décroissant)' : ' (croissant)')}
      onClick={() => setSort({ key: k, dir: dir === 1 ? -1 : 1 })}>{label}<i aria-hidden="true">{dir === 1 ? '▲' : dir === -1 ? '▼' : '⇅'}</i></button>
  )
}
