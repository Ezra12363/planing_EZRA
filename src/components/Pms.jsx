// PMS : Chambres / SPA / Restaurant / Terrains / Salles, catégories, tarifs, planning, blocages, événements
import { useState } from 'react'
import '../start.css'
import Folio, { PREST, COLORS, status, FRQ } from './Folio'
import { ar, addDays } from '../data'

const TYPES = ['Chambre', 'SPA', 'Table', 'Terrain', 'Salle'], PDV = ['HOTEL', 'SPA', 'RESTAURANT', 'SALLE']
const FORMS = { Chambre: ['Double', 'Simple', 'Twin (deux lits séparés)', '1 Double + 1 petit lit', 'Double avec canapé', '2 Doubles + 2 lits', '3 Doubles', 'Quad (2 grands lits)', 'Familiale', '3 petits lits', '4 petits lits', '6 lits simples'], SPA: ['Box 1 lit', 'Box 2 lits Twin', 'Box 1 fauteuil', 'Coiffeuse'], Salle: ['Salle'], Table: ['Table'], Terrain: ['Terrain'] }
const icon = (r) => (r.type === 'SPA' ? (/fauteuil|Coiff/.test(r.form) ? '💺' : /Twin/.test(r.form) ? '🛏️🛏️' : '🛏️') : r.type === 'Salle' ? '👥' : r.type === 'Table' ? '🍽️' : r.type === 'Terrain' ? '🎾' : /Twin|2 |Quad/.test(r.form) ? '🛏️🛏️' : '🛏️')
const ST = { libre: ['Libre propre', '#22c55e'], resa: ['Réservé (arrivée)', '#86efac'], occ: ['Occupé propre', '#fde047'], sale: ['Occupé sale', '#ef4444'], net: ['Nettoyage propre', '#8b5cf6'], blanc: ['Nettoyage léger et à blanc', '#ffffff'], day: ['Day use', '#ec4899'], tsale: ['Très sale', '#111827'] }
const COL = [['Bleu clair', '#66b0ff'], ['Vert', '#bfff00'], ['Jaune', '#ffff00'], ['Violet', '#660066'], ['Bleu', '#006eff'], ['Marron', '#cc6600'], ['Rouge', '#ff0000']]
const REASONS = ['Fuite d’eau', 'WC', 'Literie', 'Peinture', 'Rafraîchir', 'Climatisation', 'Chauffage', 'Clé', 'Famille', 'Privatisation', 'TV - Chaîne', 'Wifi', 'Électricité']
const DAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const wd = (d) => new Date(d + 'T12:00').getDay()
const dm = (d) => d.slice(8) + '/' + d.slice(5, 7)

