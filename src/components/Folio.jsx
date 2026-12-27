// Réservation hôtel : prestations automatiques, arrhes, pré-facturation, devis, check-in, facture
import { useState } from 'react'
import { ar, addDays, bookingAmt, settle, PAY } from '../data'

export const FRQ = { ADE: 'À la demande', ADA: 'À la date d’arrivée', ADD: 'À la date de départ', H: 'Toutes les heures', J: 'Tous les jours', 2: 'Tous les 2 jours', 7: 'Tous les 7 jours', 14: 'Tous les 14 jours', 31: 'Tous les mois' }
const P = (id, name, pu, frq, on, extra = {}) => ({ id, name, pu, frq, on, j1: false, perPerson: true, must: false, ...extra })
export const PREST = [P('pdje', 'Petit-déjeuner extra', 40000, 'J', false, { j1: true }), P('pdji', 'Petit-déjeuner inclus', 40000, 'J', false, { j1: true }),
  P('tah', 'Transfert aéroport → hôtel', 25000, 'ADA', false), P('tha', 'Transfert hôtel → aéroport', 25000, 'ADD', false),
  P('tax', 'Taxe de séjour', 1000, 'J', true, { must: true }), P('vig', 'Vignette', 2000, 'J', true), P('lit', 'Lit supplémentaire', 50000, 'J', false, { perPerson: false }), P('rep', 'Repas de séjour', 40000, 'J', false)]
export const CANAUX = ['Walk-in (DESK)', 'Téléphone', 'Email', 'Exposition', 'Résa en ligne', 'Internet']
export const COLORS = { resa: ['Réservée', '#ffff00'], conf: ['Confirmée', '#90ee90'], opt: ['En option', '#f4a0a0'], expired: ['Option dépassée', '#ffc0cb'], web: ['Internet', '#ffa500'], in: ['Check-in', '#00ffff'], paid: ['Check-out payé', '#d00000'], debt: ['Check-out impayé / partiel', '#8b2be2'] }

export function status(r, db, today) {
  if (r.st === 'done') { const s = (db.sales || []).find((x) => x.id === r.sale); return s && settle(s, bookingAmt(s)).reste ? 'debt' : 'paid' }
  if (r.st === 'in') return 'in'
  if ((r.arr || []).length) return 'conf'
  if (r.st === 'opt') return r.optDate && r.optDate < today ? 'expired' : 'opt'
  return r.st === 'web' ? 'web' : 'resa'
}

