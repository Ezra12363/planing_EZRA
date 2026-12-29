// Ticket et facture : même présentation « bande de caisse » (modèle Sergio du 19/12/26)
// Trois formats : Complète (det) · Réduite (red) · Simplifié (simp)
import React from 'react'
import { createPortal } from 'react-dom'
import qrcode from '../vendor/qrcode.js'
import { sha256 } from '../sha256'
import { splitShares, personName, allocate } from '../split'
import { TICKET_TYPES, ticketKind, ticketDetails, simpleName } from '../ticketType'
import { getCode, getRates, moneyIn, rateDateTxt, curOf } from '../currency'
import { settle, PAY, ar, qtyTxt, lineTTC, totals, groupByMc, mgNow, COUNTER_ID, byDay, versText } from '../data'
import logoDef from '../assets/zebutech.png'

qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s))   // accents dans le QR

const SYM = { MGA: 'Ar', EUR: '€', USD: '$', CHF: 'CHF', JPY: '¥' }
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const p2 = (n) => String(n).padStart(2, '0')
const d8 = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4)
const d10 = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)
const dGroup = (iso) => iso.slice(8, 10) + '-' + MOIS[+iso.slice(5, 7) - 1] + '-' + iso.slice(2, 4)
const hms = (min) => p2(Math.floor(min / 60)) + ':' + p2(min % 60) + ':00'
const money = (v) => ar(v) + ' ' + (SYM[getCode()] || getCode())
// colonnes TVA : toujours avec les décimales, comme sur le modèle
const dec2 = (mga) => {
  const d = curOf(getCode())
  const [i, f] = ((Number(mga) || 0) / (getRates()[d.code] || 1)).toFixed(2).split('.')
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + ',' + f
}

function editedAt() {
  const s = new Date()
  const n = mgNow()
  return d8(n.iso) + ' ' + p2(Math.floor(n.min / 60)) + ':' + p2(n.min % 60) + ':' + p2(s.getSeconds())
}

function placeTxt(b) {
  const t = b.table
  if (!t) return b.box ? String(b.box) : b.counter ? 'Comptoir' : 'SPA'
  if (t[0] === '#') return 'Chambre ' + t.slice(1)
  return /^(BOX|COIFF|Salle|Terrain|Padel)/.test(t) ? t : 'Table ' + t
}

function Qr({ text }) {
  const q = qrcode(0, 'M')
  q.addData(text)
  q.make()
  const n = q.getModuleCount()
  let path = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += 'M' + x + ' ' + y + 'h1v1h-1z'
  return <svg className="rc-qr" viewBox={'0 0 ' + n + ' ' + n} shapeRendering="crispEdges" role="img" aria-label="Code QR"><path d={path} fill="#000" /></svg>
}

// lignes regroupées par date de saisie puis, dans une date, par code main courante
function byDate(items, fallback, mcs) {
  const days = {}
  items.forEach((it) => { (days[it.l.d || fallback] ||= []).push(it) })
  return Object.keys(days).sort().map((d) => {
    const list = days[d]
    const sorted = groupByMc(list.map((x) => x.l), mcs).flatMap((g) => g.items.map(({ i }) => list[i]))
    return { d, items: sorted, total: list.reduce((a, x) => a + x.amount, 0) }
  })
}

function Lines({ b, db, mode, items, label }) {
  const co = db.settings
  const mcs = db.mcs || []
  const total = items.reduce((a, x) => a + x.amount, 0)
  const last = items.reduce((a, x) => (x.l.d && x.l.d > a ? x.l.d : a), b.date)
  const frac = (x) => (x.of > 1 ? ' (1/' + x.of + ')' : '')

  if (mode !== 'det') {
    let rows
    if (mode === 'simp') rows = [{ k: 's', q: 1, label: co.simpLabel || label, v: total }]
    else {
      rows = groupByMc(items.map((x) => x.l), mcs).map((g) => ({
        k: g.mc, q: g.items.reduce((a, { l }) => a + (+l.qty || 0), 0), label: g.label.toUpperCase(),
        v: g.items.reduce((a, { i }) => a + items[i].amount, 0)
      }))
    }
    return (
      <>
        <div className="rc-row rc-th"><span>Qte Désignation</span><span>Ss-Tot</span></div>
        {rows.map((r) => <div className="rc-row" key={r.k}><span>{qtyTxt(r.q)} {r.label}</span><span>{money(r.v)}</span></div>)}
        <div className="rc-row rc-day"><span>Total pour le {d8(last)}</span><b>{ar(total)}</b></div>
      </>
    )
  }

  return (
    <>
      <div className="rc-line rc-th"><span>Qte Désignation</span><span>Pu</span><span>Ss-Tot</span></div>
      {byDate(items, b.date, mcs).map((g) => (
        <React.Fragment key={g.d}>
          <div className="rc-date">{dGroup(g.d)}</div>
          {g.items.map((x, i) => (
            <div className="rc-line" key={i}>
              <span>{qtyTxt(x.l.qty)} * {x.l.label}{frac(x)}{x.l.disc ? <small>Remise {x.l.disc} %</small> : null}</span>
              <span>{ar(x.l.pu)}</span>
              <span>{ar(x.amount)}</span>
            </div>
          ))}
          <div className="rc-row rc-day"><span>Total pour le {d8(g.d)}</span><b>{ar(g.total)}</b></div>
        </React.Fragment>
      ))}
    </>
  )
}

