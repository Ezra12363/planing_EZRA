// PMS : Chambres / SPA / Restaurant / Terrains / Salles, catégories, tarifs, planning, blocages, événements
import { useEffect, useRef, useState } from 'react'
import Period from './Period'
import { useInteract } from './Interact'
import { slotsAt, resasOf } from '../lookup'
import { sortRooms, floorOf, Th } from './sort'
import { ViewMenu } from './Pops'
import { VIEWS, viewRange } from '../data'
import { blockSpans } from '../cdc'
import { createPortal } from 'react-dom'
import '../start.css'
import { FLAGS } from '../data'
import { applyCdc, guest, overlapsNight, nightSpan } from '../cdc'
import { Shape, Recap } from './Cdc'
import Timeline, { ACTS } from './Timeline'
import ResaSelect from './ResaSelect'
import SplitResa from './SplitResa'
import Folio, { PREST, COLORS, status, FRQ, detail, tableOf } from './Folio'
import { ar, addDays, natSort } from '../data'
import FitBox from './FitBox'
import StayPanel from './StayPanel'
import { planWant } from '../planWant'

const TYPES = ['Chambre', 'SPA', 'Table', 'Terrain', 'Salle'], PDV = ['HOTEL', 'SPA', 'RESTAURANT', 'SALLE']
const FORMS = { Chambre: ['DBLE', 'TWIN', 'TRIPLE', '2 DBLE', 'Double', 'Simple', 'Twin (deux lits séparés)', '1 Double + 1 petit lit', 'Double avec canapé', '2 Doubles + 2 lits', '3 Doubles', 'Quad (2 grands lits)', 'Familiale', '3 petits lits', '4 petits lits', '6 lits simples'], SPA: ['Box 1 lit', 'Box 2 lits Twin', 'Box chaise', 'Coiffeuse'], Salle: ['Salle'], Table: ['Table ronde 4P', 'Table carrée 2P', 'Table carrée 4P', 'Table rectangle 6P', 'Table salon 6P', 'Table bar 1P'], Terrain: ['Tennis', 'Padel', 'Terrain'] }
const ST = { libre: ['Libre propre', '#22c55e'], resa: ['Réservé (arrivée)', '#86efac'], occ: ['Occupé propre', '#fde047'], sale: ['Occupé sale', '#ef4444'], net: ['Nettoyage propre', '#8b5cf6'], blanc: ['Nettoyage léger et à blanc', '#ffffff'], day: ['Day use', '#ec4899'], tsale: ['Très sale', '#111827'] }
const COL = [['Bleu clair', '#66b0ff'], ['Vert', '#bfff00'], ['Jaune', '#ffff00'], ['Violet', '#660066'], ['Bleu', '#006eff'], ['Marron', '#cc6600'], ['Rouge', '#ff0000']]
const REASONS = ['Fuite d’eau', 'WC', 'Literie', 'Peinture', 'Rafraîchir', 'Climatisation', 'Chauffage', 'Clé', 'Famille', 'Privatisation', 'TV - Chaîne', 'Wifi', 'Électricité']
// ordre par défaut de la liste des plannings (day use et nuitée côte à côte)
const ORDER = ['dayuse', 'nuit', 'spa', 'resto', 'salle', 'terrain']
const h2 = (m) => String(Math.floor(m / 60)).padStart(2, '0') + 'H' + (m % 60 ? String(m % 60).padStart(2, '0') : '')
const DAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const wd = (d) => new Date(d + 'T12:00').getDay()
const dm = (d) => d.slice(8) + '/' + d.slice(5, 7)
const MONTH_NAMES = ['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE']
// semaine ISO 8601 (lundi = premier jour)
const isoWeek = (day) => {
  const t = new Date(day + 'T00:00:00Z')
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)
}
// jours consécutifs regroupés (mois, semaine)
const groups = (days, key) => days.reduce((a, x) => { const k = key(x), last = a[a.length - 1]; if (last && last.key === k) last.n++; else a.push({ key: k, first: x, n: 1 }); return a }, [])
// évènements : une seule ligne, une de plus seulement quand des évènements se chevauchent
const eventLanes = (events, days) => {
  const lanes = []
  for (const e of [...events].sort((a, b) => a.from.localeCompare(b.from))) {
    const at = days.map((x, i) => (x >= e.from && x <= e.to ? i : -1)).filter((i) => i >= 0)
    if (!at.length) continue
    let lane = lanes.find((l) => at.every((i) => !l[i]))
    if (!lane) lanes.push((lane = Array(days.length).fill(null)))
    at.forEach((i) => { lane[i] = e })
  }
  if (!lanes.length) lanes.push(Array(days.length).fill(null))
  return lanes
}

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

