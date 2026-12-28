// Cahier de charge « COLONNES POUR PLANNING » : SPA, location de salle, hôtel, restaurant + données de démonstration
import { addDays, mgNow } from './data'
import { sportDemo } from './demoSport'

export const CDC_CATS = {
  SPA: [['BOX-L', 'BOX 1LIT'], ['BOX-T', 'BOX 2LITS (TWIN)'], ['BOX-C', 'BOX CHAISE'], ['COIFF', 'COIFFEUSE']],
  Salle: [['SALLE', 'SALLE']],
  Terrain: [['TEN-TB', 'TENNIS TERRE BATTUE'], ['TEN-DUR', 'TENNIS DUR'], ['PAD-IN', 'PADEL COUVERT'], ['PAD-EXT', 'PADEL EXTÉRIEUR']],
  Chambre: [['STAND', 'STANDARD'], ['CONF', 'CONFORT'], ['SUP', 'SUPERIEURE'], ['SUITE', 'SUITE'], ['FAMIL', 'FAMILIALE']],
  Table: [['RONDE', 'RONDE'], ['CARREE 2', 'CARREE 2P'], ['CARREE 4', 'CARREE 4P'], ['RECT', 'RECTANGLE 6P'], ['SALON', 'SALON 6P'], ['BAR', 'BAR 1P']]
}
const PDV = { Terrain: 'HOTEL', SPA: 'SPA', Salle: 'SALLE', Chambre: 'HOTEL', Table: 'RESTAURANT' }
const TINT = { 'TEN-TB': '#f7d9c4', 'TEN-DUR': '#cfe6f7', 'PAD-IN': '#d7f0d2', 'PAD-EXT': '#f3eab0', 'BOX-L': '#f6d5e8', 'BOX-T': '#e9d5f6', 'BOX-C': '#d5e6f6', COIFF: '#fde3cc', SALLE: '#dcd8fb', STAND: '#f4f1b0', CONF: '#d3efc4', SUP: '#c5e3f5', SUITE: '#e7d3f0', FAMIL: '#fbd9b8', RONDE: '#d6f0e8', 'CARREE 2': '#e2ecd0', 'CARREE 4': '#d9e4f7', RECT: '#f5e3c3', SALON: '#efd6d6', BAR: '#d8d8e8' }
const BASE = { 'TEN-TB': 30000, 'TEN-DUR': 30000, 'PAD-IN': 40000, 'PAD-EXT': 35000, 'BOX-L': 50000, 'BOX-T': 90000, 'BOX-C': 35000, COIFF: 30000, SALLE: 400000, STAND: 120000, CONF: 160000, SUP: 220000, SUITE: 320000, FAMIL: 350000 }
const catId = (code) => 'cdc-' + code

export const cdcCats = () => Object.entries(CDC_CATS).flatMap(([type, list]) => list.map(([code, label]) => ({
  id: catId(code), code, label, pdv: PDV[type], famille: type.toUpperCase(), persons: 2, adults: 2, kids: 0, color: TINT[code], perPerson: false, active: true,
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [['p1_' + i, (BASE[code] || 0) + i * 10000], ['p2_' + i, (BASE[code] || 0) + i * 10000]]).flat())
})))