// détail jour par jour : nuitées puis prestations selon leur fréquence
export function detail(r, room, rows, nightPrice) {
  const nights = Array.from({ length: r.nights }, (_, i) => addDays(r.from, i))
  const end = addDays(r.from, r.nights)
  const out = nights.map((date) => ({ date, label: '#' + room.name + ' · chambre', frq: 'J', qty: 1, pu: r.pu || nightPrice(date), disc: r.rem || 0 }))
  for (const x of rows.filter((y) => y.on && y.qty > 0)) {
    let days = x.frq === 'ADA' || x.frq === 'ADE' ? [r.from] : x.frq === 'ADD' ? [end] : nights.filter((_, i) => i % (+x.frq || 1) === 0)
    if (x.j1) days = days.map((d) => addDays(d, 1))
    days.forEach((date) => out.push({ date, label: x.name, frq: x.frq, qty: x.qty, pu: x.pu, disc: x.grt ? 100 : x.rem || 0 }))
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
const amt = (l) => Math.round(l.qty * l.pu * (1 - l.disc / 100))
const fr = (d) => d.split('-').reverse().join('/')

export default function Folio({ db, setDb, me, today, room, init, prest, nightPrice, busy, onStore, onDelete, onClose, onOpen, say }) {
  const rowsFor = (pers) => prest.map((p) => ({ ...p, on: p.on || p.must, qty: p.perPerson ? pers : 1, rem: 0, grt: false, extra: false }))
  const [r, setR] = useState(() => ({ pers: 1, kids: 0, nights: 1, st: 'resa', canal: CANAUX[0], arr: [], rem: 0, note: '', ...init, rows: init.rows || rowsFor(init.pers || 1) }))
  const [view, setView] = useState('')
  const [pay, setPay] = useState({ m: 'cash', a: '', d: today })
  const locked = r.st === 'in' || r.st === 'done'
  const set = (p) => setR((x) => ({ ...x, ...p }))
  const setPers = (pers) => set({ pers, rows: r.rows.map((x) => (x.perPerson ? { ...x, qty: pers } : x)) })
  const row = (i, p) => set({ rows: r.rows.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const client = db.clients.find((c) => c.id === r.cl)
  const name = client ? [client.civ || (client.sex === 'F' ? 'Mme' : 'M.'), client.name].join(' ') : r.name || ''
  const lines = detail(r, room, r.rows, nightPrice)
  const total = lines.reduce((a, l) => a + amt(l), 0)
  const arrhes = r.arr.reduce((a, x) => a + x.a, 0)
  const sale = (db.sales || []).find((x) => x.id === r.sale)
  const no = r.no || 'DH-' + today.slice(0, 4) + '/' + String((db.pms?.devis || 0) + 1).padStart(5, '0')

  const check = () => {
    if (!r.cl && !r.name) return 'Choisissez un client.'
    if (!(r.nights >= 1 && r.pers >= 1 && r.pers <= room.places)) return 'Nuitées ou nombre de personnes invalide (capacité ' + room.places + ').'
    if (!locked && busy(r)) return 'Chambre occupée ou bloquée sur ces dates.'
    return ''
  }
  const store = (patch = {}) => { const e = check(); if (e) return say(e, 'err'); onStore({ ...r, ...patch, name, room: room.id }); onClose() }
  const addArr = () => {
    const a = Math.min(+pay.a || 0, total - arrhes)
    if (a <= 0) return say('Montant invalide.', 'err')
    set({ arr: [...r.arr, { m: pay.m, a, d: pay.d }] }); setPay({ ...pay, a: '' })
  }
  const checkIn = () => {
    const e = check(); if (e) return say(e, 'err')
    if (!r.cl) return say('Choisissez un client du fichier avant le check-in.', 'err')
    if (r.from > today) return say('La date d’arrivée n’est pas encore atteinte.', 'err')
    const tk = Math.max(db.counters.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0)) + 1
    const id = 'h' + Date.now().toString(36)
    const d = new Date()
    const s = { id, by: me.name, counter: true, date: today, sm: d.getHours() * 60 + d.getMinutes(), cl: r.cl, table: '#' + room.name, tk, tkYear: +today.slice(0, 4), fct: null, pay: null, st: 'res', acomptes: [], arrhes: r.arr, pays: [],
      lines: lines.map((l) => ({ pid: 'htl', code: 'HTL', label: fr(l.date).slice(0, 5) + ' · ' + l.label, fam: 'HOTEL', tva: '', rate: 0, unit: 'u', qty: l.qty, pu: l.pu, disc: l.disc })) }
    setDb((p) => ({ ...p, sales: [...(p.sales || []), s], counters: { ...p.counters, tk } }))
    store({ st: 'in', sale: id })
  }
  const checkOut = () => {
    if (!sale) return store({ st: 'done' })
    if (!sale.fct) {
      const fct = Math.max(db.counters.fct || 0, ...[...db.bks, ...db.sales].map((b) => +b.fct || 0)) + 1
      setDb((p) => ({ ...p, sales: p.sales.map((x) => (x.id === sale.id ? { ...x, fct, fctYear: +today.slice(0, 4) } : x)), counters: { ...p.counters, fct } }))
    }
    store({ st: 'done' })
  }
  const devis = () => { if (!r.no) { setDb((p) => ({ ...p, pms: { ...p.pms, devis: (p.pms?.devis || 0) + 1 } })); set({ no }) } setView('devis') }
  const mail = 'mailto:' + (client?.email || '') + '?subject=' + encodeURIComponent('Devis ' + no) + '&body=' + encodeURIComponent(name + '\n' + lines.map((l) => fr(l.date) + ' ' + l.label + ' x' + l.qty + ' : ' + ar(amt(l))).join('\n') + '\nTotal TTC : ' + ar(total))
  const num = (v, on, max) => <input type="number" min="0" max={max} value={v} disabled={locked} onChange={(e) => on(Math.max(0, +e.target.value))} />

  return (
    <div className="mback top"><div className="modal wide folio">
      <div className="mh"><h2>{name || 'Nouvelle réservation'} · #{room.name} · {ar(total)}</h2><button className="btn" onClick={onClose}>✕</button></div>
      <div className="mb">
        {view ? <div className="doc-print">
          {view === 'devis' && <p><b>DEVIS {no}</b> · {fr(today)}<br />{name}{client?.tel ? ' · ' + client.tel : ''}<br />Du {fr(r.from)} au {fr(addDays(r.from, r.nights))} · {r.pers} pers.</p>}
          <table className="lst"><thead><tr>{['Date', 'Désignation', 'Frq', 'Qté', 'P.U', 'Rem. %', 'Montant'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
            {lines.map((l, i) => <tr key={i}><td>{fr(l.date)}</td><td>{l.label}</td><td>{l.frq}</td><td>{l.qty}</td><td>{ar(l.pu)}</td><td>{l.disc}</td><td>{ar(amt(l))}</td></tr>)}
          </tbody></table>
          <p><b>Total TTC : {ar(total)}</b> · Arrhes : {ar(arrhes)} · Reste à payer : {ar(total - arrhes)}</p>
        </div> : <>
          <div className="grid g4">
            <label className="fld">Client *<select value={r.cl || ''} disabled={locked} onChange={(e) => set({ cl: e.target.value })}><option value="">{r.name || '— choisir —'}</option>{db.clients.filter((c) => !c.counter).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="fld">Arrivée<input type="date" value={r.from} disabled={locked} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label>
            <label className="fld">Nuitées (départ {fr(addDays(r.from, r.nights || 0))}){num(r.nights, (nights) => set({ nights }), 90)}</label>
            <label className="fld">Adultes{num(r.pers, setPers, room.places)}</label>
            <label className="fld">Enfants{num(r.kids, (kids) => set({ kids }))}</label>
            <label className="fld">Prix par nuit (vide = tarif)<input type="number" min="0" placeholder={nightPrice(r.from)} value={r.pu || ''} disabled={locked} onChange={(e) => set({ pu: +e.target.value })} /></label>
            <label className="fld">Remise chambre %{num(r.rem, (rem) => set({ rem: Math.min(100, rem) }), 100)}</label>
            <label className="fld">Info canal<select value={r.canal} onChange={(e) => set({ canal: e.target.value })}>{CANAUX.map((c) => <option key={c}>{c}</option>)}</select></label>
            {!locked && <label className="fld">Type de réservation<select value={r.st} onChange={(e) => set({ st: e.target.value })}><option value="resa">Réservée</option><option value="opt">En option</option><option value="web">Internet</option></select></label>}
            {r.st === 'opt' && <label className="fld">Option valable jusqu’au<input type="date" value={r.optDate || ''} onChange={(e) => set({ optDate: e.target.value })} /></label>}
            <label className="fld">Observations<input value={r.note} onChange={(e) => set({ note: e.target.value })} /></label>
          </div>
          <div className="rs-scroll"><table className="lst"><thead><tr>{['ON', 'Prestation', 'Qté', 'P.U', 'Rem. %', 'GRT', 'Frq', 'Extra'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
            {r.rows.map((x, i) => <tr key={x.id}><td><input type="checkbox" checked={x.on} disabled={locked || x.must} onChange={(e) => row(i, { on: e.target.checked })} /></td><td>{x.name}{x.must ? ' *' : ''}</td>
              <td>{num(x.qty, (qty) => row(i, { qty }))}</td><td>{num(x.pu, (pu) => row(i, { pu }))}</td><td>{num(x.rem, (rem) => row(i, { rem: Math.min(100, rem) }), 100)}</td>
              <td><input type="checkbox" aria-label="Gratuit" checked={x.grt} disabled={locked} onChange={(e) => row(i, { grt: e.target.checked })} /></td>
              <td><select value={x.frq} disabled={locked} title={FRQ[x.frq]} onChange={(e) => row(i, { frq: e.target.value })}>{Object.entries(FRQ).map(([k, l]) => <option key={k} value={k}>{k} · {l}</option>)}</select></td>
              <td><input type="checkbox" aria-label="Extra" checked={x.extra} disabled={locked} onChange={(e) => row(i, { extra: e.target.checked })} /></td></tr>)}
          </tbody></table></div>
          <div className="multi"><b>ARRHES · {ar(arrhes)} / {ar(total)}</b>
            {r.arr.map((x, i) => <div key={i}>{fr(x.d)} · {PAY[x.m]?.n} · {ar(x.a)} {!locked && <button className="xs line" onClick={() => set({ arr: r.arr.filter((_, j) => j !== i) })}>×</button>}</div>)}
            {!locked && <div className="multi-add"><select value={pay.m} onChange={(e) => setPay({ ...pay, m: e.target.value })}>{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}</select>
              <input type="number" min="0" placeholder="Montant" value={pay.a} onChange={(e) => setPay({ ...pay, a: e.target.value })} /><input type="date" value={pay.d} onChange={(e) => setPay({ ...pay, d: e.target.value })} />
              <button className="btn" onClick={addArr}>Ajouter des arrhes</button></div>}
          </div>
        </>}
      </div>
      <div className="mf">
        {view ? <><button className="btn" onClick={() => setView('')}>Retour</button><button className="btn" onClick={() => window.print()}>Imprimer (A4)</button><a className="btn" href={mail}>Envoyer par mail</a></>
          : <>{onDelete && !locked && <button className="btn" onClick={onDelete}>Annuler la réservation</button>}
            <button className="btn" onClick={() => setView('detail')}>Détail pré-facturation</button><button className="btn" onClick={devis}>Voir le devis A4</button>
            {sale && <button className="btn" onClick={() => onOpen(sale)}>Ticket {sale.tk} (acomptes, paiements)</button>}
            {r.st === 'in' && <button className="btn" onClick={checkOut}>Check-out et facturer</button>}
            {!locked && <button className="btn" onClick={checkIn}>Faire le check-in</button>}
            <button className="btn pr" onClick={() => store()}>Enregistrer</button></>}
      </div>
    </div></div>
  )
}