// données PMS à jour (ressources du cahier de charge), lisibles aussi par les tickets
export function pmsData(db, fallback, today) {
  return applyCdc(db.pms || fallback || seeded(today), today)
}
// même objet à chaque rendu : la démonstration n’est générée qu’une fois
let memo = {}
const seeded = (today) => (memo.today === today ? memo.data : (memo = { today, data: seed(today) }).data)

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
  const [ak, setAk] = useState(() => planWant.k || db.pms?.pref?.[0] || ORDER[0])
  useEffect(() => { planWant.k = null }, [])
  const [list, setList] = useState(false)
  const [bar, setBar] = useState(null)
  const [show, setShow] = useState({ flag: true, tel: true })
  const [p] = useState(() => db.pms || seeded(today))
  const d = pmsData(db, p, today)
  // les données initiales sont enregistrées avant toute réservation
  const save = (patch) => setDb((s) => ({ ...s, pms: { ...(s.pms || p), v3: true, cdc: 1, du: 1, archive: d.archive, sp: 2, cats: d.cats, rooms: d.rooms, resas: d.resas, slots: d.slots, ...patch } }))
  const [tab, setTab] = useState('plan')
  const [type, setType] = useState('Chambre')
  const [date, setDate] = useState(today)
  const [views, setViews] = useState({})
  const [vpop, setVpop] = useState(null)
  const [tarif, setTarif] = useState(false)
  const [menu, setMenu] = useState(null)
  const [tprice, setTprice] = useState(false)
  const [sort, setSort] = useState(null)
  const [dlg, setDlg] = useState(null)
  const boss = me.role !== 'emp'
  // période affichée ; sans choix, l'hôtel montre 7 jours à partir d'hier et les autres plannings la journée
  const range = (view, nuit) => (view === 'jour' ? { start: date, n: 1 } : view === 'mois' ? { start: date, n: new Date(+date.slice(0, 4), +date.slice(5, 7), 0).getDate() + (date.endsWith('-01') ? 0 : 1) } : view ? viewRange(view, date) : nuit ? { start: addDays(date, -1), n: 7 } : { start: date, n: 1 })
  const curKey = (db.pms?.act?.[ak]?.on === false ? null : ak)
  const allowed = (k) => (curKey === 'nuit' ? k !== 'jour' : ['jour', 'sem', 'q15', 's21'].includes(k))
  const view = allowed(views[curKey]) ? views[curKey] : null
  const { start, n: len } = range(view, curKey === 'nuit')
  const days = Array.from({ length: len }, (_, i) => addDays(start, i))
  const shift = (dir) => setDate(!view ? addDays(date, dir * (curKey === 'nuit' ? 7 : 1)) : view === 'jour' ? addDays(date, dir) : dir < 0 ? addDays(start, -1) : addDays(start, len))
  const rooms = sortRooms(d.rooms.filter((r) => r.type === (tab === 'plan' ? 'Chambre' : type)).sort((a, b) => (a.ord || 999) - (b.ord || 999)), sort, d.cats)
  // ressources d'un planning, dans l'ordre choisi
  const listOf = (t) => sortRooms(d.rooms.filter((r) => r.type === t && r.active).sort((a, b) => (a.ord || 999) - (b.ord || 999)), sort, d.cats)
  const catOf = (id) => d.cats.find((c) => c.id === id) || {}
  const covers = (r, day) => day >= r.from && day < addDays(r.from, r.nights)
  const stateOf = (room) => {
    const r = d.resas.find((x) => x.room === room.id && x.st !== 'done' && covers(x, today))
    if (r?.st === 'in') return today > r.from && r.clean !== today ? 'sale' : 'occ'
    return r && room.hk === 'libre' ? 'resa' : room.hk
  }
  const price = (room, from, nights, pers) => { const c = catOf(room.catId); return Array.from({ length: nights }, (_, i) => +c[(c.perPerson && pers < 2 ? 'p1_' : c.perPerson ? 'p2_' : 'p1_') + (d.rates[room.catId + '|' + addDays(from, i)] || 0)] || 0).reduce((a, b) => a + b, 0) }
  // un blocage avec des heures ne ferme pas la nuitée
  const blocked = (id, day) => d.blocks.find((b) => !b.h1 && !b.h2 && b.rooms.includes(id) && day >= b.from && day <= b.to && b.days.includes(wd(day)))
  const upsert = (key, item) => save({ [key]: item.id && d[key].some((x) => x.id === item.id) ? d[key].map((x) => (x.id === item.id ? item : x)) : [...d[key], { ...item, id: item.id || uid() }] })
  const drop = (key, id) => { save({ [key]: d[key].filter((x) => x.id !== id) }); setDlg(null) }
  const close = () => setDlg(null)

  const roomFields = (f) => [['name', 'Nom / Numéro', 'text', true], ['type', 'Type', TYPES, true], ['form', 'Forme', FORMS[f.type] || [], true], ['catId', 'Catégorie', d.cats.map((c) => [c.id, c.label]), true], ['pdv', 'Point de vente', PDV, true],
    ['ord', 'N° d’ordre (caché)', 'number'], ...(f.type === 'Table' ? [['lieu', 'Lieu', ['RESTAURANT', 'PISCINE', 'VIP']]] : []), ['places', 'Places', 'number'], ['adults', 'Adultes max', 'number'], ['kids', 'Enfants max', 'number'], ['surface', 'Surface (m²)', 'number'], ['building', 'Bâtiment'], ['floor', 'Étage'], ['view', 'Vue', ['Jardin', 'Avenue', 'Mer']],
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
  const block = (b, type) => setDlg({ title: 'Blocage', fields: [['from', 'Début', 'date', true], ['to', 'Fin', 'date', true], ['room', 'Ressource', d.rooms.filter((r) => !type || r.type === type).map((r) => [r.id, r.name]), true], ...(type && type !== 'Chambre' ? [['h1', 'De (vide = journée)', 'time'], ['h2', 'À', 'time']] : []), ['reason', 'Raison', REASONS, true], ['comment', 'Commentaire', 'text', true]], init: b ? { ...b, room: b.rooms[0] } : { from: today, to: today },
    onSave: (f) => { if (f.to < f.from || (f.h1 && f.h2 && f.h2 <= f.h1)) return say('Dates ou heures invalides.', 'err'); upsert('blocks', { ...f, rooms: [f.room], days: [0, 1, 2, 3, 4, 5, 6] }); close() }, onDelete: b && (() => drop('blocks', b.id)) })
  const event = (e) => setDlg({ title: 'Événement', fields: [['name', 'Nom', 'text', true], ['pdv', 'Point de vente', PDV, true], ['from', 'Début', 'date', true], ['to', 'Fin', 'date', true], ['bg', 'Couleur de fond', 'color'], ['fg', 'Couleur du texte', 'color']], init: e || { pdv: 'HOTEL', from: today, to: today, bg: '#ef4444', fg: '#ffffff' },
    onSave: (f) => { if (f.to < f.from) return say('Dates invalides.', 'err'); upsert('events', f); close() }, onDelete: e?.id && (() => drop('events', e.id)) })

  const NIGHT = ['tax', 'vig', 'lit']
  const prest = (d.prest || PREST).map((x) => (x.night !== undefined ? x : { ...x, night: NIGHT.includes(x.id), perPerson: ['tax', 'vig'].includes(x.id) ? false : x.perPerson }))
  const editPrest = (x) => setDlg({ title: 'Prestation automatique', fields: [['name', 'Désignation', 'text', true], ['pu', 'Prix unitaire', 'number', true], ['frq', 'Fréquence', Object.entries(FRQ).map(([k, l]) => [k, k + ' · ' + l]), true], ['j1', 'Présentation sur facture à J+1', 'checkbox'], ['night', 'Par nuitée (ignoré si par personne)', 'checkbox'], ['perPerson', 'Prix par personne', 'checkbox'], ['on', 'Coché par défaut', 'checkbox'], ['must', 'Obligatoire', 'checkbox']], init: x || { frq: 'J', perPerson: true },
    onSave: (v) => { const f = { ...v, night: !v.perPerson && !!v.night }; save({ prest: x ? prest.map((y) => (y.id === x.id ? f : y)) : [...prest, { ...f, id: uid() }] }); close() }, onDelete: x && (() => { save({ prest: prest.filter((y) => y.id !== x.id) }); close() }) })
  const info = (r) => { const c = db.clients.find((x) => x.id === r.cl); return '#' + d.rooms.find((x) => x.id === r.room)?.name + ' · ' + r.pers + ' pers · ' + r.name + (c && show.flag && c.fl ? ' · ' + c.fl : '') + (show.tel && (c?.tel || r.tel) ? ' · ' + (c?.tel || r.tel) : '') }
  const resa = (room, day, r) => setFolio({ room, init: r || { from: day } })
  const oldResa = (room, day, r) => setDlg({ title: room.name + (r ? ' · ' + r.name + ' · ' + ar(price(room, r.from, r.nights, r.pers)) : ' · nouvelle réservation'), fields: [['name', 'Client', 'text', true], ['from', 'Arrivée', 'date', true], ['nights', 'Nuitées / jours', 'number', true], ['pers', 'Personnes', 'number', true], ['st', 'Statut', [['resa', 'Réservation'], ['in', 'Check-in (arrivé)'], ['done', 'Départ facturé']], true], ...(r ? [['recouche', 'Recouche faite aujourd’hui', 'checkbox']] : [])],
    init: r ? { ...r, recouche: r.clean === today } : { room: room.id, from: day, nights: 1, pers: 1, st: 'resa' },
    onSave: ({ recouche, ...f }) => {
      const end = addDays(f.from, f.nights)
      if (f.nights < 1 || f.pers > room.places) return say('Nuitées ou personnes invalides.', 'err')
      if (f.st !== 'done' && (d.resas.some((x) => x.id !== f.id && x.room === room.id && x.st !== 'done' && x.from < end && addDays(x.from, x.nights) > f.from) || Array.from({ length: f.nights }, (_, i) => addDays(f.from, i)).some((x) => blocked(room.id, x)))) return say('Chambre occupée ou bloquée sur ces dates.', 'err')
      const item = { ...f, id: f.id || uid(), clean: recouche ? today : '' }
      // départ facturé : la chambre passe en nettoyage
      save({ resas: [...d.resas.filter((x) => x.id !== item.id), item], rooms: f.st === 'done' && r?.st !== 'done' ? d.rooms.map((x) => (x.id === room.id ? { ...x, hk: 'net' } : x)) : d.rooms }); close()
    }, onDelete: r && (() => drop('resas', r.id)) })

  const [ctx, setCtx] = useState(null)
  const [pdvF, setPdvF] = useState('TOUS')
  const [off, setOff] = useState([])
  const topRef = useRef(null), footRef = useRef(null)
  const sync = (from, to) => { if (to.current && to.current.scrollLeft !== from.current.scrollLeft) to.current.scrollLeft = from.current.scrollLeft }
  const [fst, setFst] = useState('')
  const [cut, setCut] = useState(null)
  const [colMenu, setColMenu] = useState(null)
  const openCtx = (e, room, r) => { e.preventDefault(); setCtx({ room, r, x: Math.min(e.clientX, window.innerWidth - 240), y: Math.min(e.clientY, window.innerHeight - 260) }) }
  const putResas = (resas) => save({ resas })
  // N° de résa et « créée le … par » attribués à l'enregistrement
  const stamp = (list) => {
    let n = Math.max(db.counters.res || 0, ...[...d.resas, ...(d.slots || []), ...db.bks].map((x) => +(x.resa ?? x.no) || 0))
    const items = list.map((x) => (x.resa || x.created ? x : { ...x, resa: ++n, resaYear: +today.slice(0, 4), created: { at: today + ' ' + new Date().toTimeString().slice(0, 5), by: me.name } }))
    setDb((s) => ({ ...s, counters: { ...s.counters, res: Math.max(s.counters.res || 0, n) } }))
    return items
  }
  const duplicate = ({ r, room }) => {
    const from = addDays(r.from, r.nights)
    if (d.resas.some((x) => x.room === room.id && x.st !== 'done' && x.from < addDays(from, r.nights) && addDays(x.from, x.nights) > from)) return say('Les dates suivantes sont déjà occupées.', 'err')
    putResas([...d.resas, { ...r, id: uid(), from, st: 'resa', arr: [], sale: undefined, no: undefined, extras: undefined, resa: undefined, created: undefined, doneOn: undefined }]); say('Réservation dupliquée à la suite.')
  }
  const split = ({ r, room }) => {
    if (r.nights < 2 || r.st === 'done') return say('Découpage possible sur 2 nuitées ou plus, avant le départ.', 'err')
    setCut({ r, room })
  }
  // conflit bloquant ; un day use le matin du départ est seulement signalé (départ à avancer)
  const hardDu = (s, r) => overlapsNight(s, r) && s.from !== addDays(r.from, r.nights)
  const departNote = (room, from, nights) => { const end = addDays(from, nights); const s = (d.slots || []).filter((x) => x.st !== 'done' && x.from === end && overlapsNight(x, { room: room.id, from, nights })).sort((a, b) => a.h1 - b.h1)[0]; return s ? 'Day use le ' + dm(end) + ' : départ à prévoir avant ' + h2(s.h1) : '' }
  const freeNight = (room, day) => !blocked(room.id, day) && !d.resas.some((x) => x.room === room.id && x.st !== 'done' && covers(x, day)) && !(d.slots || []).some((x) => x.st !== 'done' && hardDu(x, { room: room.id, from: day, nights: 1 }))
  const doSplit = (at, target, nc) => {
    const { r, room } = cut
    const a = Math.round((Date.parse(at) - Date.parse(r.from)) / 86400000), grp = r.grp || uid()
    const second = { ...r, extras: undefined, id: uid(), room: target.id, from: at, nights: r.nights - a, arr: [], st: r.st === 'in' ? 'resa' : r.st, grp, nc, no: nc ? r.no : undefined, priceRoom: r.priceRoom || room.id }
    const sale = (db.sales || []).find((x) => x.id === r.sale)
    if (sale?.fct) { second.sale = undefined; second.no = undefined }
    else if (sale) {
      // lignes du ticket qui concernent la 2e partie (même prix qu'avant la découpe)
      const priceOf = (day) => price(d.rooms.find((q) => q.id === second.priceRoom) || room, day, 1, r.pers || 1)
      const moved = detail(second, room, (r.rows || []).filter((x) => x.frq !== 'ADA' && x.frq !== 'ADE'), priceOf).map((l) => dm(l.date) + ' · ' + l.label)
      if (nc) setDb((s) => ({ ...s, sales: s.sales.map((t) => (t.id === sale.id ? { ...t, lines: t.lines.map((l) => (moved.includes(l.label) ? { ...l, label: l.label.replace(tableOf(room) + ' · ', tableOf(target) + ' · ') } : l)) } : t)) }))
      else {
        setDb((s) => ({ ...s, sales: s.sales.map((t) => (t.id === sale.id ? { ...t, lines: t.lines.filter((l) => !moved.includes(l.label)) } : t)) }))
        second.sale = undefined; second.no = undefined
      }
    }
    // les prestations d'arrivée ne sont pas comptées deux fois
    second.rows = r.rows?.map((x) => (x.frq === 'ADA' || x.frq === 'ADE' ? { ...x, on: false } : x))
    const first = { ...r, nights: a, grp, nc, rows: r.rows?.map((x) => (x.frq === 'ADD' ? { ...x, on: false } : x)) }
    putResas([...d.resas.filter((x) => x.id !== r.id), first, second])
    setCut(null); say('Réservation découpée.')
  }
  const createGroup = (list, { cl, same }) => {
    const grp = uid()
    const items = list.map((l) => ({ id: uid(), room: l.room.id, from: l.from, nights: l.nights, ...(l.h1 != null && { h1: l.h1, h2: l.h2 }), pers: 1, kids: 0, st: 'resa', cl, arr: [], rem: 0, note: '', grp, same, nc: l.nc }))
    const key = items[0].h1 != null ? 'slots' : 'resas'
    save({ [key]: [...(d[key] || []), ...stamp(items)] })
    say(list.length + ' réservation(s) enregistrée(s).')
  }
  const cancel = ({ r }) => { if (r.st === 'in' || r.st === 'done') return say('Impossible après le check-in.', 'err'); if ((r.arr || []).length) return say('Des arrhes existent : retirez-les d’abord dans la réservation.', 'err'); putResas(d.resas.filter((x) => x.id !== r.id)) }
  const acts = ACTS.map((a) => ({ ...a, ...d.act?.[a.k] }))
  const act = acts.find((a) => a.k === ak && a.on !== false) || acts.find((a) => a.on !== false) || acts[0]
  const slots = d.slots || []
  const clash = (s) => slots.some((x) => x.id !== s.id && x.room === s.room && x.from === s.from && x.st !== 'done' && x.h1 < s.h2 && x.h2 > s.h1) ||
    blockSpans(d.blocks, s.room, s.from).some(([a, b]) => a < s.h2 && b > s.h1) || d.resas.some((x) => x.st !== 'done' && overlapsNight(s, x) && !(s.from === addDays(x.from, x.nights) && slots.some((o) => o.id === s.id && o.from === s.from && o.h1 === s.h1 && o.h2 === s.h2)))
  // heures déjà prises d'une ressource : réservations, blocages et nuitées
  const busyHours = (room, day) => [...slotsAt(slots, room.id, day).filter((x) => x.st !== 'done').map((x) => [x.h1, x.h2]),
    ...blockSpans(d.blocks, room.id, day).map(([a, b]) => [a, b]),
    ...resasOf(d.resas, room.id).filter((x) => x.st !== 'done').map((x) => nightSpan(x, day)).filter(Boolean)]
  const setAct = (k, patch) => save({ act: { ...d.act, [k]: { ...d.act?.[k], ...patch } } })
  const rank = (k) => { const o = d.pref || ORDER; return o.includes(k) ? o.indexOf(k) : 99 }
  const plans = acts.filter((a) => a.on !== false).sort((a, b) => rank(a.k) - rank(b.k))
  const move = (i, n) => { const o = plans.map((a) => a.k); [o[i], o[i + n]] = [o[i + n], o[i]]; save({ pref: o }) }
  const openPlan = (a) => { setAk(a.k); setTab('plan'); setList(false) }
  // ---------- actions communes : survol, glisser, prolonger, confirmer ----------
  const amountOf = (r, room) => {
    if (r.h1 != null) return Math.round((r.pu ?? acts.find((a) => a.type === room.type && a.k !== 'nuit')?.price ?? 0) * Math.max(0, Math.round((r.h2 - r.h1) / 6) / 10) * (1 - (r.rem || 0) / 100))
    return Math.round((r.pu ? r.pu * r.nights : price(d.rooms.find((q) => q.id === r.priceRoom) || room, r.from, r.nights, r.pers || 1)) * (1 - (r.rem || 0) / 100))
  }
  const nightFree = (r) => !slots.some((x) => x.st !== 'done' && hardDu(x, r)) && !d.resas.some((x) => x.id !== r.id && x.room === r.room && x.st !== 'done' && x.from < addDays(r.from, r.nights) && addDays(x.from, x.nights) > r.from) && !Array.from({ length: r.nights }, (_, i) => addDays(r.from, i)).some((x) => blocked(r.room, x))
  const ix = useInteract({ db, setDb, rooms: d.rooms, resas: d.resas, slots, save, boss, today, say, clash, nightFree, amount: amountOf,
    open: (room, r) => setFolio({ room, hourly: r.h1 != null ? acts.find((a) => a.type === room.type && a.k !== 'nuit')?.price : undefined, init: r }) })
  const openMenu = (e) => { e.preventDefault(); setMenu({ x: Math.min(e.clientX, window.innerWidth - 230), y: Math.min(e.clientY, window.innerHeight - 330) }) }
  // bouton « période » : dans l'en-tête pour l'hôtel, sur la ligne des jours pour les autres plannings
  const viewBtn = <button className="btn pvbtn" aria-haspopup="menu" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); setVpop({ x: Math.min(b.left, window.innerWidth - 300), y: Math.min(b.bottom + 4, Math.max(8, window.innerHeight - 580)) }) }}>▽ {view ? VIEWS.find((v) => v.k === view).l.replace(' (par heure)', '') : act.k === 'nuit' ? 'Semaine' : 'Journée'} ▾</button>
  // colonnes de gauche du planning nuitée, communes aux deux tableaux (chambres et récapitulatif)
  const left = [['name', 82], ['cat', 58], ['form', 62], ['lit', 68], ['floor', 56], ['places', 48]].filter(([k]) => !off.includes(k))
  const minW = left.reduce((a, x) => a + x[1], 0) + days.length * (len > 15 ? 52 : 120)
  const colgroup = <colgroup>{left.map(([k, w]) => <col key={k} style={{ width: w }} />)}{days.map((x) => <col key={x} />)}</colgroup>
  const lead = (num, cat, label, nb, pax) => { const wide = ['form', 'lit'].filter((k) => !off.includes(k)).length; return <><th>{num}</th><th className="col-cat">{cat}</th>{wide > 0 && <th className="des" colSpan={wide}>{label}</th>}<th className="col-floor">{nb}</th><th className="col-places">{pax}</th></> }
  return (
    <main className="shop">
      <div className="cdc-head">
        <div className="cdc-pick"><button className={'btn' + (tab === 'plan' ? ' blue' : '')} aria-expanded={list} onClick={() => setList(!list)}>📅 Planning : {act.label} ▾</button>
          {list && <><div className="pms-veil" onClick={() => setList(false)} /><ul className="cdc-list">{plans.map((a, i) => <li key={a.k} className={act.k === a.k ? 'on' : ''}><button onClick={() => openPlan(a)}>{a.label}</button>
            {boss && <><button className="ord" aria-label={'Monter ' + a.label} disabled={!i} onClick={() => move(i, -1)}>▲</button><button className="ord" aria-label={'Descendre ' + a.label} disabled={i === plans.length - 1} onClick={() => move(i, 1)}>▼</button></>}</li>)}
            {boss && <li className="hint">▲▼ : ordre préféré du client, le 1er s’ouvre par défaut</li>}</ul></>}</div>
        {tab === 'plan' && viewBtn}
        <div className="cdc-slot" ref={setBar} />
        {boss && <button className={'btn' + (tab !== 'plan' ? ' blue' : '')} onClick={() => setTab(tab === 'plan' ? 'param' : 'plan')}>⚙ Paramétrage</button>}
      </div>
      {tab !== 'plan' && <div className="row">{[['param', 'Activités'], ['rooms', 'Liste'], ['cats', 'Catégories'], ['prest', 'Prestations auto']].map(([k, l]) => <button key={k} className={'btn' + (tab === k ? ' blue' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>}
      {tab === 'rooms' && <div className="row">{TYPES.map((t) => <button key={t} className={'btn' + (type === t ? ' blue' : '')} onClick={() => setType(t)}>{t} ({d.rooms.filter((r) => r.type === t).length})</button>)}</div>}

      {tab === 'plan' && act.k !== 'nuit' && len === 1 && <Timeline key={act.k} ix={ix} viewBtn={viewBtn} date={date} setDate={setDate} blocks={d.blocks} onBlock={(b) => boss && block(b, act.type)} act={act} bar={bar} resas={d.resas} onNight={(room, r) => setFolio({ room, init: r })} db={db} today={today} slots={slots} cats={d.cats} rooms={listOf(act.type)} sort={sort} setSort={setSort}
        onNew={(room, from, h1) => setFolio({ room, hourly: act.price, init: { from, h1, h2: Math.min(act.close * 60, h1 + act.dur), nights: 1 } })}
        onOpen={(room, r) => setFolio({ room, hourly: act.price, init: r })} />}

      {tab === 'plan' && (act.k === 'nuit' ? len > 92 : len > 1) && <>
        {bar && act.k !== 'nuit' && createPortal(<div className="cdc-tools"><button className="btn" aria-label="Période précédente" onClick={() => shift(-1)}>◀</button><button className="btn" onClick={() => setDate(today)}>Aujourd’hui</button><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><button className="btn" aria-label="Période suivante" onClick={() => shift(1)}>▶</button></div>, bar)}
        
        <Period ix={ix} act={act} db={db} today={today} days={days} cats={d.cats} slots={slots} resas={d.resas} blocks={d.blocks} rooms={listOf(act.type)} sort={sort} setSort={setSort}
          onDay={(day) => { setDate(day); setViews({ ...views, [curKey]: 'jour' }) }}
          onOpen={(room, r) => setFolio({ room, hourly: act.k === 'nuit' ? undefined : act.price, init: r })} />
      </>}

      {tab === 'param' && boss && <div className="rs-scroll"><table className="lst"><thead><tr>{['Activité', 'Active', 'Ouverture (h)', 'Fermeture (h)', 'Durée par défaut (min)', 'Prix par heure (Ar)', 'Ressources'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
        {acts.map((a) => <tr key={a.k}><td><b>{a.label}</b></td><td><input type="checkbox" aria-label={a.label} checked={a.on !== false} onChange={(e) => setAct(a.k, { on: e.target.checked })} /></td>
          {['open', 'close', 'dur', 'price'].map((k) => <td key={k}>{a.k === 'nuit' ? '—' : <input type="number" min="0" max={k === 'open' || k === 'close' ? 24 : undefined} aria-label={a.label + ' ' + k} defaultValue={a[k]} style={{ width: 90 }} onBlur={(e) => {
            const v = +e.target.value
            if ((k === 'open' && !(v >= 0 && v < a.close)) || (k === 'close' && !(v > a.open && v <= 24)) || (k === 'dur' && v < 1) || v < 0) { e.target.value = a[k]; return say('Valeur invalide.', 'err') }
            setAct(a.k, { [k]: v })
          }} />}</td>)}
          <td><button className="xs pay" onClick={() => { setType(a.type); setTab('rooms') }}>{d.rooms.filter((r) => r.type === a.type).length} · gérer</button></td></tr>)}
      </tbody></table><p>Le tarif des nuitées se règle dans « Catégories ».</p></div>}

      {tab === 'plan' && act.k === 'nuit' && len <= 92 && <>
        {bar && createPortal(<div className="cdc-tools"><button className="btn" onClick={() => shift(-1)}>◀</button><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><button className="btn" onClick={() => shift(1)}>▶</button>
          <button className="btn" onClick={openMenu}>☰ Vues et actions</button>{tarif && boss && <button className="btn blue" onClick={rates}>Appliquer des tarifs</button>}</div>, bar)}
        <div className="row pms-st"><span>STATUT</span>
          <button className={'xs ' + (fst ? 'line' : 'dark')} onClick={() => setFst('')}>Tous</button>
          {[...Object.entries(COLORS), ['du', ['☀ Day use', '#db2777']]].map(([k, [n, c]]) => <button key={k} className={'xs ' + (fst === k ? 'dark' : 'line')} aria-pressed={fst === k} onClick={() => setFst(fst === k ? '' : k)}><i className="tl-sw" style={{ background: c }} />{n}</button>)}
          {[['flag', 'Drapeau'], ['tel', 'N° téléphone']].map(([k, l]) => <button key={k} className={'xs ' + (show[k] ? 'dark' : 'line')} aria-pressed={!!show[k]} onClick={() => setShow({ ...show, [k]: !show[k] })}>{show[k] ? '☑' : '☐'} {l}</button>)}
        </div>
        <div className="nuit-wrap">
        <StayPanel db={db} resas={d.resas} rooms={d.rooms} today={today} prest={prest} price={(r, room, day) => price(d.rooms.find((q) => q.id === r.priceRoom) || room, day, 1, r.pers || 1)} onOpen={(room, r) => setFolio({ room, init: r })} />
        <div className="nuit-main"><FitBox><div className="rs-scroll pms-scroll" ref={topRef} onScroll={() => sync(topRef, footRef)}><table className={'pms cdc nuit' + (len > 15 ? ' serre' : '') + (rooms.filter((r) => r.active).length > 20 ? ' dense' : '')} style={{ minWidth: minW }}>
          {colgroup}
          <thead>
            {eventLanes(d.events, days).map((lane, k, all) => <tr key={k} className="ev">
              {k === 0 && <th colSpan={6 - off.length} rowSpan={all.length}>Évènements{boss && <button type="button" className="ev-add" title="Ajouter un évènement" aria-label="Ajouter un évènement" onClick={() => event()}>＋</button>}</th>}
              {days.map((x, i) => {
                const e = lane[i]
                if (e && i > 0 && lane[i - 1] === e) return null
                let span = 1
                while (e && lane[i + span] === e) span++
                return <td key={x} colSpan={span} onClick={() => boss && event(e || { pdv: 'HOTEL', from: x, to: x, bg: '#ef4444', fg: '#ffffff', name: '' })} title={e ? e.name + ' · ' + dm(e.from) + ' – ' + dm(e.to) : boss ? 'Ajouter un évènement le ' + dm(x) : ''}>{e && <div style={{ background: e.bg, color: e.fg }}>{e.name}</div>}</td>
              })}
            </tr>)}
            <tr>{[['name', 'N° chamb.'], ['cat', 'Cat.'], ['form', 'Forme'], ['lit', 'Literie'], ['floor', 'Étage'], ['places', 'Pers']].map(([k, h]) => <th key={h} rowSpan={3} className={'col-' + k} onContextMenu={(e) => { e.preventDefault(); setColMenu({ x: Math.min(e.clientX, window.innerWidth - 180), y: e.clientY }) }}><Th k={k} label={h} sort={sort} setSort={setSort} /></th>)}
              {groups(days, (x) => x.slice(0, 7)).map((m) => <th key={m.key} colSpan={m.n} className="mois">{MONTH_NAMES[+m.key.slice(5) - 1]} {m.key.slice(0, 4)}</th>)}</tr>
            <tr>{groups(days, isoWeek).map((w) => <th key={w.first} colSpan={w.n} className="sem" title={'Semaine ' + w.key + ' : lundi ' + dm(addDays(w.first, -((wd(w.first) + 6) % 7))) + ' → dimanche ' + dm(addDays(w.first, (7 - wd(w.first)) % 7))}>{w.n > 1 ? 'Semaine ' : 'S'}{w.key}{w.n > 3 ? ' · Lun ' + dm(addDays(w.first, -((wd(w.first) + 6) % 7))) + ' → Dim ' + dm(addDays(w.first, (7 - wd(w.first)) % 7)) : ''}</th>)}</tr>
            <tr>{days.map((x) => <th key={x} className={'jour' + (x === today ? ' now' : wd(x) % 6 === 0 ? ' we' : '')} onContextMenu={openMenu}>{DAYS[wd(x)]} {dm(x)}</th>)}</tr>
          </thead>
          <tbody>{rooms.filter((r) => r.active).map((room) => {
            const c = catOf(room.catId), s = stateOf(room)
            return (
              <tr key={room.id}>
                <th style={{ background: room.color, color: room.text }}><select aria-label={'État ' + room.name} title={ST[s][0]} className="hk" style={{ background: ST[s][1] }} value={room.hk} onChange={(e) => upsert('rooms', { ...room, hk: e.target.value })}>{Object.entries(ST).filter(([k]) => k !== 'resa').map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select> {room.name}</th>
                <td className="col-cat" style={{ background: c.color }}>{c.code}</td><td className="col-form"><Shape room={room} /></td><td className="col-lit">{room.form}</td><td className="col-floor">{floorOf(room)}</td><td className="col-places">{room.places}P</td>
                {days.map((x, i) => {
                  if (tarif) { const n = d.rates[room.catId + '|' + x] || 0; return <td key={x} style={{ background: COL[n][1], color: n >= 3 ? '#fff' : '#111' }}>{(+c['p1_' + n] || 0).toLocaleString('fr-FR')}</td> }
                  const stayOn = (day) => (blocked(room.id, day) ? null : resasOf(d.resas, room.id).find((q) => covers(q, day)))
                  const b = blocked(room.id, x), r = resasOf(d.resas, room.id).find((q) => covers(q, x))
                  const stay = stayOn(x)
                  // un séjour = UNE seule case sur toutes ses nuits affichées
                  if (stay && i > 0 && stayOn(days[i - 1])?.id === stay.id) return null
                  let span = 1
                  while (stay && i + span < days.length && stayOn(days[i + span])?.id === stay.id) span++
                  const col = r ? COLORS[status(r, db, today)][1] : ''
                  const dus = days.slice(i, i + span).map((day) => [...slotsAt(slots, room.id, day)].sort((a, z) => a.h1 - z.h1))
                  const hasDu = dus.some((l) => l.length)
                  const before = stay && i === 0 && covers(stay, addDays(x, -1)), after = stay && i + span === days.length && covers(stay, addDays(x, span))
                  const g = r && guest(r, db), c2 = r && db.clients.find((q) => q.id === r.cl)
                  return <td key={x} colSpan={span} data-room={room.id} data-day={x} data-span={span} className={'cell' + (span > 1 ? ' stay' : hasDu ? ' has-du' : '')} onContextMenu={(e) => r && boss && openCtx(e, room, r)} title={b ? b.reason + ' : ' + b.comment : ''} onClick={() => boss && (b ? block(b) : resa(room, x, r))}>
                    {hasDu && <div className="du-row" style={{ gridTemplateColumns: 'repeat(' + span + ', minmax(0, 1fr))' }}>{dus.map((l, k) => <div key={k}>{l.map((s) => <button key={s.id} {...ix.bind(s, room)} className={'du' + (fst && fst !== 'du' && status(s, db, today) !== fst ? ' dim' : '')} onPointerDown={undefined} onClick={(e) => { e.stopPropagation(); setFolio({ room, hourly: acts.find((a) => a.k === 'dayuse').price, init: s }) }}>☀ DAYUSE {h2(s.h1)}–{h2(s.h2)}{show.tel && (db.clients.find((q) => q.id === s.cl)?.tel || s.tel) && <small className="rsv-tel">📞 {db.clients.find((q) => q.id === s.cl)?.tel || s.tel}</small>}</button>)}</div>)}</div>}
                    {b ? <div className="rsv" style={{ background: '#9ca3af' }}>⛔ {b.reason}</div> : r && <div {...ix.bind(r, room)} className={'rsv who' + (fst && status(r, db, today) !== fst ? ' dim' : '')} style={{ background: col, color: ['paid', 'debt'].includes(status(r, db, today)) ? '#fff' : '#111' }}>{before && '◀ '}{show.flag && FLAGS[g.fl] && <i className="fl" style={{ background: FLAGS[g.fl].bg }} />} {g.label} – {r.pers || 1}P{r.nights > 1 ? ' · ' + r.nights + ' nuits' : ''}{after && ' ▶'}{show.tel && (c2?.tel || r.tel) && <small className="rsv-tel">📞 {c2?.tel || r.tel}</small>}{ix.handles(r, room)}</div>}
                  </td>
                })}
              </tr>
            )
          })}</tbody>
        </table></div>
        <div className="pms-footscroll" ref={footRef} onScroll={() => sync(footRef, topRef)}><table className={'pms cdc nuit' + (len > 15 ? ' serre' : '')} style={{ minWidth: minW }}>
          {colgroup}
          <tfoot><tr><th colSpan={left.length}>☀ Day use</th>{days.map((x) => <th key={x}>{rooms.reduce((a, r) => a + slotsAt(slots, r.id, x).length, 0)}</th>)}</tr><tr><th colSpan={left.length}>Disponibles (nuitée)</th>{days.map((x) => <th key={x}>{rooms.filter((r) => r.active && !blocked(r.id, x) && !resasOf(d.resas, r.id).some((q) => q.st !== 'done' && covers(q, x))).length}</th>)}</tr>
            <tr className="cat-head">{lead('N°', 'Cat.', 'Désignation', 'Nbre', 'Pax')}{days.map((x) => <th key={x}>ch. / pax</th>)}</tr>
            {d.cats.filter((c) => rooms.some((r) => r.catId === c.id)).map((c, i) => { const mine = rooms.filter((r) => r.active && r.catId === c.id); return <tr key={c.id}>{lead(String(i + 1).padStart(2, '0'), <span style={{ background: c.color }}>{c.code}</span>, c.label, mine.length, mine.reduce((a, r) => a + +r.places, 0))}{days.map((x) => { const free = mine.filter((r) => !blocked(r.id, x) && !resasOf(d.resas, r.id).some((q) => q.st !== 'done' && covers(q, x))); return <th key={x}>{free.length} / {free.reduce((a, r) => a + +r.places, 0)}</th> })}</tr> })}
          </tfoot>
        </table></div></FitBox></div>
        </div>
      </>}

      {tab === 'rooms' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editRoom({})}>Ajouter</button><button className="btn" onClick={multi}>Ajout multiple</button></div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Point de vente', 'Type', ['name', 'Désignation'], ['form', 'Forme'], ['floor', 'Étage'], 'Disponibilité', ['places', 'Pers'], ['cat', 'Catégorie'], 'Vue', 'Statut', ''].map((h, i) => <th key={i}>{Array.isArray(h) ? <Th k={h[0]} label={h[1]} sort={sort} setSort={setSort} /> : h}</th>)}</tr></thead><tbody>
          {rooms.map((r) => <tr key={r.id}><td>{r.pdv}</td><td>{r.type}</td><td><b>{r.name}</b></td><td><Shape room={r} /> {r.form}</td><td>{floorOf(r)}</td><td>{ST[stateOf(r)][0]}</td><td>{r.places}</td><td>{catOf(r.catId).label}</td><td>{r.view || '-'}</td><td>{r.active ? 'Activé' : 'Désactivé'}</td><td><button className="xs pay" onClick={() => editRoom(r)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}

      {tab === 'cats' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editCat()}>Ajouter</button></div>
        <div className="row">{['TOUS', ...new Set(d.cats.map((c) => c.pdv))].map((p) => <button key={p} className={'btn' + (pdvF === p ? ' blue' : '')} onClick={() => setPdvF(p)}>{p}</button>)}</div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Point de vente', 'Code', 'Libellé', 'Personnes', 'Tarification', 'Tarif de base', 'Statut', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>
          {d.cats.filter((c) => pdvF === 'TOUS' || c.pdv === pdvF).map((c) => <tr key={c.id}><td>{c.pdv}</td><td style={{ background: c.color }}>{c.code}</td><td><b>{c.label}</b></td><td>{c.persons}</td><td>{c.perPerson ? 'Par personne' : 'Par chambre'}</td><td>{ar(c.p1_0 || 0)}</td><td>{c.active ? 'Activé' : 'Désactivé'}</td><td><button className="xs pay" onClick={() => editCat(c)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}

      {tab === 'prest' && boss && <><div className="row"><span className="grow" /><button className="btn blue" onClick={() => editPrest()}>Ajouter</button></div>
        <div className="rs-scroll"><table className="lst"><thead><tr>{['Prestation', 'P.U', 'Frq', 'J+1', 'Par personne', 'Par nuitée', 'Coché par défaut', 'Obligatoire', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
          {prest.map((x) => <tr key={x.id}><td><b>{x.name}</b></td><td>{ar(x.pu)}</td><td>{x.frq}</td>{['j1', 'perPerson', 'night', 'on', 'must'].map((k) => <td key={k}>{x[k] ? 'OUI' : 'NON'}</td>)}<td><button className="xs pay" onClick={() => editPrest(x)}>Modifier</button></td></tr>)}
        </tbody></table></div></>}
      {folio && <Folio group={folio.init.grp ? [...d.resas, ...slots].filter((x) => x.grp === folio.init.grp && x.id !== folio.init.id) : []} db={db.pms?.sp === 2 ? db : { ...db, pms: d }} setDb={setDb} me={me} today={today} say={say} {...folio} prest={prest} onClose={() => setFolio(null)} onOpen={(s) => { setFolio(null); onOpen(s) }}
        nightPrice={(x) => folio.hourly ?? price(d.rooms.find((q) => q.id === folio.init.priceRoom) || folio.room, x, 1, folio.init.pers || 1)}
        busy={(r) => r.h1 != null ? clash({ ...r, room: folio.room.id }) : slots.some((x) => x.st !== 'done' && hardDu(x, { ...r, room: folio.room.id })) || d.resas.some((x) => x.id !== r.id && x.room === folio.room.id && x.st !== 'done' && x.from < addDays(r.from, r.nights) && addDays(x.from, x.nights) > r.from) || Array.from({ length: r.nights }, (_, i) => addDays(r.from, i)).some((x) => blocked(folio.room.id, x))}
        onStore={(raw) => { const id = raw.id || uid(); const item = raw.id && [...d.resas, ...slots].some((x) => x.id === raw.id) ? { ...raw, id } : stamp([{ ...raw, id }])[0]; setDb((s) => { const m = s.pms?.sp === 2 ? s.pms : d; const key = item.h1 != null ? 'slots' : 'resas'; return { ...s, pms: { ...m, [key]: [...(m[key] || []).filter((x) => x.id !== item.id), item], rooms: item.st === 'done' ? m.rooms.map((x) => (x.id === item.room ? { ...x, hk: 'net' } : x)) : m.rooms } } }) }}
        onDelete={folio.init.id && (() => { drop(folio.init.h1 != null ? 'slots' : 'resas', folio.init.id); setFolio(null) })} />}
      <ResaSelect key={'sel-' + act.k} enabled={boss && tab === 'plan' && !(act.k === 'nuit' && tarif)} night={act.k === 'nuit'} act={act} rooms={act.k === 'nuit' ? rooms.filter((r) => r.active) : listOf(act.type)}
        clients={db.clients.filter((c) => !c.counter)} free={freeNight} busy={busyHours} onCreate={createGroup} note={departNote}
        nat={natSort(Object.keys(FLAGS)).map((k) => ({ k, lab: FLAGS[k].lab }))} onClient={(c) => setDb((s) => ({ ...s, clients: [...s.clients, c] }))} />
      {cut && <SplitResa {...cut} rooms={rooms.filter((r) => r.active)} cats={d.cats} free={freeNight} onClose={() => setCut(null)} onSplit={doSplit} />}
      {ctx && <div className="pms-veil" onClick={() => setCtx(null)}><div className="pms-menu" style={{ left: ctx.x, top: ctx.y }}>
        <button onClick={() => resa(ctx.room, ctx.r.from, ctx.r)}>Ouvrir la réservation</button>
        <button onClick={() => duplicate(ctx)}>Dupliquer la réservation</button>
        <button onClick={() => split(ctx)}>Découper</button>
        <button onClick={() => cancel(ctx)}>Annuler la réservation</button>
        {ctx.r.st !== 'in' && ctx.r.st !== 'done' && <button onClick={() => resa(ctx.room, ctx.r.from, ctx.r)}>Faire le check-in</button>}
        {[ctx.r.sale, ...(ctx.r.extras || [])].map((id) => (db.sales || []).find((x) => x.id === id)).filter(Boolean).map((x) => <button key={x.id} onClick={() => onOpen(x)}>Voir le ticket {db.settings.tkPre}/{x.tkYear}/{String(x.tk).padStart(6, '0')} #{ctx.room.name}{x.extraOf ? ' EXTRA' : ''}</button>)}
        <button onClick={() => resa(ctx.room, ctx.r.from, { ...ctx.r, view: 'detail' })}>Détails de pré-facturation</button>
        <button onClick={() => resa(ctx.room, ctx.r.from, { ...ctx.r, view: 'devis' })}>Voir le devis A4</button>
      </div></div>}
      {off.length > 0 && <style>{off.map((k) => '.pms.cdc .col-' + k).join(',') + '{display:none}'}</style>}
      {colMenu && <div className="pms-veil" onClick={() => setColMenu(null)}><div className="pms-menu cols" style={{ left: colMenu.x, top: colMenu.y }} onClick={(e) => e.stopPropagation()}>
        {[['cat', 'Catégorie'], ['form', 'Forme'], ['lit', 'Literie'], ['floor', 'Étage'], ['places', 'Capacité']].map(([k, l]) => <label key={k}><input type="checkbox" checked={!off.includes(k)} onChange={() => setOff(off.includes(k) ? off.filter((x) => x !== k) : [...off, k])} /> {l}</label>)}
      </div></div>}
      {menu && <div className="pms-veil" onClick={() => setMenu(null)}><div className="pms-menu" style={{ left: menu.x, top: menu.y }}>
        {boss && <><button onClick={() => event()}>Gérer les événements</button>{d.events.map((e) => <button key={e.id} onClick={() => event(e)}>✎ {e.name}</button>)}<button onClick={() => block()}>Gérer les blocages</button><button onClick={() => setTarif(!tarif)}>{tarif ? 'Vue planning' : 'Vue tarif'}</button></>}
      </div></div>}
      {vpop && <ViewMenu pop={vpop} view={view || (act.k === 'nuit' ? 'sem' : 'jour')} only={allowed} blockLabel="Blocage ressource" blockSub="Dates et heures où elle n’est pas disponible"
        onPick={(k) => { setViews({ ...views, [curKey]: k }); setVpop(null) }}
        onCatalog={() => { setVpop(null); if (act.k === 'nuit') { setTarif(!tarif); if (len > 92) setViews({ ...views, nuit: 'mois' }) } else setTprice(true) }}
        onBlock={() => { setVpop(null); if (boss) block(undefined, act.type); else say('Réservé au responsable.', 'err') }} onClose={() => setVpop(null)} />}
      {tprice && <div className="mback top"><div className="modal wide" role="dialog" aria-label="Vue Tarif">
        <div className="mh"><h2>Vue Tarif · {act.label}</h2><button type="button" className="btn" onClick={() => setTprice(false)}>✕</button></div>
        <div className="mb"><table className="lst"><thead><tr>{['Ressource', 'Catégorie', 'Capacité', 'Prix par heure', 'Durée par défaut', 'Prix pour cette durée'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{d.rooms.filter((r) => r.type === act.type && r.active).map((r) => <tr key={r.id}><td><b>{r.name}</b></td><td>{catOf(r.catId).label}</td><td>{r.places}P</td><td>{ar(act.price)}</td><td>{act.dur} min</td><td>{ar(Math.round((act.price * act.dur) / 60))}</td></tr>)}</tbody></table></div>
        <div className="mf">{boss && <button type="button" className="btn" onClick={() => { setTprice(false); setTab('param') }}>Modifier les prix</button>}<button type="button" className="btn pr" onClick={() => setTprice(false)}>Fermer</button></div>
      </div></div>}
      {ix.ui}
      {dlg && <Form key={dlg.title} {...dlg} onClose={close} />}
    </main>
  )
}
