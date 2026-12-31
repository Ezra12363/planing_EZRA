// Réservation hôtel : prestations automatiques, arrhes, pré-facturation, devis, check-in, facture
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { DocFooter, pageRule } from './DocFooter'
import logoDef from '../assets/zebutech.png'
import { MC, mcOf, clientLines } from '../remise'
import { FLAGS } from '../data'
import { getCode } from '../currency'
import { DEVIS_SERIES, serieNo, newPayId } from '../numbering'
import { amountInWords } from '../words'
import { noZero } from '../currency'
import { ArrhesDemand } from './Arrhes'
import { ar as arRaw, addDays, bookingAmt, settle, PAY, versLines } from '../data'

export const FRQ = { ADE: 'À la demande', ADA: 'À la date d’arrivée', ADD: 'À la date de départ', H: 'Toutes les heures', J: 'Tous les jours', 2: 'Tous les 2 jours', 7: 'Tous les 7 jours', 14: 'Tous les 14 jours', 31: 'Tous les mois' }
const P = (id, name, pu, frq, on, opts = {}) => ({ id, name, pu, frq, on, j1: false, perPerson: true, must: false, ...opts })
export const PREST = [P('pdje', 'Petit-déjeuner extra', 40000, 'J', false, { j1: true }), P('pdji', 'Petit-déjeuner inclus', 40000, 'J', false, { j1: true }),
  P('tah', 'Transfert aéroport → hôtel', 25000, 'ADA', false), P('tha', 'Transfert hôtel → aéroport', 25000, 'ADD', false),
  P('tax', 'Taxe de séjour', 1000, 'J', true, { must: true }), P('vig', 'Vignette', 2000, 'J', true), P('lit', 'Lit supplémentaire', 50000, 'J', false, { perPerson: false }), P('rep', 'Repas de séjour', 40000, 'J', false)]
export const CANAUX = ['Walk-in (DESK)', 'Téléphone', 'Email', 'Exposition', 'Résa en ligne', 'Internet']
export const COLORS = { resa: ['Réservée', '#ffff00'], conf: ['Confirmée', '#90ee90'], opt: ['En option', '#f4a0a0'], expired: ['Option dépassée', '#ffc0cb'], web: ['Internet', '#ffa500'], in: ['Check-in', '#00ffff'], paid: ['Check-out payé', '#d00000'], debt: ['Check-out impayé / partiel', '#8b2be2'] }

export const PREFIX = { Chambre: 'DH', Table: 'DR', Salle: 'DL', SPA: 'DS', Terrain: 'DL' }
export const tableOf = (room) => (room.type === 'Chambre' ? '#' + room.name : room.type === 'SPA' ? room.name.replace(/^Box/, 'BOX') : room.type === 'Table' ? room.name.replace('Table ', '') : room.name)
// cochées « Extra » par défaut : petit-déjeuner extra et transferts
const EXTRA_DEF = ['pdje', 'tah', 'tha']
export const rowsOf = (prest, room, init, pers) => (room.type === 'Chambre' && init.h1 == null ? prest : []).map((p) => ({ ...p, on: p.on || p.must, qty: p.perPerson ? pers : p.night ? Math.max(1, init.nights || 1) : 1, rem: 0, grt: false, extra: p.extra ?? EXTRA_DEF.includes(p.id) }))
// TVA 20 % sauf taxe de séjour et vignette
const rateOf = (l) => (/^(Taxe|Vignette)/i.test(l.label) ? 0 : 20)

export function status(r, db, today) {
  if (r.st === 'done' && r.due) return 'debt'
  if (r.st === 'done') { const s = (db.sales || []).find((x) => x.id === r.sale); return s && settle(s, bookingAmt(s)).reste ? 'debt' : 'paid' }
  if (r.st === 'in') return 'in'
  if ((r.arr || []).length) return 'conf'
  if (r.st === 'opt') return r.optDate && r.optDate < today ? 'expired' : 'opt'
  return r.st === 'web' ? 'web' : 'resa'
}