// [nom, catégorie, forme / literie, capacité, lieu] : l’ordre du tableau = N° d’ordre (caché)
const RES = {
  SPA: [['BOX-01', 'BOX-L', 'Box 1 lit', 1], ['BOX-02', 'BOX-L', 'Box 1 lit', 1], ['BOX-03', 'BOX-T', 'Box 2 lits Twin', 2], ['BOX-04', 'BOX-C', 'Box chaise', 1], ['BOX-05', 'BOX-C', 'Box chaise', 1], ['BOX-06', 'BOX-L', 'Box 1 lit', 1], ['COIFF-01', 'COIFF', 'Coiffeuse', 1], ['COIFF-02', 'COIFF', 'Coiffeuse', 1]],
  Salle: [['SALLE ROVE', 'SALLE', 'Salle', 50], ['SALLE DAGO', 'SALLE', 'Salle', 100], ['SALLE KIRANA', 'SALLE', 'Salle', 30], ['SALLE BAOBAB', 'SALLE', 'Salle', 20], ['SALLE RAVINALA', 'SALLE', 'Salle', 200], ['SALLE VIP', 'SALLE', 'Salle', 12]],
  Terrain: [['TENNIS 1', 'TEN-TB', 'Tennis', 4], ['TENNIS 2', 'TEN-TB', 'Tennis', 4], ['TENNIS 3', 'TEN-DUR', 'Tennis', 4], ['PADEL 1', 'PAD-IN', 'Padel', 4], ['PADEL 2', 'PAD-IN', 'Padel', 4], ['PADEL 3', 'PAD-EXT', 'Padel', 4]],
  Chambre: [['101', 'STAND', 'DBLE', 2], ['102', 'STAND', 'DBLE', 2], ['103', 'CONF', 'TWIN', 2], ['104', 'CONF', 'TWIN', 2], ['201', 'SUP', 'DBLE', 2], ['301', 'SUITE', 'TRIPLE', 3], ['302', 'FAMIL', '2 DBLE', 4], ['303', 'SUITE', 'TRIPLE', 3]],
  Table: [['01', 'RONDE', 'Table ronde 4P', 4, 'RESTAURANT'], ['02', 'CARREE 2', 'Table carrée 2P', 2, 'RESTAURANT'], ['03', 'CARREE 2', 'Table carrée 2P', 2, 'RESTAURANT'], ['05', 'CARREE 4', 'Table carrée 4P', 4, 'PISCINE'], ['06', 'CARREE 4', 'Table carrée 4P', 4, 'PISCINE'], ['07', 'RECT', 'Table rectangle 6P', 6, 'PISCINE'], ['08', 'RECT', 'Table rectangle 6P', 6, 'PISCINE'], ['10', 'BAR', 'Table bar 1P', 1, 'VIP'], ['11', 'BAR', 'Table bar 1P', 1, 'VIP'], ['12', 'BAR', 'Table bar 1P', 1, 'VIP'], ['12BIS', 'SALON', 'Table salon 6P', 6, 'VIP']]
}

export const cdcRooms = () => Object.entries(RES).flatMap(([type, list]) => list.map(([n, code, form, places, lieu = ''], i) => {
  const name = type === 'Table' ? 'Table ' + n : n
  return { id: name, name, ord: i + 1, type, form, lieu, pdv: PDV[type], places, adults: places, kids: 0, surface: '', building: 'PRINCIPAL', floor: type === 'Chambre' ? n[0] + 'EME' : '', view: '', tv: type === 'Chambre', clim: type === 'Chambre', frigo: false, catId: catId(code), color: TINT[code], text: '#111111', active: true, hk: 'libre', note: '' }
}))

// ---------- démonstration (identifiants et tirages stables : même résultat à chaque chargement) ----------
const NAMES = ['RAKOTO Hery', 'RABE Lalaina', 'RANDRIA Fanja', 'RAZAFY Tojo', 'RASOA Miora', 'ANDRIANINA Njaka', 'RASOLOFO Sitraka', 'RAHARISON Voahirana', 'MARTIN Claire', 'DURAND Paul', 'BLANC Philippe', 'CHARLES Maryse', 'JACQUES Mélanie', 'RAVELO Tiana', 'RAMANANA Mamy', 'PETIT Julie', 'CHEN Wei', 'SMITH John', 'RAJAONA Fara', 'HOARAU Kevin']
const EVENTS = ['MADAGASCAR AIRLINES · séminaire', 'TELMA · formation', 'Mariage RAKOTO', 'BNI · assemblée', 'ORANGE · atelier', 'Anniversaire RABE', 'ONG Ndao · réunion', 'Lions Club · dîner', 'BOA · conférence', 'Baptême RANDRIA']
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (r, list) => list[Math.floor(r() * list.length)]
const who = (r, max) => ({ pers: 1 + Math.floor(r() * max), tel: '034 ' + String(10 + Math.floor(r() * 89)) + ' ' + String(100 + Math.floor(r() * 899)) + ' ' + String(10 + Math.floor(r() * 89)) })