function seed(today) {
  const cat = (id, code, label, persons, color, base, pdv = 'HOTEL') => ({ id, code, label, pdv, famille: 'CHAMBRE DIRECTE', persons, adults: persons, kids: 0, color, perPerson: false, active: true, ...Object.fromEntries(COL.flatMap((_, i) => [['p1_' + i, base + i * 10000], ['p2_' + i, base + 50000 + i * 10000]])) })
  const room = (name, catId, type, form, places, color, floor = '', pdv = 'HOTEL') => ({ id: name, name, catId, type, form, pdv, places, adults: places, kids: 0, surface: '', building: 'PRINCIPAL', floor, view: '', tv: false, clim: false, frigo: false, color, text: '#111111', active: true, hk: 'libre', note: '' })
  return {
    cats: [cat('std', 'STD', 'STANDARD', 2, '#eded50', 200000), cat('fam', 'FAM', 'FAMILIALE', 3, '#90f760', 250000), cat('appt', 'APPT', 'APPARTEMENT', 4, '#8cbcf5', 300000), cat('spa', 'SPA', 'BOX SPA', 2, '#f5c2e7', 50000, 'SPA'), cat('sl', 'SL', 'SALLE', 30, '#d9d2ff', 400000, 'SALLE')],
    rooms: [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => room('20' + n, 'std', 'Chambre', 'Double', 2, '#eded50', '2EME')), room('209', 'fam', 'Chambre', 'Familiale', 3, '#90f760', '2EME'), ...['301', '302', '401', '402'].map((n) => room(n, 'appt', 'Chambre', '2 Doubles + 2 lits', 4, '#8cbcf5', n[0] + 'EME')),
      room('Box 1', 'spa', 'SPA', 'Box 1 lit', 1, '#f5c2e7', '', 'SPA'), room('Box 2', 'spa', 'SPA', 'Box 2 lits Twin', 2, '#f5c2e7', '', 'SPA'), room('Coiffeuse', 'spa', 'SPA', 'Coiffeuse', 1, '#f5c2e7', '', 'SPA'),
      room('Terrain 1', 'sl', 'Terrain', 'Terrain', 4, '#d9d2ff', '', 'HOTEL'), room('Table 01', 'sl', 'Table', 'Table', 4, '#d9d2ff', '', 'RESTAURANT'), room('Table 02', 'sl', 'Table', 'Table', 6, '#d9d2ff', '', 'RESTAURANT'),
      ...[['Salle ROVA', 50], ['Salle FOX', 30], ['Salle TSARA', 20]].map(([n, c]) => room(n, 'sl', 'Salle', 'Salle', c, '#d9d2ff', '', 'SALLE'))],
    resas: [['202', 0, 2, 'BLANC Philippe', 'in'], ['204', 0, 1, 'DIDIER Paul', 'resa'], ['206', -1, 2, 'JACQUES Mélanie', 'in'], ['Box 2', 0, 1, 'CHARLES Maryse', 'resa'], ['Salle FOX', 1, 1, 'MADAGASCAR AIRLINES', 'resa']].map(([room, o, n, name, st]) => ({ id: uid(), room, from: addDays(today, o), nights: n, pers: 1, name, st })),
    rates: {}, blocks: [], events: [{ id: 'e1', name: 'NOËL', pdv: 'HOTEL', from: addDays(today, 1), to: addDays(today, 1), bg: '#fcd34d', fg: '#111111' }]
  }
}

// formulaire générique : [clé, libellé, type ou liste de choix, obligatoire]
function Form({ title, fields, init, onSave, onClose, onDelete }) {
  const [f, setF] = useState(init)
  const [ask, setAsk] = useState(false)
  const list = typeof fields === 'function' ? fields(f) : fields
  return (
    <div className="mback top"><form className="modal wide" onSubmit={(e) => { e.preventDefault(); onSave(f) }}>
      <div className="mh"><h2>{title}</h2><button type="button" className="btn" onClick={onClose}>✕</button></div>
      <div className="mb"><div className="grid g4">{list.map(([k, l, t = 'text', req]) => (
        <label className="fld" key={k}>{l}{req ? ' *' : ''}
          {Array.isArray(t) ? <select required={req} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">—</option>{t.map((o) => { const [v, n] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{n}</option> })}</select>
            : t === 'checkbox' ? <input type="checkbox" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
              : <input type={t} required={req} min={t === 'number' ? 0 : undefined} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: t === 'number' ? +e.target.value : e.target.value })} />}
        </label>
      ))}</div></div>
      <div className="mf">{onDelete && <button type="button" className="btn" onClick={() => (ask ? onDelete() : setAsk(true))}>{ask ? 'Confirmer la suppression' : 'Supprimer'}</button>}<button type="button" className="btn" onClick={onClose}>Annuler</button><button className="btn pr">Enregistrer</button></div>
    </form></div>
  )
}