// détail jour par jour : nuitées puis prestations selon leur fréquence
export function detail(r, room, rows, nightPrice) {
  if (r.h1 != null) return [{ date: r.from, label: tableOf(room) + ' · ' + hm(r.h1) + ' – ' + hm(r.h2), frq: 'H', qty: Math.max(0, Math.round((r.h2 - r.h1) / 6) / 10), pu: r.pu ?? nightPrice(r.from), disc: r.rem || 0 }]
  const nights = Array.from({ length: r.nights }, (_, i) => addDays(r.from, i))
  const end = addDays(r.from, r.nights)
  const out = nights.map((date) => ({ date, label: tableOf(room) + ' · ' + (room.type === 'Chambre' ? 'chambre' : room.type.toLowerCase()), frq: 'J', qty: 1, pu: r.pu || nightPrice(date), disc: r.rem || 0 }))
  for (const x of rows.filter((y) => y.on && y.qty > 0)) {
    let days = x.frq === 'ADA' || x.frq === 'ADE' ? [r.from] : x.frq === 'ADD' ? [end] : nights.filter((_, i) => i % (+x.frq || 1) === 0)
    if (x.j1) days = days.map((d) => addDays(d, 1))
    days.forEach((date) => out.push({ date, label: x.name, frq: x.frq, extra: !!x.extra, qty: x.qty, pu: x.pu, disc: x.grt ? 100 : x.rem || 0 }))
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const amt = (l) => Math.round(l.qty * l.pu * (1 - l.disc / 100))
const ar = (v) => noZero(arRaw(v))
const fr = (d) => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4)   // JJ/MM/AA

export default function Folio({ db, setDb, me, today, room, init, prest, nightPrice, busy, onStore, onDelete, onClose, onOpen, say, group = [] }) {
  const rowsFor = (pers) => rowsOf(prest, room, init, pers)
  const [r, setR] = useState(() => ({ pers: 1, kids: 0, nights: 1, st: 'resa', canal: CANAUX[0], arr: [], rem: 0, note: '', ...init, rows: init.rows || rowsFor(init.pers || 1) }))
  const [view, setView] = useState(init.view || '')
  const [mode, setMode] = useState('complet')
  const [tva, setTva] = useState(true)
  const [pad, setPad] = useState(false)
  const [pay, setPay] = useState({ m: 'cash', a: '', d: today })
  const locked = r.st === 'in' || r.st === 'done'
  const set = (p) => setR((x) => ({ ...x, ...p }))
  const setPers = (pers) => set({ pers, rows: r.rows.map((x) => (x.perPerson ? { ...x, qty: pers } : x)) })
  const row = (i, p) => set({ rows: r.rows.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const client = db.clients.find((c) => c.id === r.cl)
  const name = client ? [client.civ || (client.sex === 'F' ? 'Mme' : 'M.'), client.name].join(' ') : r.name || ''
  const lines = clientLines(detail(r, room, r.rows, nightPrice), { r, room, client, tableOf })
  const total = lines.reduce((a, l) => a + amt(l), 0)
  const arrhes = r.arr.reduce((a, x) => a + x.a, 0)
  const sale = (db.sales || []).find((x) => x.id === r.sale)
  const extraSales = (r.extras || []).map((id) => (db.sales || []).find((x) => x.id === id)).filter(Boolean)
  room = { ...room, catLabel: (db.pms?.cats || []).find((c) => c.id === room.catId)?.label }
  const serie = DEVIS_SERIES[room.type] || 'dl'
  const no = r.no || serieNo(db.settings, serie, (db.counters[serie] || 0) + 1)

  const check = () => {
    if (!r.cl && !r.name) return 'Choisissez un client.'
    if (r.h1 != null && !(r.h2 > r.h1)) return 'L’heure de fin doit suivre l’heure de début.'
    if (!(r.nights >= 1 && r.pers >= 1 && r.pers <= room.places)) return 'Nuitées ou nombre de personnes invalide (capacité ' + room.places + ').'
    if (!locked && busy(r)) return 'Chambre occupée ou bloquée sur ces dates.'
    return ''
  }
  const store = (patch = {}) => { const e = check(); if (e) return say(e, 'err'); onStore({ ...r, view: undefined, ...patch, name, room: room.id }); onClose() }
  const addArr = () => {
    const a = Math.min(+pay.a || 0, total - arrhes)
    if (a <= 0) return say('Montant invalide.', 'err')
    set({ arr: [...r.arr, { id: newPayId(), m: pay.m, a, d: pay.d, ref: pay.ref || '' }] }); setPay({ ...pay, a: '', ref: '' }); setPad(false)
  }
  // on relit le détail des prestations avant de valider le check-in
  const review = () => { const e = check(); if (e) return say(e, 'err'); setView('detail') }
  const checkIn = () => {
    const e = check(); if (e) return say(e, 'err')
    if (!r.cl) return say('Choisissez un client du fichier avant le check-in.', 'err')
    if (r.from > today) return say('La date d’arrivée n’est pas encore atteinte.', 'err')
    // note en continu (NC) : on garde le même ticket tant qu'il n'est pas facturé
    const open = (x) => x && (db.sales || []).find((s) => s.id === x.sale && !s.fct && s.cl === r.cl)
    const own = r.nc ? open(r) : null
    const host = own || (r.nc ? open(group.find((x) => x.nc && open(x))) : null)
    const toLines = (list) => list.map((l) => ({ d: l.date, pid: 'htl', code: 'HTL', label: fr(l.date).slice(0, 5) + ' · ' + l.label, fam: 'HOTEL', tva: rateOf(l) ? 'TVA 20 %' : 'Exonéré', rate: rateOf(l), unit: 'u', qty: l.qty, pu: l.pu, disc: l.disc }))
    const main = toLines(lines.filter((l) => !l.extra)), extras = toLines(lines.filter((l) => l.extra))
    const lastTk = Math.max(db.counters.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0))
    const sid = r.id || 'r' + Date.now().toString(36)
    const extraSale = (tk, of) => ({ ...newSale('x' + Date.now().toString(36), tk), extraOf: of, stayId: sid, lines: extras })
    if (host) {
      const joined = own ? host : { ...host, lines: [...host.lines, ...toLines(lines.filter((l) => !l.extra))], arrhes: [...(host.arrhes || []), ...r.arr] }
      const x = !own && extras.length ? extraSale(lastTk + 1, host.id) : null
      setDb((p) => ({ ...p, sales: [...p.sales.map((y) => (y.id === host.id ? joined : y)), ...(x ? [x] : [])], counters: { ...p.counters, tk: x ? x.tk : p.counters.tk } }))
      store({ id: sid, st: 'in', sale: host.id, ...(x && { extras: [...(r.extras || []), x.id] }) })
      say('Check-in ajouté au ticket ' + host.tk + ' (note en continu).')
      return onOpen(joined)
    }
    const s = { ...newSale('h' + Date.now().toString(36), lastTk + 1), arrhes: r.arr, lines: main }
    const x = extras.length ? extraSale(s.tk + 1, s.id) : null
    setDb((p) => ({ ...p, sales: [...(p.sales || []), s, ...(x ? [x] : [])], counters: { ...p.counters, tk: (x || s).tk } }))
    store({ id: sid, st: 'in', sale: s.id, ...(x && { extras: [x.id] }) })
    onOpen(s)
  }
  const newSale = (id, tk) => {
    const d = new Date()
    return { id, by: me.name, counter: true, date: today, sm: d.getHours() * 60 + d.getMinutes(), cl: r.cl, table: tableOf(room), tk, tkYear: +today.slice(0, 4), fct: null, pay: null, st: 'res', acomptes: [], arrhes: [], pays: [], lines: [] }
  }
  // note extra supplémentaire rattachée à la chambre (plusieurs possibles)
  const createExtra = () => {
    const tk = Math.max(db.counters.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0)) + 1
    const x = { ...newSale('x' + Date.now().toString(36), tk), extraOf: sale.id, stayId: r.id }
    setDb((p) => ({ ...p, sales: [...p.sales, x], counters: { ...p.counters, tk } }))
    onStore({ ...r, view: undefined, extras: [...(r.extras || []), x.id], name, room: room.id })
    onClose()
    onOpen(x)
  }
  const checkOut = () => {
    if (!sale) return store({ st: 'done', doneOn: today })
    const unbilled = extraSales.filter((x) => !x.fct && x.lines.length)
    if (unbilled.length) {
      let n = Math.max(db.counters.fct || 0, ...[...db.bks, ...db.sales].map((b) => +b.fct || 0)) + (!sale.fct && !(r.nc && group.some((x) => x.nc && x.st !== 'done' && x.cl === r.cl)) ? 1 : 0)
      const nums = Object.fromEntries(unbilled.map((x) => [x.id, ++n]))
      setDb((p) => ({ ...p, sales: p.sales.map((x) => (nums[x.id] ? { ...x, fct: nums[x.id], fctYear: +today.slice(0, 4) } : x)), counters: { ...p.counters, fct: n } }))
    }
    // la note continue reste ouverte jusqu'au dernier départ
    if (r.nc && !sale.fct && group.some((x) => x.nc && x.st !== 'done' && x.cl === r.cl)) {
      store({ st: 'done', doneOn: today })
      return say('Départ enregistré. Le ticket ' + sale.tk + ' sera facturé au dernier départ (note en continu).')
    }
    if (!sale.fct) {
      const fct = Math.max(db.counters.fct || 0, ...[...db.bks, ...db.sales].map((b) => +b.fct || 0)) + 1
      setDb((p) => ({ ...p, sales: p.sales.map((x) => (x.id === sale.id ? { ...x, fct, fctYear: +today.slice(0, 4) } : x)), counters: { ...p.counters, fct: Math.max(p.counters.fct || 0, fct) } }))
    }
    store({ st: 'done', doneOn: today })
  }
  const devis = () => { if (!r.no) { setDb((p) => ({ ...p, counters: { ...p.counters, [serie]: (p.counters[serie] || 0) + 1 } })); set({ no }) } setView('devis') }
  const libs = [...new Set(['Hébergement', 'Boissons', 'Repas', 'Séjours', ...(db.settings.libs || [])])]
  const lib = r.lib || libs[0], libQty = +r.libQty || 1
  const saveLib = () => r.lib?.trim() && setDb((p) => ({ ...p, settings: { ...p.settings, libs: [...new Set([...(p.settings.libs || []), r.lib.trim()])] } }))
  // TVA calculée sur le total de chaque taux (évite les écarts d'arrondi ligne par ligne)
  const taxes = [0, 20].map((rate) => {
    const ttc = lines.filter((l) => rateOf(l) === rate).reduce((a, l) => a + amt(l), 0)
    return { rate, ttc, ht: Math.round(ttc / (1 + rate / 100)) }
  }).filter((x) => x.ttc)
  const ht = taxes.reduce((a, x) => a + x.ht, 0)
  const dates = [...new Set(lines.map((l) => l.date))]
  const co = db.settings.company
  const byMc = (a, b) => MC.indexOf(mcOf(a)) - MC.indexOf(mcOf(b))
  const shown = view !== 'devis' ? lines
    : mode === 'simple' ? [{ date: r.from, label: lib, qty: libQty, pu: Math.round(total / libQty), disc: 0, mt: total }]
    : mode === 'reduit' ? Object.values(lines.reduce((m, l) => { const k = l.label + l.pu + l.disc; m[k] = m[k] ? { ...m[k], qty: m[k].qty + l.qty } : { ...l }; return m }, {})).sort(byMc)
    : [...lines].sort((a, b) => a.date.localeCompare(b.date) || byMc(a, b))
  const sum = (l) => l.reduce((a, x) => a + (x.mt ?? amt(x)), 0)
  const dated = view === 'detail' || mode === 'complet'
  const heads = ['Date', 'N° #', 'Qté', 'Libellé', ...(view === 'detail' ? ['Frq', 'Extra'] : []), 'PU', 'Rem %', 'Grt', 'PTTC']
  const right = ['Qté', 'PU', 'Rem %', 'PTTC']
  const mail = 'mailto:' + (client?.email || '') + '?subject=' + encodeURIComponent('Devis ' + no) + '&body=' + encodeURIComponent(name + '\n' + lines.map((l) => fr(l.date) + ' ' + l.label + ' x' + l.qty + ' : ' + ar(amt(l))).join('\n') + '\nTotal TTC : ' + ar(total))
  const num = (v, on, max) => <input type="number" min="0" max={max} value={v} disabled={locked} onChange={(e) => on(Math.max(0, +e.target.value))} />

  // le devis / la pré-facturation : affiché à l'écran et copié dans #print-root pour l'impression (plusieurs pages possibles)
  const paper = view && <>
    <div className="dv-head"><div><img src={co.logo || logoDef} alt="" style={{ width: 120, height: 'auto' }} /><br /><b>{co.name}</b><br />{co.address}<br />{[co.phone, co.email].filter(Boolean).join(' · ')}</div>
      <div><h2>{view === 'devis' ? 'DEVIS' : 'PRÉ-FACTURATION'}</h2>{view === 'devis' && <>N° {no}<br /></>}Date : {fr(today)}{view === 'devis' && <><br />Validité : 30 jours</>}<br />Devise : {getCode()}</div></div>
    <div className="dv-box">Client : <b>{name}</b> · Tél : {client?.tel} · Mail : {client?.email} · Nationalité : {FLAGS[client?.fl]?.lab}<br />Arrivée : {fr(r.from)} · Départ : {fr(addDays(r.from, r.nights))} · Nuitées : {r.nights} · Adultes : {r.pers} · Enfants : {r.kids} · Chambres : 1 · N° # : {room.name}</div>
    <table className="lst dv-lines"><thead><tr>{heads.map((h) => <th key={h} className={right.includes(h) ? 'r' : ''}>{h}</th>)}</tr></thead><tbody>
      {shown.map((l, i) => [
        view === 'devis' && mode === 'reduit' && mcOf(shown[i - 1]) !== mcOf(l) && <tr className="grow-row" key={'m' + i}><td colSpan={heads.length - 1}>{mcOf(l)}</td><td className="r">{ar(sum(shown.filter((x) => mcOf(x) === mcOf(l))))}</td></tr>,
        <tr key={i}><td>{dated ? fr(l.date) : ''}</td><td>{room.name}</td><td className="r">{l.qty}</td><td>{l.label}</td>{view === 'detail' && <><td>{l.frq || 'J'}</td><td>{l.extra ? 'OUI' : 'NON'}</td></>}<td className="r">{ar(l.pu)}</td><td className="r">{l.disc || ''}</td><td>{l.disc === 100 ? 'O' : 'N'}</td><td className="r">{ar(l.mt ?? amt(l))}</td></tr>,
        dated && shown[i + 1]?.date !== l.date && <tr className="grow-row" key={'t' + i}><td colSpan={heads.length - 1}>Total du {fr(l.date)}</td><td className="r">{ar(sum(shown.filter((x) => x.date === l.date)))}</td></tr>])}
    </tbody></table>
    <div className="dv-tot">{[...(tva ? [['Total HT', ht], ['TVA', total - ht]] : []), ['Total TTC', total], ...versLines(r.arr).map((x) => [x.text, -x.a]), ['Reste à payer', total - arrhes]].map(([l, v], i) => <div key={i}><span>{l}</span><b>{ar(v)}</b></div>)}</div>
    {view === 'devis' && <p>Arrêté le présent devis à la somme de : <b>{amountInWords(total)}</b></p>}
    {view === 'devis' && tva && <table className="lst dv-tva"><thead><tr><th>Taux</th><th className="r">H.T</th><th className="r">T.V.A</th><th className="r">T.T.C</th></tr></thead><tbody>
      {taxes.map((x) => <tr key={x.rate}><td>{x.rate} %</td><td className="r">{ar(x.ht)}</td><td className="r">{ar(x.ttc - x.ht)}</td><td className="r">{ar(x.ttc)}</td></tr>)}
      <tr className="grow-row"><td>Total</td><td className="r">{ar(ht)}</td><td className="r">{ar(total - ht)}</td><td className="r">{ar(total)}</td></tr>
    </tbody></table>}
    {view === 'devis' && <ArrhesDemand settings={db.settings} total={total} />}
    {!dates.length && <p>Aucune ligne.</p>}
    <DocFooter settings={db.settings} kind="devis" />
  </>
  const printRoot = document.getElementById('print-root')

  return (
    <div className="mback top"><div className="modal wide folio">
      <div className="mh"><h2>{name || 'Nouvelle réservation'} · #{room.name} · {ar(total)}</h2><button className="btn" onClick={onClose}>✕</button></div>
      <div className="mb">
        {view ? <div>
          {view === 'devis' && <div className="row no-print">{[['complet', 'Complet'], ['reduit', 'Réduit'], ['simple', 'Simplifié']].map(([k, l]) => <button key={k} className={'btn' + (mode === k ? ' pr' : '')} onClick={() => setMode(k)}>{l}</button>)}<label><input type="checkbox" checked={tva} onChange={(e) => setTva(e.target.checked)} /> Avec TVA</label></div>}
          {view === 'devis' && mode === 'simple' && <div className="no-print arr-pick">
            <label>Quantité <input type="number" min="1" value={libQty} onChange={(e) => set({ libQty: +e.target.value })} /></label>
            <label>Libellé <input list="dv-libs" value={r.lib ?? ''} placeholder={libs[0]} onChange={(e) => set({ lib: e.target.value })} /></label>
            <datalist id="dv-libs">{libs.map((x) => <option key={x} value={x} />)}</datalist>
            <button type="button" className="btn" onClick={saveLib}>Sauvegarder le libellé</button></div>}
          {paper}
          {printRoot && createPortal(<>
            <style>{'@media print{' + pageRule('A4', '10mm', '14mm') + '}'}</style>
            <div className="dv-print">{paper}</div>
          </>, printRoot)}
        </div> : <>
          <div className="grid g4">
            <label className="fld">Client *<select value={r.cl || ''} disabled={locked} onChange={(e) => set({ cl: e.target.value })}><option value="">{r.name || '— choisir —'}</option>{db.clients.filter((c) => !c.counter).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="fld">Arrivée<input type="date" value={r.from} disabled={locked} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label>
            {r.h1 != null && [['h1', 'De'], ['h2', 'À']].map(([k, l]) => <label className="fld" key={k}>{l}<input type="time" value={hm(r[k])} disabled={locked} onChange={(e) => { const [a, b] = e.target.value.split(':'); if (e.target.value) set({ [k]: +a * 60 + +b }) }} /></label>)}
            {r.h1 == null && <label className="fld">Nuitées (départ {fr(addDays(r.from, r.nights || 0))}){num(r.nights, (nights) => set({ nights }), 90)}</label>}
            <label className="fld">Adultes{num(r.pers, setPers, room.places)}</label>
            <label className="fld">Enfants{num(r.kids, (kids) => set({ kids }))}</label>
            <label className="fld">{r.h1 != null ? 'Prix par heure' : 'Prix par nuit'} (vide = tarif)<input type="number" min="0" placeholder={nightPrice(r.from)} value={r.pu || ''} disabled={locked} onChange={(e) => set({ pu: +e.target.value })} /></label>
            <div className="fld" style={{ gridColumn: '1 / -1' }}>Remise : {r.rem} %
              <div className="pct">{Array.from({ length: 21 }, (_, i) => i * 5).map((v) => <button type="button" key={v} disabled={locked} className={'xs ' + (r.rem === v ? 'dark' : 'line')} onClick={() => set({ rem: v })}>{v}%</button>)}</div></div>
            <label className="fld">Zone tarifaire du client<select value={r.zone || 1} disabled={locked} onChange={(e) => set({ zone: +e.target.value })}><option value={1}>Zone 1</option><option value={2}>Zone 2</option></select></label>
            <label className="fld">Info canal<select value={r.canal} onChange={(e) => set({ canal: e.target.value })}>{CANAUX.map((c) => <option key={c}>{c}</option>)}</select></label>
            {!locked && <label className="fld">Type de réservation<select value={r.st} onChange={(e) => set({ st: e.target.value })}><option value="resa">Réservée</option><option value="opt">En option</option><option value="web">Internet</option></select></label>}
            {r.st === 'opt' && <label className="fld">Option valable jusqu’au<input type="date" value={r.optDate || ''} onChange={(e) => set({ optDate: e.target.value })} /></label>}
            <label className="fld">Observations<input value={r.note} onChange={(e) => set({ note: e.target.value })} /></label>
          </div>
          <div className="rs-scroll"><table className="lst"><thead><tr>{['ON', 'Prestation', 'Qté', 'P.U', 'Rem. %', 'Gratuit', 'Frq', 'Extra'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
            {r.rows.map((x, i) => <tr key={x.id}><td><input type="checkbox" checked={x.on} disabled={locked || x.must} onChange={(e) => row(i, { on: e.target.checked })} /></td><td>{x.name}{x.must ? ' *' : ''}</td>
              <td>{num(x.qty, (qty) => row(i, { qty }))}</td><td>{num(x.pu, (pu) => row(i, { pu }))}</td><td>{num(x.rem, (rem) => row(i, { rem: Math.min(100, rem) }), 100)}</td>
              <td><input type="checkbox" aria-label="Gratuit" checked={x.grt} disabled={locked} onChange={(e) => row(i, { grt: e.target.checked })} /></td>
              <td><select value={x.frq} disabled={locked} title={FRQ[x.frq]} onChange={(e) => row(i, { frq: e.target.value })}>{Object.entries(FRQ).map(([k, l]) => <option key={k} value={k}>{k} · {l}</option>)}</select></td>
              <td><input type="checkbox" aria-label="Extra" checked={x.extra} disabled={locked} onChange={(e) => row(i, { extra: e.target.checked })} /></td></tr>)}
          </tbody></table></div>
          <div className="multi"><b>ARRHES · {ar(arrhes)} / {ar(total)}</b>
            {r.arr.map((x, i) => <div key={i}>{x.no ? x.no + ' · ' : ''}{fr(x.d)} · {PAY[x.m]?.n} · {ar(x.a)} {x.ref} {!locked && <button className="xs line" onClick={() => set({ arr: r.arr.filter((_, j) => j !== i) })}>×</button>}</div>)}
            {!locked && !pad && <button className="btn" onClick={() => setPad(true)}>Ajouter des arrhes</button>}
            {!locked && pad && <div className="pad">
              <b>Reste à payer : {ar(total - arrhes)}</b>
              <div className="multi-add">{Object.entries(PAY).map(([k, v]) => <button type="button" key={k} className={'btn' + (pay.m === k ? ' pr' : '')} onClick={() => setPay({ ...pay, m: k })}>{v.n}</button>)}</div>
              <input inputMode="numeric" aria-label="Montant" placeholder="Montant" value={pay.a} onChange={(e) => setPay({ ...pay, a: e.target.value.replace(/\D/g, '') })} />
              <div className="keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '000', '⌫', 'C'].map((k) => <button type="button" key={k} className="btn" onClick={() => setPay({ ...pay, a: k === 'C' ? '' : k === '⌫' ? String(pay.a).slice(0, -1) : String(pay.a) + k })}>{k}</button>)}</div>
              <button type="button" className="btn" onClick={() => setPay({ ...pay, a: String(total - arrhes) })}>Régler la totalité</button>
              <div className="multi-add"><label>Date du paiement <input type="date" value={pay.d} onChange={(e) => setPay({ ...pay, d: e.target.value })} /></label><input placeholder="Justificatif / référence" value={pay.ref || ''} onChange={(e) => setPay({ ...pay, ref: e.target.value })} /></div>
              <div className="multi-add"><button type="button" className="btn" onClick={() => setPad(false)}>Annuler</button><button type="button" className="btn pr" onClick={addArr}>Valider le paiement</button></div>
            </div>}
          </div>
        </>}
      </div>
      <div className="mf">
        {view ? <><button className="btn" onClick={() => setView('')}>Retour</button><button className="btn" onClick={() => window.print()}>Imprimer (A4)</button><a className="btn" href={mail}>Envoyer par mail</a>
          {view === 'detail' && <button className="btn" onClick={devis}>Voir le devis A4</button>}
          {view === 'detail' && !locked && <button className="btn pr" onClick={checkIn}>Faire le check-in chambre #{room.name}</button>}</>
          : <>{onDelete && !locked && <button className="btn" onClick={onDelete}>Annuler la réservation</button>}
            <button className="btn" onClick={() => setView('detail')}>Détail pré-facturation</button><button className="btn" onClick={devis}>Voir le devis A4</button>
            {sale && <button className="btn" onClick={() => onOpen(sale)}>Ticket {sale.tk} (acomptes, paiements)</button>}
            {extraSales.map((x) => <button key={x.id} className="btn" onClick={() => onOpen(x)}>Ticket {x.tk} EXTRA</button>)}
            {r.st === 'in' && sale && <button className="btn" onClick={createExtra}>＋ Note Extra</button>}
            {r.st === 'in' && <button className="btn" onClick={checkOut}>Check-out et facturer</button>}
            {!locked && <button className="btn" onClick={review}>Faire le check-in</button>}
            <button className="btn pr" onClick={() => store()}>Enregistrer</button></>}
      </div>
    </div></div>
  )
}