// statut cohérent avec la date : passé = facturé, aujourd’hui = arrivé, futur = réservé / confirmé / option / internet
// past : créneau terminé ; started : commencé aujourd’hui
function state(r, day, today, price, past = day < today, started = false) {
  if (past) return { st: 'done' }
  if (started) return { st: 'in' }
  const x = r()
  if (x < 0.6) return { st: 'resa' }
  if (x < 0.76) return { st: 'resa', arr: [{ m: 'cash', a: price, d: today, no: 'DÉMO' }] }
  if (x < 0.84) return { st: 'opt', optDate: addDays(today, 2) }
  if (x < 0.89) return { st: 'opt', optDate: addDays(today, -1) }
  return { st: 'web' }
}

export function cdcDemo(rooms, today) {
  const r = rng(20261227), slots = [], resas = [], now = mgNow().min
  // créneaux horaires : [ouverture, fermeture, durées possibles, pause maximale, prix]
  const RULE = { SPA: [6, 22, [60, 60, 90, 120], 150, 50000], Table: [10, 23, [60, 90, 120], 240, 0] }
  for (let o = -7; o <= 30; o++) {
    const day = addDays(today, o)
    for (const room of rooms.filter((x) => RULE[x.type])) {
      const [open, close, durs, gap, price] = RULE[room.type]
      let t = open * 60 + 30 * Math.floor(r() * 6)
      for (let i = 0; ; i++) {
        const dur = pick(r, durs)
        if (t + dur > close * 60) break
        slots.push({ id: 'cs' + o + '-' + room.id + '-' + i, room: room.id, from: day, h1: t, h2: t + dur, nights: 1, name: pick(r, room.type === 'Salle' ? EVENTS : NAMES), ...who(r, room.places), ...state(r, day, today, price, day < today || (o === 0 && t + dur <= now), o === 0 && t <= now) })
        t += dur + 30 * Math.floor(r() * (gap / 30 + 1))
      }
    }
  }
  for (const room of rooms.filter((x) => x.type === 'Chambre')) {
    let o = -14 + Math.floor(r() * 3)
    for (let i = 0; o <= 60; i++) {
      const nights = 1 + Math.floor(r() * 4), from = addDays(today, o), end = addDays(from, nights)
      const st = end <= today ? { st: 'done' } : from <= today ? { st: 'in' } : state(r, from, today, 100000)
      resas.push({ id: 'ch' + room.id + '-' + i, room: room.id, from, nights, name: pick(r, NAMES), ...who(r, room.places), ...st })
      o += nights + Math.floor(r() * 3)
    }
  }
  return { slots, resas }
}

// ---------- hôtel : nuitée et day use sur la même chambre (arrivée à 14 h, départ à 12 h) ----------
export const nightSpan = (r, date) => {
  const end = addDays(r.from, r.nights)
  return date < r.from || date > end ? null : [date === r.from ? 14 * 60 : 0, date === end ? 12 * 60 : 24 * 60]
}
export const overlapsNight = (slot, r) => { const s = r.room === slot.room && nightSpan(r, slot.from); return !!s && slot.h1 < s[1] && slot.h2 > s[0] }

// civilité et drapeau : fiche client, sinon clients de démonstration
const GUEST = Object.fromEntries(NAMES.map((n, i) => [n, [['M.', 'Mme', 'Mme', 'M.', 'Mme', 'M.', 'M.', 'Mme', 'Mme', 'M.', 'M.', 'Mme', 'Mme', 'Mme', 'M.', 'Mme', 'M.', 'M.', 'Mme', 'M.'][i], { 'MARTIN Claire': 'FR', 'DURAND Paul': 'FR', 'BLANC Philippe': 'FR', 'CHARLES Maryse': 'FR', 'JACQUES Mélanie': 'FR', 'PETIT Julie': 'FR', 'HOARAU Kevin': 'FR', 'CHEN Wei': 'CN', 'SMITH John': 'GB' }[n] || 'MG']]))
export function guest(r, db) {
  const c = (db.clients || []).find((x) => x.id === r.cl)
  if (c) return { label: (c.civ || (c.sex === 'F' ? 'Mme' : 'M.')) + ' ' + c.name, fl: c.fl }
  const g = GUEST[r.name]
  return { label: (g ? g[0] + ' ' : '') + r.name, fl: g?.[1] }
}