export default function Pms({ db, setDb, me, today, say, onOpen }) {
  const [folio, setFolio] = useState(null)
  const [show, setShow] = useState({ flag: true, tel: true })
  const [p] = useState(() => db.pms || seed(today))
  const d = db.pms || p
  // les données initiales sont enregistrées avant toute réservation
  const save = (patch) => setDb((s) => ({ ...s, pms: { ...(s.pms || p), ...patch } }))
  const [tab, setTab] = useState('plan')
  const [type, setType] = useState('Chambre')
  const [start, setStart] = useState(addDays(today, -1))
  const [len, setLen] = useState(7)
  const [tarif, setTarif] = useState(false)
  const [menu, setMenu] = useState(null)
  const [dlg, setDlg] = useState(null)
  const boss = me.role !== 'emp'
  const days = Array.from({ length: len }, (_, i) => addDays(start, i))
  const rooms = d.rooms.filter((r) => r.type === type)
  const catOf = (id) => d.cats.find((c) => c.id === id) || {}
  const covers = (r, day) => day >= r.from && day < addDays(r.from, r.nights)
  const stateOf = (room) => {
    const r = d.resas.find((x) => x.room === room.id && x.st !== 'done' && covers(x, today))
    if (r?.st === 'in') return today > r.from && r.clean !== today ? 'sale' : 'occ'
    return r && room.hk === 'libre' ? 'resa' : room.hk
  }
  const price = (room, from, nights, pers) => { const c = catOf(room.catId); return Array.from({ length: nights }, (_, i) => +c[(c.perPerson && pers < 2 ? 'p1_' : c.perPerson ? 'p2_' : 'p1_') + (d.rates[room.catId + '|' + addDays(from, i)] || 0)] || 0).reduce((a, b) => a + b, 0) }
  const blocked = (id, day) => d.blocks.find((b) => b.rooms.includes(id) && day >= b.from && day <= b.to && b.days.includes(wd(day)))
  const upsert = (key, item) => save({ [key]: item.id && d[key].some((x) => x.id === item.id) ? d[key].map((x) => (x.id === item.id ? item : x)) : [...d[key], { ...item, id: item.id || uid() }] })
  const drop = (key, id) => { save({ [key]: d[key].filter((x) => x.id !== id) }); setDlg(null) }
  const close = () => setDlg(null)

  const roomFields = (f) => [['name', 'Nom / Numéro', 'text', true], ['type', 'Type', TYPES, true], ['form', 'Forme', FORMS[f.type] || [], true], ['catId', 'Catégorie', d.cats.map((c) => [c.id, c.label]), true], ['pdv', 'Point de vente', PDV, true],
    ['places', 'Places', 'number'], ['adults', 'Adultes max', 'number'], ['kids', 'Enfants max', 'number'], ['surface', 'Surface (m²)', 'number'], ['building', 'Bâtiment'], ['floor', 'Étage'], ['view', 'Vue', ['Jardin', 'Avenue', 'Mer']],
    ['hk', 'Disponibilité', Object.entries(ST).filter(([k]) => k !== 'resa').map(([k, v]) => [k, v[0]]), true], ['tv', 'TV', 'checkbox'], ['clim', 'Clim', 'checkbox'], ['frigo', 'Frigo', 'checkbox'], ['color', 'Couleur fond', 'color'], ['text', 'Couleur texte', 'color'], ['active', 'Active (à la vente)', 'checkbox'], ['note', 'Commentaire interne']]
  const catFields = [['code', 'Code', 'text', true], ['label', 'Libellé', 'text', true], ['pdv', 'Point de vente', PDV, true], ['famille', 'Famille'], ['persons', 'Personnes', 'number'], ['adults', 'Adultes', 'number'], ['kids', 'Enfants', 'number'], ['color', 'Couleur de fond', 'color'], ['perPerson', 'Tarif par personne', 'checkbox'], ['active', 'Activée', 'checkbox'],
    ...COL.flatMap(([n], i) => [['p1_' + i, n + ' · 1 pers / chambre', 'number'], ['p2_' + i, n + ' · 2 pers', 'number']])]

  const editRoom = (r) => setDlg({ title: r.id ? 'Modifier ' + r.name : 'Ajouter', fields: roomFields, init: r.id ? r : { name: '', type, form: FORMS[type][0], pdv: 'HOTEL', places: 2, building: 'PRINCIPAL', hk: 'libre', color: '#eded50', text: '#111111', active: true },
    onSave: (f) => { if (d.rooms.some((x) => x.id !== f.id && x.name === f.name)) return say('Ce nom existe déjà.', 'err'); upsert('rooms', f); close() },
    onDelete: r.id && (() => (d.resas.some((x) => x.room === r.id && x.st !== 'done') ? say('Des réservations existent : désactivez plutôt.', 'err') : drop('rooms', r.id))) })
  const multi = () => setDlg({ title: 'Ajout multiple', fields: [['a', 'Du numéro', 'number', true], ['b', 'Au numéro', 'number', true], ['catId', 'Catégorie', d.cats.map((c) => [c.id, c.label]), true], ['floor', 'Étage']], init: {},
    onSave: (f) => {
      const c = catOf(f.catId), n = f.b - f.a + 1
      if (!(n > 0 && n <= 100)) return say('Intervalle de 1 à 100 numéros.', 'err')
      const add = Array.from({ length: n }, (_, i) => String(f.a + i)).filter((x) => !d.rooms.some((r) => r.name === x)).map((name) => ({ id: uid(), name, type, form: FORMS[type][0], catId: c.id, pdv: c.pdv, places: c.persons, color: c.color, text: '#111111', floor: f.floor || '', building: 'PRINCIPAL', hk: 'libre', active: true }))
      save({ rooms: [...d.rooms, ...add] }); close()
    } })
  const editCat = (c) => setDlg({ title: 'Catégorie', fields: catFields, init: c || { pdv: 'HOTEL', persons: 2, color: '#eded50', active: true }, onSave: (f) => { upsert('cats', f); close() },
    onDelete: c && (() => (d.rooms.some((r) => r.catId === c.id) ? say('Catégorie utilisée par une chambre.', 'err') : drop('cats', c.id))) })
  const rates = () => setDlg({ title: 'Tarifs à appliquer', fields: [['from', 'Début', 'date', true], ['to', 'Fin', 'date', true], ['cat', 'Catégorie', [['*', 'Toutes'], ...d.cats.map((c) => [c.id, c.label])], true], ['col', 'Couleur / tarif', COL.map((c, i) => [i, c[0]]), true], ...DAYS.map((n, i) => ['d' + i, n, 'checkbox'])], init: { from: today, to: addDays(today, 6), cat: '*', ...Object.fromEntries(DAYS.map((_, i) => ['d' + i, true])) },
    onSave: (f) => {
      const next = { ...d.rates }
      for (let x = f.from, i = 0; x <= f.to && i < 370; x = addDays(x, 1), i++) if (f['d' + wd(x)]) d.cats.filter((c) => f.cat === '*' || c.id === f.cat).forEach((c) => { next[c.id + '|' + x] = +f.col })
      save({ rates: next }); close()
    } })
  const block = (b) => setDlg({ title: 'Blocage', fields: [['from', 'Début', 'date', true], ['to', 'Fin', 'date', true], ['room', 'Chambre', d.rooms.map((r) => [r.id, r.name]), true], ['reason', 'Raison', REASONS, true], ['comment', 'Commentaire', 'text', true]], init: b ? { ...b, room: b.rooms[0] } : { from: today, to: today },
    onSave: (f) => { if (f.to < f.from) return say('Dates invalides.', 'err'); upsert('blocks', { ...f, rooms: [f.room], days: [0, 1, 2, 3, 4, 5, 6] }); close() }, onDelete: b && (() => drop('blocks', b.id)) })
  const event = (e) => setDlg({ title: 'Événement', fields: [['name', 'Nom', 'text', true], ['pdv', 'Point de vente', PDV, true], ['from', 'Début', 'date', true], ['to', 'Fin', 'date', true], ['bg', 'Couleur de fond', 'color'], ['fg', 'Couleur du texte', 'color']], init: e || { pdv: 'HOTEL', from: today, to: today, bg: '#ef4444', fg: '#ffffff' },
    onSave: (f) => { if (f.to < f.from) return say('Dates invalides.', 'err'); upsert('events', f); close() }, onDelete: e && (() => drop('events', e.id)) })

  const prest = d.prest || PREST
  const editPrest = (x) => setDlg({ title: 'Prestation automatique', fields: [['name', 'Désignation', 'text', true], ['pu', 'Prix unitaire', 'number', true], ['frq', 'Fréquence', Object.entries(FRQ).map(([k, l]) => [k, k + ' · ' + l]), true], ['j1', 'Présentation sur facture à J+1', 'checkbox'], ['perPerson', 'Prix par personne', 'checkbox'], ['on', 'Coché par défaut', 'checkbox'], ['must', 'Obligatoire', 'checkbox']], init: x || { frq: 'J', perPerson: true },
    onSave: (f) => { save({ prest: x ? prest.map((y) => (y.id === x.id ? f : y)) : [...prest, { ...f, id: uid() }] }); close() }, onDelete: x && (() => { save({ prest: prest.filter((y) => y.id !== x.id) }); close() }) })
  const info = (r) => { const c = db.clients.find((x) => x.id === r.cl); return '#' + d.rooms.find((x) => x.id === r.room)?.name + ' · ' + r.pers + ' pers · ' + r.name + (c && show.flag && c.fl ? ' · ' + c.fl : '') + (c && show.tel && c.tel ? ' · ' + c.tel : '') }
  const resa = (room, day, r) => room.type === 'Chambre' ? setFolio({ room, init: r || { from: day } }) : setDlg({ title: room.name + (r ? ' · ' + r.name + ' · ' + ar(price(room, r.from, r.nights, r.pers)) : ' · nouvelle réservation'), fields: [['name', 'Client', 'text', true], ['from', 'Arrivée', 'date', true], ['nights', 'Nuitées / jours', 'number', true], ['pers', 'Personnes', 'number', true], ['st', 'Statut', [['resa', 'Réservation'], ['in', 'Check-in (arrivé)'], ['done', 'Départ facturé']], true], ...(r ? [['recouche', 'Recouche faite aujourd’hui', 'checkbox']] : [])],
    init: r ? { ...r, recouche: r.clean === today } : { room: room.id, from: day, nights: 1, pers: 1, st: 'resa' },
    onSave: ({ recouche, ...f }) => {
      const end = addDays(f.from, f.nights)
      if (f.nights < 1 || f.pers > room.places) return say('Nuitées ou personnes invalides.', 'err')
      if (f.st !== 'done' && (d.resas.some((x) => x.id !== f.id && x.room === room.id && x.st !== 'done' && x.from < end && addDays(x.from, x.nights) > f.from) || Array.from({ length: f.nights }, (_, i) => addDays(f.from, i)).some((x) => blocked(room.id, x)))) return say('Chambre occupée ou bloquée sur ces dates.', 'err')
      const item = { ...f, id: f.id || uid(), clean: recouche ? today : '' }
      // départ facturé : la chambre passe en nettoyage
      save({ resas: [...d.resas.filter((x) => x.id !== item.id), item], rooms: f.st === 'done' && r?.st !== 'done' ? d.rooms.map((x) => (x.id === room.id ? { ...x, hk: 'net' } : x)) : d.rooms }); close()
    }, onDelete: r && (() => drop('resas', r.id)) })

  const openMenu = (e) => { e.preventDefault(); setMenu({ x: Math.min(e.clientX, window.innerWidth - 230), y: Math.min(e.clientY, window.innerHeight - 330) }) }
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Chambres / SPA / Salles / Terrains</h2>{[['plan', 'Planning'], ...(boss ? [['rooms', 'Liste'], ['cats', 'Catégories'], ['prest', 'Prestations auto']] : [])].map(([k, l]) => <button key={k} className={'btn' + (tab === k ? ' blue' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>
      {(tab === 'plan' || tab === 'rooms') && <div className="row">{TYPES.map((t) => <button key={t} className={'btn' + (type === t ? ' blue' : '')} onClick={() => setType(t)}>{t} ({d.rooms.filter((r) => r.type === t).length})</button>)}</div>}

      {tab === 'plan' && <>
        <div className="row"><button className="btn" onClick={() => setStart(addDays(start, -len))}>◀</button><input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /><button className="btn" onClick={() => setStart(addDays(start, len))}>▶</button>
          <button className="btn" onClick={openMenu}>☰ Vues et actions</button>{tarif && boss && <button className="btn blue" onClick={rates}>Appliquer des tarifs</button>}
          <span className="pms-leg">{Object.values(ST).map(([n, c]) => <small key={n}><i style={{ background: c }} />{n}</small>)}</span></div>
        {type === 'Chambre' && <div className="row"><span className="pms-leg">{Object.values(COLORS).map(([n, c]) => <small key={n}><i style={{ background: c }} />{n}</small>)}</span>
          {[['flag', 'Drapeau'], ['tel', 'N° téléphone']].map(([k, l]) => <label key={k}><input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} /> {l}</label>)}</div>}
        <div className="rs-scroll"><table className="pms">
          <thead><tr><th>{type}</th><th>Cat.</th><th>Forme</th><th>Cap.</th>{days.map((x) => <th key={x} className={x === today ? 'now' : ''} onContextMenu={openMenu}>{DAYS[wd(x)]} {dm(x)}{d.events.filter((e) => x >= e.from && x <= e.to).map((e) => <div key={e.id} style={{ background: e.bg, color: e.fg }}>{e.name}</div>)}</th>)}</tr></thead>
          <tbody>{rooms.filter((r) => r.active).map((room) => {
            const c = catOf(room.catId), s = stateOf(room)
            return (
              <tr key={room.id}>
                <th style={{ background: room.color, color: room.text }}><select aria-label={'État ' + room.name} title={ST[s][0]} className="hk" style={{ background: ST[s][1] }} value={room.hk} onChange={(e) => upsert('rooms', { ...room, hk: e.target.value })}>{Object.entries(ST).filter(([k]) => k !== 'resa').map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select> {room.name}</th>
                <td style={{ background: c.color }}>{c.code}</td><td title={room.form}>{icon(room)}</td><td>👤 {room.places}</td>
                {days.map((x) => {
                  if (tarif) { const i = d.rates[room.catId + '|' + x] || 0; return <td key={x} style={{ background: COL[i][1], color: i === 3 || i >= 4 ? '#fff' : '#111' }}>{(+c['p1_' + i] || 0).toLocaleString('fr-FR')}</td> }
                  const r = d.resas.find((q) => q.room === room.id && (q.st !== 'done' || room.type === 'Chambre') && covers(q, x)), b = blocked(room.id, x)
                  const col = r ? (room.type === 'Chambre' ? COLORS[status(r, db, today)][1] : ST[r.st === 'resa' ? 'resa' : x === today ? s : 'occ'][1]) : ''
                  return <td key={x} className="cell" style={{ background: b ? '#9ca3af' : col }} title={b ? b.reason + ' : ' + b.comment : r ? info(r) : ''} onClick={() => boss && (b ? block(b) : resa(room, x, r))}>{b ? '⛔ ' + b.reason : r ? (room.type === 'Chambre' ? info(r) : r.name) : ''}</td>
                })}
              </tr>
            )
          })}</tbody>
          <tfoot><tr><th colSpan="4">Disponibles</th>{days.map((x) => <th key={x}>{rooms.filter((r) => r.active && !blocked(r.id, x) && !d.resas.some((q) => q.room === r.id && q.st !== 'done' && covers(q, x))).length}</th>)}</tr>
            {d.cats.filter((c) => rooms.some((r) => r.catId === c.id)).map((c) => <tr key={c.id}><th colSpan="4">{c.label} · ch. / pax</th>{days.map((x) => { const free = rooms.filter((r) => r.active && r.catId === c.id && !blocked(r.id, x) && !d.resas.some((q) => q.room === r.id && q.st !== 'done' && covers(q, x))); return <th key={x}>{free.length} / {free.reduce((a, r) => a + +r.places, 0)}</th> })}</tr>)}
          </tfoot>
        </table></div>
      </>}

      {tab === 'rooms' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editRoom({})}>Ajouter</button><button className="btn" onClick={multi}>Ajout multiple</button></div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Point de vente', 'Type', 'Désignation', 'Forme', 'Disponibilité', 'Places', 'Catégorie', 'Vue', 'Statut', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>
          {rooms.map((r) => <tr key={r.id}><td>{r.pdv}</td><td>{r.type}</td><td><b>{r.name}</b></td><td>{icon(r)} {r.form}</td><td>{ST[stateOf(r)][0]}</td><td>{r.places}</td><td>{catOf(r.catId).label}</td><td>{r.view || '-'}</td><td>{r.active ? 'Activé' : 'Désactivé'}</td><td><button className="xs pay" onClick={() => editRoom(r)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}

      {tab === 'cats' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editCat()}>Ajouter</button></div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Point de vente', 'Code', 'Libellé', 'Personnes', 'Tarification', 'Tarif de base', 'Statut', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>
          {d.cats.map((c) => <tr key={c.id}><td>{c.pdv}</td><td style={{ background: c.color }}>{c.code}</td><td><b>{c.label}</b></td><td>{c.persons}</td><td>{c.perPerson ? 'Par personne' : 'Par chambre'}</td><td>{ar(c.p1_0 || 0)}</td><td>{c.active ? 'Activé' : 'Désactivé'}</td><td><button className="xs pay" onClick={() => editCat(c)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}

      {tab === 'prest' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editPrest()}>Ajouter</button></div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Prestation', 'P.U', 'Frq', 'J+1', 'Par personne', 'Coché par défaut', 'Obligatoire', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
          {prest.map((x) => <tr key={x.id}><td><b>{x.name}</b></td><td>{ar(x.pu)}</td><td>{x.frq}</td>{['j1', 'perPerson', 'on', 'must'].map((k) => <td key={k}>{x[k] ? 'OUI' : 'NON'}</td>)}<td><button className="xs pay" onClick={() => editPrest(x)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}
      {folio && <Folio db={db.pms ? db : { ...db, pms: d }} setDb={setDb} me={me} today={today} say={say} {...folio} prest={prest} onClose={() => setFolio(null)} onOpen={(s) => { setFolio(null); onOpen(s) }}
        nightPrice={(x) => price(folio.room, x, 1, folio.init.pers || 1)}
        busy={(r) => d.resas.some((x) => x.id !== r.id && x.room === folio.room.id && x.st !== 'done' && x.from < addDays(r.from, r.nights) && addDays(x.from, x.nights) > r.from) || Array.from({ length: r.nights }, (_, i) => addDays(r.from, i)).some((x) => blocked(folio.room.id, x))}
        onStore={(item) => setDb((s) => { const m = s.pms || d; return { ...s, pms: { ...m, resas: [...m.resas.filter((x) => x.id !== item.id), { ...item, id: item.id || uid() }], rooms: item.st === 'done' ? m.rooms.map((x) => (x.id === item.room ? { ...x, hk: 'net' } : x)) : m.rooms } } })}
        onDelete={folio.init.id && (() => { drop('resas', folio.init.id); setFolio(null) })} />}
      {menu && <div className="pms-veil" onClick={() => setMenu(null)}><div className="pms-menu" style={{ left: menu.x, top: menu.y }}>
        {[[7, 'Vue hebdomadaire'], [15, 'Quinzaine'], [21, '3 semaines'], [31, 'Vue mensuelle'], [92, 'Vue trimestrielle']].map(([n, l]) => <button key={n} onClick={() => setLen(n)}>{len === n ? '● ' : ''}{l}</button>)}
        {boss && <><button onClick={() => event()}>Gérer les événements</button>{d.events.map((e) => <button key={e.id} onClick={() => event(e)}>✎ {e.name}</button>)}<button onClick={() => block()}>Gérer les blocages</button><button onClick={() => setTarif(!tarif)}>{tarif ? 'Vue planning' : 'Vue tarif'}</button></>}
      </div></div>}
      {dlg && <Form key={dlg.title} {...dlg} onClose={close} />}
    </main>
  )
}
