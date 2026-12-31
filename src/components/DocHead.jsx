// En-tête du corps de la note (ticket ou facture), selon le type de vente
import React from 'react'
import { COUNTER_ID, mgNow } from '../data'
import { staysOf } from '../ticketType'

const d8 = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4) : '')
const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const plus = (iso, n) => new Date(Date.parse(iso + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10)
const TITLE = { comptoir: 'COMPTOIR (SANS RÉSERVATION)', spa: 'SPA', dayuse: 'DAYUSE', salle: 'LOCATION DE SALLE', resto: 'RESTAURANT', nuit: 'HÔTEL NUITÉE' }
const civName = (c) => (c ? [c.civ || (c.sex === 'F' ? 'Mme' : c.sex === 'H' ? 'M.' : ''), c.name].filter(Boolean).join(' ') : '—')
const num = (db, n, year) => (typeof n === 'number' ? (year || db.settings.year) + '/' + String(n).padStart(6, '0') : n)

export function DocHead({ kind, b, db, type, no }) {
  const isTicket = kind === 'ticket'
  const client = b.cl === COUNTER_ID ? null : db.clients.find((x) => x.id === b.cl)
  const stays = staysOf(b, db)
  const s = stays[0]
  const m = b.stay || {}
  const resa = s?.resa ? num(db, s.resa, s.resaYear) : s?.no ? num(db, s.no) : b.no ? num(db, b.no, b.noYear) : '—'
  const rooms = stays.map((x) => x.roomObj?.name).filter(Boolean)
  const room = rooms.join(', ') || m.room || (b.table || '').replace(/^#/, '') || '—'
  const adults = s ? stays.reduce((a, x) => a + (+x.pers || 0), 0) : +m.adults || 0
  const kids = s ? stays.reduce((a, x) => a + (+x.kids || 0), 0) : +m.kids || 0
  const from = s?.from || m.from || b.date
  const nights = s?.nights || (m.to ? Math.max(1, Math.round((Date.parse(m.to) - Date.parse(from)) / 864e5)) : 1)
  const h1 = s?.h1 ?? m.h1 ?? b.sm
  const h2 = s?.h2 ?? m.h2 ?? (b.dm ? b.sm + b.dm : null)
  const when = d8(s?.from || m.from || b.date) + (h2 != null && h2 > h1 ? ' de ' + hm(h1) + ' à ' + hm(h2) : ' à ' + hm(h1))
  const row = (label, value) => <div className="rc-hrow"><span>{label} :</span><b>{value}</b></div>
  const pair = (a, x, c, y) => <div className="rc-hrow two"><span>{a} : <b>{x}</b></span><span>{c} : <b>{y}</b></span></div>

  return (
    <div className="rc-hd">
      <div className="rc-type">{isTicket ? <>TICKET {TITLE[type]}<br />N° TICKET : {no}</> : <>FACTURE {TITLE[type]}<br />N° FACTURE : {no}</>}</div>
      {row('CRÉÉ PAR', b.by || db.th.find((x) => x.id === b.th)?.name || '—')}
      {(type !== 'comptoir' || client) && row('NOM CLIENT', civName(client))}
      {type !== 'comptoir' && row('N° DE RÉSA', resa)}
      {row('DATE D’ÉMISSION', d8(mgNow().iso))}
      {row('DATE DE CRÉATION', d8(b.date))}
      {type === 'spa' && row('N° BOX ou COIFF', b.box || (/^(BOX|COIFF)/.test(b.table || '') ? b.table : rooms[0] || '—'))}
      {type === 'dayuse' && row('N° #', room)}
      {type === 'salle' && pair('SALLE', room === '—' ? b.table || '—' : room, 'NB PAX', adults || +b.pax || '—')}
      {type === 'resto' && pair('N° TABLE', (b.table || '').replace(/^Table /, '') || rooms[0] || '—', 'NB PAX', +b.pax || adults || '—')}
      {type === 'nuit' && <>
        {row(b.extraOf ? 'N° EXTRA #' : 'N° #', room)}
        {rooms.length > 1 && row('NB #', rooms.length)}
        {row('NB PAX', adults + ' A & ' + kids + ' E')}
        <div className="rc-hrow">DA {d8(from)} au DD {d8(plus(from, nights))} – {nights} Nuitée(s)</div>
      </>}
      {['spa', 'dayuse', 'salle', 'resto'].includes(type) && <div className="rc-hrow">{when}</div>}
      {type === 'spa' && b.q && row('ADRESSE', b.q)}
    </div>
  )
}