// day use de démonstration, sans chevaucher les nuitées
function dayUse(rooms, resas, slots, today) {
  const r = rng(2712), now = mgNow().min, out = []
  for (let o = -7; o <= 30; o++) {
    const day = addDays(today, o)
    for (const room of rooms.filter((x) => x.type === 'Chambre')) {
      const [a, b] = pick(r, [[8, 11], [9, 12], [8, 12], [13, 16], [14, 17], [15, 18]]), x = r()
      const s = { id: 'du' + o + '-' + room.id, room: room.id, from: day, h1: a * 60, h2: b * 60, nights: 1 }
      if (x > 0.85 || resas.some((n) => overlapsNight(s, n)) || slots.some((y) => y.room === s.room && y.from === day && y.h1 < s.h2 && y.h2 > s.h1)) continue
      out.push({ ...s, name: pick(r, NAMES), ...who(r, room.places), ...state(r, day, today, 40000, day < today || (o === 0 && s.h2 <= now), o === 0 && s.h1 <= now) })
    }
  }
  return out
}

// remplace les anciennes ressources par celles du cahier de charge ; les réservations déjà saisies sont conservées
let cache = {}
export function applyCdc(base, today) {
  if (base.cdc && base.du && base.sp === 2) return base
  if (cache.base === base && cache.today === today) return cache.out
  const res = base.cdc ? base : migrate(base, today)
  const du = res.du ? res : { ...res, du: 1, slots: [...res.slots, ...dayUse(res.rooms, res.resas, res.slots, today)] }
  const out = withMore(withSport(du, today), today)
  cache = { base, today, out }
  return out
}

// salles supplémentaires, courts de tennis / padel et leur démonstration ; les saisies personnelles sont conservées
function withSport(res, today) {
  if (res.sp) return res
  const extra = cdcRooms().filter((x) => (x.type === 'Salle' || x.type === 'Terrain') && !res.rooms.some((y) => y.id === x.id))
  const used = new Set((res.slots || []).map((s) => s.room))
  const rooms = [...res.rooms.filter((x) => x.id !== 'Terrain 1' || used.has(x.id)), ...extra]
  const cats = [...res.cats, ...cdcCats().filter((c) => !res.cats.some((y) => y.id === c.id))]
  const ids = new Set(rooms.filter((x) => x.type === 'Salle' || x.type === 'Terrain').map((x) => x.id))
  // on retire l'ancienne démonstration des salles (identifiants « cs… », sans client)
  const mine = res.slots.filter((s) => !(ids.has(s.room) && String(s.id).startsWith('cs') && !s.cl))
  const demo = sportDemo(rooms, today).filter((d) => !mine.some((s) => s.room === d.room && s.from === d.from && s.h1 < d.h2 && s.h2 > d.h1))
  return { ...res, sp: 1, rooms, cats, slots: [...mine, ...demo] }
}

// démonstration « grand établissement » : assez de ressources pour remplir chaque planning et le faire défiler
const many = (from, n, make) => Array.from({ length: n }, (_, i) => make(from + i, i))
const two = (n) => String(n).padStart(2, '0')
const MORE = {
  SPA: [...many(7, 10, (n, i) => ['BOX-' + two(n), ...[['BOX-L', 'Box 1 lit', 1], ['BOX-T', 'Box 2 lits Twin', 2], ['BOX-C', 'Box chaise', 1]][i % 3]]), ...many(3, 2, (n) => ['COIFF-' + two(n), 'COIFF', 'Coiffeuse', 1])],
  Chambre: ['105', '106', '107', '108', '202', '203', '204', '205', '206', '304', '305', '306', '401', '402', '403', '404'].map((n, i) => [n, ...[['STAND', 'DBLE', 2], ['CONF', 'TWIN', 2], ['SUP', 'DBLE', 2], ['SUITE', 'TRIPLE', 3], ['FAMIL', '2 DBLE', 4]][i % 5]]),
  Table: ['04', '09', ...many(13, 11, (n) => String(n))].map((n, i) => [n, ...[['RONDE', 'Table ronde 4P', 4, 'RESTAURANT'], ['CARREE 2', 'Table carrée 2P', 2, 'PISCINE'], ['CARREE 4', 'Table carrée 4P', 4, 'VIP'], ['RECT', 'Table rectangle 6P', 6, 'RESTAURANT']][i % 4]]),
  Salle: ['ZAHANA', 'RAVENSARA', 'VOANIO', 'ORCHIDEE', 'JACARANDA', 'LITCHI', 'VANILLE', 'CANNELLE', 'GIROFLE', 'ILANG', 'BAMBOU', 'PALMIER', 'RAFIA', 'SAPHIR', 'RUBIS', 'EMERAUDE'].map((n, i) => ['SALLE ' + n, 'SALLE', 'Salle', [25, 40, 60, 80, 120][i % 5]]),
  Terrain: [...many(4, 7, (n, i) => ['TENNIS ' + n, i % 2 ? 'TEN-DUR' : 'TEN-TB', 'Tennis', 4]), ...many(4, 7, (n, i) => ['PADEL ' + n, i % 2 ? 'PAD-EXT' : 'PAD-IN', 'Padel', 4])]
}

