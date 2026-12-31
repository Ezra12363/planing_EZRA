// Type de ticket (SPA · Restaurant · Hotel Day Use · Hotel Nuitée · Location de salle) et ses détails
import { addDays, tm, durTxt, resNo } from './data.js'

export const TICKET_TYPES = {
  spa: 'SPA', resto: 'RESTAURANT', dayuse: 'HOTEL · DAY USE', nuit: 'HOTEL · NUITÉE', salle: 'LOCATION DE SALLE', comptoir: 'COMPTOIR'
}
const fr = (d) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '')
const hm = (m) => (m == null ? '' : tm(m))
const nightsOf = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5) || 1)
const people = (a, k) => [a ? a + ' adulte(s)' : '', k ? k + ' enfant(s)' : ''].filter(Boolean).join(', ')

// réservations hôtel / salle rattachées à ce ticket
export function staysOf(b, db) {
  const rooms = db.pms?.rooms || []
  return [...(db.pms?.resas || []), ...(db.pms?.slots || [])]
    .filter((r) => (b.extraOf ? r.id === b.stayId : r.sale === b.id))
    .map((r) => ({ ...r, roomObj: rooms.find((x) => x.id === r.room) }))
}

export function ticketKind(b, db) {
  if (TICKET_TYPES[b.kind]) return b.kind
  const stays = staysOf(b, db)
  if (stays.length) {
    const s = stays[0], type = s.roomObj?.type
    if (type === 'Salle' || type === 'Terrain') return 'salle'
    if (type === 'Table') return 'resto'
    if (type === 'SPA') return 'spa'
    return s.h1 != null ? 'dayuse' : 'nuit'
  }
  if (!b.counter) return 'spa'
  const t = b.table || ''
  if (!t) return 'comptoir'
  if (/^(BOX|COIFF)/.test(t)) return 'spa'
  if (/^(Salle|Terrain|Padel)/.test(t)) return 'salle'
  if (t[0] === '#') return 'nuit'
  return 'resto'
}

// lignes « libellé : valeur » imprimées en haut du ticket
export function ticketDetails(b, db, kind = ticketKind(b, db)) {
  const name = (id) => db.th.find((x) => x.id === id)?.name
  const rows = []
  const add = (label, value) => { if (value !== '' && value != null) rows.push([label, String(value)]) }

  if (kind === 'spa') {
    add('Praticien', [b.th, b.th2, b.th3].map(name).filter(Boolean).join(', '))
    add('Box', b.box || (/^(BOX|COIFF)/.test(b.table || '') ? b.table : ''))
    if (b.dm) { add('Séance', fr(b.date) + ' ' + hm(b.sm) + ' – ' + hm(b.sm + b.dm)); add('Durée', durTxt(b.dm)) }
    if (b.q) add('Adresse', b.q)
    return rows
  }
  if (kind === 'resto') {
    add('Repas', b.sm < 15 * 60 ? 'Midi' : 'Soir')
    return rows
  }
  if (kind === 'comptoir') return rows

  const linked = staysOf(b, db)
  const m = b.stay || {}
  const stays = linked.length ? linked : [{
    roomName: m.room || (b.table || '').replace(/^#/, ''), from: m.from || b.date,
    nights: m.to ? nightsOf(m.from || b.date, m.to) : 1, h1: m.h1, h2: m.h2, pers: m.adults, kids: m.kids
  }]
  stays.forEach((s) => {
    const room = s.roomObj?.name || s.roomName || ''
    const cat = db.pms?.cats?.find((c) => c.id === s.roomObj?.catId)?.name
    add(kind === 'salle' ? 'Salle' : 'Chambre', [room, kind !== 'salle' && cat].filter(Boolean).join(' · '))
    if (s.no) add('N° résa', typeof s.no === 'number' ? resNo(db.settings.resPre, db.settings.year, s.no) : s.no)
    const hourly = s.h1 != null
    if (kind === 'nuit') {
      add('Arrivée', fr(s.from))
      add('Départ', fr(addDays(s.from, s.nights || 1)))
      add('Nuitées', s.nights || 1)
    } else if (kind === 'dayuse') {
      add('Date', fr(s.from))
      add('Arrivée', hm(s.h1))
      add('Départ', hm(s.h2))
    } else {
      add('Date', hourly || (s.nights || 1) <= 1 ? fr(s.from) : fr(s.from) + ' au ' + fr(addDays(s.from, s.nights - 1)))
      if (hourly) add('Horaire', hm(s.h1) + ' – ' + hm(s.h2))
    }
    if (hourly && s.h2 > s.h1) add('Durée', durTxt(s.h2 - s.h1))
    add(kind === 'salle' ? 'Participants' : 'Occupants', kind === 'salle' ? +s.pers || '' : people(+s.pers, +s.kids))
  })
  return rows
}

export function simpleName(kind, b, rows) {
  if (kind === 'resto') return b.sm < 15 * 60 ? 'Repas midi' : 'Repas soir'
  if (kind === 'spa') return 'Prestation SPA'
  if (kind === 'dayuse') return 'Day use chambre'
  if (kind === 'nuit') { const n = rows.filter((r) => r[0] === 'Nuitées').reduce((a, r) => a + +r[1], 0); return 'Hébergement ' + (n || 1) + ' nuitée(s)' }
  if (kind === 'salle') return 'Location de salle'
  return 'Consommation'
}