export function Doc({ kind, b, db, person = null, format = 'ticket' }) {
  const st0 = db.settings
  const co = st0.company
  const t = totals(b.lines)
  const st = settle(b, t.ttc)
  const mode = b.mode || 'det'
  const isTicket = kind === 'ticket'
  const year = (isTicket ? b.tkYear : b.fctYear) || st0.year
  const n = isTicket ? b.tk : b.fct
  const no = n ? (isTicket ? st0.tkPre : st0.fctPre) + '/' + year + '/' + String(n).padStart(6, '0') : isTicket ? 'à attribuer' : 'BROUILLON'
  const c = b.cl === COUNTER_ID ? null : db.clients.find((x) => x.id === b.cl)
  const type = ticketKind(b, db)
  const details = ticketDetails(b, db, type)
  const cur = getCode()

  const sp = b.split?.n > 1 ? splitShares(b) : null
  const me = sp && person != null ? sp.persons[person] : null
  // parts égales : le ticket individuel montre toute l'addition ; par article : seulement ses articles
  const items = me && b.split.mode === 'art' ? me.items : b.lines.map((l) => ({ l, amount: lineTTC(l), of: 1 }))
  const listed = items.reduce((a, x) => a + x.amount, 0)
  // Net à payer (avant versements) − Arrhes − Acomptes − paiements = Reste à payer
  const net = me ? me.gross : t.ttc
  // versements réellement déduits (jamais plus que le total) ; pour une part : au prorata
  const [arr, aco] = allocate(net - (me ? me.share : st.net), [st.arr, st.aco])
  const reste = me ? me.reste : st.reste
  const pays = me ? me.pays : st.pays
  const rates = me ? me.tax : Object.values(t.by.reduce((m, x) => { (m[x.rate] ||= { rate: x.rate, ttc: 0 }).ttc += x.ttc; return m }, {}))
  const tax = rates.map((x) => ({ ...x, ht: x.ttc / (1 + x.rate / 100) }))
  const sumTax = tax.reduce((a, x) => ({ ht: a.ht + x.ht, ttc: a.ttc + x.ttc }), { ht: 0, ttc: 0 })
  const nParts = sp ? sp.n : +b.pax || 0
  const showParts = mode !== 'simp' && !me && nParts > 1
  const equal = !sp || b.split.mode !== 'art'

  const sign = sha256(JSON.stringify([kind, no, b.id, b.date, b.lines.map((l) => [l.code, l.qty, l.pu, l.disc || 0]), t.ttc, person]))
  const qrText = [co.name, (isTicket ? 'TICKET ' : 'FACTURE ') + no, d10(b.date), 'TTC ' + t.ttc + ' MGA', me ? me.name + ' ' + me.share + ' MGA' : '', 'Sign ' + sign].filter(Boolean).join('\n')

  return (
    <div className={'doc rc' + (format === 'a4' ? ' rc-a4' : '')}>
      <img className="rc-logo" src={co.logo || logoDef} alt="" />
      <div className="rc-head">
        <b>{co.name}</b>
        {[co.licence, co.tag, co.address, co.phone, co.email].filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}
      </div>

      <div className="rc-type">{(isTicket ? 'TICKET ' : 'FACTURE ') + TICKET_TYPES[type]}</div>

      <div className="rc-meta">
        <span>{isTicket ? 'Ticket' : 'Facture'}</span><span>{no}</span>
        <small>{d10(b.date)}<br />{hms(b.sm)}</small>
      </div>
      <div className="rc-meta"><span>Service</span><span>{b.by || db.th.find((x) => x.id === b.th)?.name || '—'}</span></div>
      <div className="rc-meta"><span>Edition</span><span>{editedAt()}</span></div>
      {showParts && <div className="rc-meta"><span>{nParts} Part</span><span>{equal ? money(Math.round(t.ttc / nParts)) : 'par article'}</span></div>}
      {(c || !b.counter || ['dayuse', 'nuit', 'salle'].includes(type)) && <div className="rc-meta"><span>Client</span><span>{c ? c.name : '—'}</span></div>}
      {me && <div className="rc-who">PART {person + 1}/{sp.n} · {me.name}</div>}
      {b.avoir && <div className="rc-who">AVOIR</div>}

      {details.length > 0 && (
        <div className="rc-details">
          {details.map(([l, v], i) => <div className="rc-row" key={i}><span>{l}</span><span>{v}</span></div>)}
        </div>
      )}
      {(type === 'resto' || type === 'comptoir')
        ? <div className="rc-row rc-place"><span>{placeTxt(b)}</span><span>{mode !== 'simp' && +b.pax ? b.pax + ' Couvert(s)' : ''}</span></div>
        : <div className="rc-sep" />}

      <Lines b={b} db={db} mode={mode} items={items} label={simpleName(type, b, details)} />

      <div className="rc-row rc-total"><span>TOTAL</span><span>{ar(listed)}</span></div>
      {me && equal && <div className="rc-row rc-total"><span>VOTRE PART (1/{sp.n})</span><span>{ar(me.gross)}</span></div>}
      <div className="rc-row rc-net"><span>NET A PAYER</span><span>{money(net)}</span></div>
      {[['Arrhes', arr, b.arrhes], ['Acomptes', aco, b.acomptes]].map(([label, total, list]) => {
        // une ligne par versement : mode de paiement et date (montant au prorata sur le ticket d'une part)
        const rows = byDay(list)
        return allocate(total, rows.map((x) => +x.a)).map((v, i) => v > 0 && (
          <div className="rc-row" key={label + i}>
            <span>{versText(label, rows[i])}</span>
            <span>-{money(v)}</span>
          </div>
        ))
      })}
      {pays.map((x, i) => (
        <div className="rc-row" key={i}>
          <span>{versText('Paiement', { ...x, d: x.d || b.date })}{!me && sp && x.who != null && x.who < sp.n ? ' · ' + personName(b.split, x.who) : ''}</span>
          <span>{money(+x.a || 0)}</span>
        </div>
      ))}
      {!me && st.rendu ? <div className="rc-row"><span>{versText('Rendu', { m: 'cash', d: pays.filter((x) => !x.m || x.m === 'cash').map((x) => x.d || b.date).sort().pop() })}</span><span>-{money(st.rendu)}</span></div> : null}
      {b.payNo && !me ? <div className="rc-row"><span>Numéro payeur</span><span>{b.payNo}</span></div> : null}
      {b.txn && !me ? <div className="rc-row"><span>Transaction</span><span>{b.txn}</span></div> : null}
      <div className={'rc-row rc-reste' + (reste ? ' due' : ' ok')}><span>RESTE À PAYER</span><span>{money(reste)}</span></div>

      {sp && !me && (
        <div className="rc-split">
          <div className="rc-row rc-th"><span>PARTAGE ENTRE {sp.n}</span><span>Part</span></div>
          {sp.persons.map((p) => <div className="rc-row" key={p.i}><span>{p.name}{p.share && !p.reste ? ' ✓ payé' : ''}</span><span>{money(p.share)}</span></div>)}
        </div>
      )}

      <div className="rc-tva">
        <span>TAUX</span><span>H.T</span><span>T.V.A</span><span>T.T.C</span>
        {tax.map((x) => <React.Fragment key={x.rate}><span>{x.rate}</span><span>{dec2(x.ht)}</span><span>{dec2(x.ttc - x.ht)}</span><span>{ar(x.ttc)}</span></React.Fragment>)}
        <span>Total</span><span>{dec2(sumTax.ht)}</span><span>{dec2(sumTax.ttc - sumTax.ht)}</span><span>{ar(sumTax.ttc)}</span>
      </div>
      {cur !== 'MGA' && <div className="rc-legal">{st0.rateSrc || 'BFMadagascar'} du {rateDateTxt()} : 1 {cur} = {moneyIn(getRates()[cur], 'MGA')} MGA</div>}

      {(co.capital || co.nif || co.stat || co.rcs) && (
        <div className="rc-legal">
          {co.capital ? <div>{co.capital}</div> : null}
          <div>{[co.nif && 'NIF: ' + co.nif, co.stat && 'STAT: ' + co.stat, co.rcs && 'RCS: ' + co.rcs].filter(Boolean).join(' ')}</div>
        </div>
      )}

      <div className="rc-sign">
        <Qr text={qrText} />
        <div>Sign:<br />{sign.match(/.{16}/g).map((x) => <React.Fragment key={x}>{x}<br /></React.Fragment>)}</div>
      </div>

      <div className="rc-thanks">
        {st0.msg ? <b>{st0.msg}</b> : null}
        <span>Merci de votre visite - À bientôt.</span>
        <span>Misaotra Tompoko.</span>
        <span>Thank you for your visit.</span>
      </div>
      <div className="rc-by">© by zebutech.com</div>
    </div>
  )
}

// Rendu dans #print-root pour que l'impression n'affiche QUE le document
// format : 'ticket' (rouleau 80 mm) ou 'a4' · person : n° de la part, ou 'all' pour toutes les parts
export function PrintPortal({ format = 'ticket', person = null, ...props }) {
  const root = document.getElementById('print-root')
  if (!root) return null
  const who = person === 'all' ? Array.from({ length: props.b.split?.n || 1 }, (_, i) => i) : [person]
  const page = format === 'a4' ? '@page{size:A4;margin:10mm}' : '@page{size:80mm 297mm;margin:3mm}'
  return createPortal(
    <>
      <style>{'@media print{' + page + '}'}</style>
      {who.map((p) => <div className="rc-page" key={String(p)}><Doc {...props} person={p} format={format} /></div>)}
    </>, root)
}
