// Démonstration « Location de salle » et « Tennis / Padel » : chaque réservation illustre un cas différent
import { addDays, mgNow } from './data.js'

const COMPANIES = ['MADAGASCAR AIRLINES', 'TELMA', 'ORANGE', 'BOA', 'BNI', 'AIRTEL', 'JIRAMA', 'STAR', 'GALANA', 'SIPROMAD', 'ONG Ndao', 'Lions Club', 'Rotary Club', 'UNICEF', 'CCI Antananarivo']
const EVENTS = ['séminaire', 'formation', 'assemblée générale', 'conférence de presse', 'atelier', 'dîner de gala', 'lancement de produit', 'entretiens de recrutement', 'team building', 'remise de diplômes']
const PARTIES = ['Mariage RAKOTO', 'Baptême RANDRIA', 'Anniversaire RABE', 'Fiançailles RASOA', 'Cocktail PETIT', 'Communion ANDRIA']
const PLAYERS = ['RAKOTO Hery', 'RABE Lalaina', 'RANDRIA Fanja', 'RAZAFY Tojo', 'RASOA Miora', 'ANDRIANINA Njaka', 'RASOLOFO Sitraka', 'MARTIN Claire', 'DURAND Paul', 'BLANC Philippe', 'CHEN Wei', 'SMITH John', 'PETIT Julie', 'HOARAU Kevin', 'RAVELO Tiana', 'RAMANANA Mamy']
const PLAY = ['match simple', 'double', 'cours particulier', 'école de tennis', 'tournoi', 'entraînement club', 'initiation enfants', 'double mixte']

const STATES = ['resa', 'arr', 'opt', 'web', 'arrPart', 'expired', 'resa2', 'arr2']
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

function stateOf(k, today, price, past, started) {
  if (past) return k % 7 === 3 ? { st: 'done', due: true } : { st: 'done' }
  if (started) return { st: 'in' }
  const s = STATES[k % STATES.length]
  const arr = (a) => [{ m: 'cash', a, d: today, no: 'DÉMO' }]
  if (s === 'arr' || s === 'arr2') return { st: 'resa', arr: arr(price) }
  if (s === 'arrPart') return { st: 'resa', arr: arr(Math.round(price * 0.3)) }
  if (s === 'opt') return { st: 'opt', optDate: addDays(today, 2) }
  if (s === 'expired') return { st: 'opt', optDate: addDays(today, -1) }
  return { st: s === 'web' ? 'web' : 'resa' }
}

export function sportDemo(rooms, today) {
  const r = rng(98765), pick = (l) => l[Math.floor(r() * l.length)], now = mgNow().min, out = []
  let k = 0
  for (let o = -20; o <= 60; o++) {
    const day = addDays(today, o)
    for (const room of rooms.filter((x) => x.type === 'Salle' || x.type === 'Terrain')) {
      const salle = room.type === 'Salle'
      const [open, close] = salle ? [7, 22] : [6, 21]
      let t = open * 60 + 30 * Math.floor(r() * 5)
      for (let i = 0; ; i++) {
        const dur = pick(salle ? [60, 120, 180, 240, 300, 480] : [60, 60, 90, 120, 180])
        if (t + dur > close * 60) break
        const party = salle && r() < 0.2
        const name = salle ? (party ? pick(PARTIES) : pick(COMPANIES) + ' · ' + pick(EVENTS)) : pick(PLAYERS)
        const pers = salle ? Math.max(5, Math.round(room.places * (0.2 + r() * 0.8))) : /PADEL/.test(room.name) ? pick([2, 4, 4]) : pick([1, 2, 2, 4])
        const past = o < 0 || (o === 0 && t + dur <= now)
        out.push({ id: 'sd' + o + '-' + room.id + '-' + i, room: room.id, from: day, h1: t, h2: t + dur, nights: 1, name, pers,
          tel: '03' + pick([2, 3, 4, 8]) + ' ' + (10 + Math.floor(r() * 89)) + ' ' + (100 + Math.floor(r() * 899)) + ' ' + (10 + Math.floor(r() * 89)),
          note: salle ? pick(['Vidéoprojecteur', 'Pause café', 'Déjeuner inclus', 'Sonorisation', 'Disposition en U', 'Théâtre']) : pick(PLAY) + pick(['', ' · location raquettes', ' · balles fournies', ' · éclairage']),
          ...stateOf(k++, today, salle ? 100000 : 30000, past, o === 0 && t <= now) })
        t += dur + 30 * (1 + Math.floor(r() * (salle ? 6 : 4)))
      }
    }
  }
  return out
}