function withMore(res, today) {
  if (res.sp === 2) return res
  const extra = Object.entries(MORE).flatMap(([type, list]) => list.map(([n, code, form, places, lieu = '']) => {
    const name = type === 'Table' ? 'Table ' + n : n
    return { id: name, name, type, form, lieu, pdv: PDV[type], places, adults: places, kids: 0, surface: '', building: 'PRINCIPAL', floor: type === 'Chambre' ? n[0] + 'EME' : '', view: '', tv: type === 'Chambre', clim: type === 'Chambre', frigo: false, catId: catId(code), color: TINT[code], text: '#111111', active: true, hk: 'libre', note: '' }
  })).filter((x) => !res.rooms.some((y) => y.id === x.id))
  extra.forEach((x, i) => { x.ord = 100 + i })
  // fenêtre courte : la sauvegarde du navigateur reste légère
  const near = (x) => x.from >= addDays(today, -7) && x.from <= addDays(today, 14)
  const demo = cdcDemo(extra, today)
  const resas = demo.resas.filter((x) => x.from >= addDays(today, -14) && x.from <= addDays(today, 30))
  const slots = [...demo.slots, ...sportDemo(extra, today)].filter(near)
  const du = dayUse(extra, resas, slots, today).filter(near)
  return { ...res, sp: 2, rooms: [...res.rooms, ...extra], resas: [...res.resas, ...resas], slots: [...res.slots, ...slots, ...du] }
}

// blocages d'une ressource pour un jour : [début, fin, blocage] en minutes (journée entière si aucune heure)
const mins = (t, d) => (t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : d)
export const blockSpans = (blocks, room, day) => (blocks || [])
  .filter((b) => b.rooms.includes(room) && day >= b.from && day <= b.to && b.days.includes(new Date(day + 'T12:00').getDay()))
  .map((b) => [mins(b.h1, 0), mins(b.h2, 1440), b])

function migrate(base, today) {
  const rooms = [...cdcRooms(), ...base.rooms.filter((x) => x.type === 'Terrain')]
  const ids = new Set(rooms.map((x) => x.id))
  const demo = cdcDemo(rooms, today)
  const mine = (list) => (list || []).filter((x) => ids.has(x.room))
  const end = (x) => addDays(x.from, x.nights)
  const slots = mine(base.slots), resas = mine(base.resas).filter((x) => x.h1 == null)
  // les anciennes réservations de démo (générées sans client) sont remplacées, les vôtres passent en priorité
  const real = resas.filter((x) => x.cl), realSlots = slots.filter((x) => x.cl || x.room.startsWith('Terrain') || x.room.startsWith('Padel'))
  const out = { ...base, cdc: 1, v3: true, rooms, cats: [...cdcCats(), ...base.cats.filter((c) => !String(c.id).startsWith('cdc-'))],
    resas: [...real, ...demo.resas.filter((d) => !real.some((x) => x.room === d.room && x.from < end(d) && end(x) > d.from))],
    slots: [...realSlots, ...demo.slots.filter((d) => !realSlots.some((x) => x.room === d.room && x.from === d.from && x.h1 < d.h2 && x.h2 > d.h1))],
    archive: { resas: (base.resas || []).filter((x) => !ids.has(x.room)), slots: (base.slots || []).filter((x) => !ids.has(x.room)) } }
  return out
}
