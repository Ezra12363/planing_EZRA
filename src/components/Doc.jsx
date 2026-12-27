import React from 'react'
import { createPortal } from 'react-dom'
import { getCode, getRates, moneyIn, rateDateTxt } from '../currency'
import { amountInWords } from '../words'
import { ibanFormat } from '../iban'
import { settle,
  PAY, INVOICE_MODES, dayInfo, tm, fmt, ar, docNo, resNo, qtyTxt, lineTTC, totals, groupByMc
} from '../data'

const SYM = { MGA: 'Ar', EUR: '€', USD: '$', CHF: 'CHF', JPY: '¥' }
const tvaTxt = (l) => (l.parts && l.parts.length > 1 && new Set(l.parts.map((p) => p.tva)).size > 1
  ? [...new Set(l.parts.map((p) => p.tva))].join(' / ') : l.tva)

// Lignes de vente, regroupées PAR CODE MAIN COURANTE dans l'ordre des MC (ni ordre de saisie, ni ordre alphabétique)
function Lines({ b, db, mode, redLabel }) {
  const co = db.settings
  const groups = groupByMc(b.lines, db.mcs || [])
  const t = totals(b.lines)
  const d = dayInfo(b.date)
  const main = b.lines[0]
  if (mode === 'red') {
    return (
      <table className="doc-t">
        <thead><tr><th>Désignation</th><th className="r">Qté</th><th className="r">Total TTC</th></tr></thead>
        <tbody>
          <tr>
            <td>{b.counter ? 'Vente comptoir direct du ' + d.full : 'Prestation de bien-être à domicile du ' + d.full}{b.lines.length > 1 ? ' (services et produits)' : ' – ' + (main ? main.label : '')}</td>
            <td className="r">{redLabel || co.redQty || 'LIBRE'}</td>
            <td className="r">{fmt(t.ttc)}</td>
          </tr>
        </tbody>
      </table>
    )
  }
  const det = mode === 'det'
  return (
    <table className="doc-t">
      <thead>
        {det
          ? <tr><th>Code</th><th>Désignation</th><th className="r">Qté</th><th className="r">PU TTC</th><th className="r">Rem.</th><th className="r">TVA</th><th className="r">Total TTC</th></tr>
          : <tr><th>Désignation</th><th className="r">Qté</th><th className="r">PU</th><th className="r">Total TTC</th></tr>}
      </thead>
      <tbody>
        {groups.map((g) => (
          <React.Fragment key={g.mc}>
            <tr className="mcg"><td colSpan={det ? 6 : 3}>{det ? 'MC · ' + g.mc : g.label}</td><td className="r">{fmt(g.ttc)}</td></tr>
            {g.items.map(({ l, i }) => det ? (
              <tr key={i}>
                <td>{l.code}</td><td>{l.label}<small>{l.pack ? 'PACK · ' : ''}MC {l.mc} · Fam. {l.fam}</small></td>
                <td className="r">{qtyTxt(l.qty)}</td><td className="r">{fmt(l.pu)}</td>
                <td className="r">{l.disc ? l.disc + ' %' : '—'}</td><td className="r">{tvaTxt(l)}</td>
                <td className="r">{fmt(lineTTC(l))}</td>
              </tr>
            ) : (
              <tr key={i}><td>{l.label}</td><td className="r">{qtyTxt(l.qty)}</td><td className="r">{fmt(l.pu)}</td><td className="r">{fmt(lineTTC(l))}</td></tr>
            ))}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  )
}

// Document imprimable : ticket / reçu de paiement ou facture (Détaillé · Simplifié · Réduite)
export function Doc({ kind, b, db }) {
  const co = db.settings.company
  const t = totals(b.lines)
  const st = settle(b, t.ttc)
  const c = db.clients.find((x) => x.id === b.cl)
  const th = db.th.find((x) => x.id === b.th)
  const d = dayInfo(b.date)
  const isTicket = kind === 'ticket'
  const paid = !!b.pay
  const year = isTicket ? b.tkYear || db.settings.year : b.fctYear || db.settings.year
  const no = isTicket
    ? b.tk ? docNo(db.settings.tkPre, year, b.tk) : 'à attribuer'
    : b.fct ? docNo(db.settings.fctPre, year, b.fct) : 'BROUILLON'
  const title = isTicket ? (paid ? 'REÇU DE PAIEMENT' : 'TICKET') : 'FACTURE'
  const mode = INVOICE_MODES.find((m) => m.k === b.mode) || INVOICE_MODES[0]
  const cur = getCode()

  return (
    <div className="doc">
      <div className="doc-head">
        <div>
          <div className="doc-co">{co.name}</div>
          <div className="doc-tag">{co.tag}</div>
          {co.licence ? <div className="doc-tag">{co.licence}</div> : null}
          {co.address ? <div className="doc-tag">{co.address}</div> : null}
          {(co.nif || co.stat || co.rcs) ? (
            <div className="doc-tag">{[co.nif && 'NIF : ' + co.nif, co.stat && 'STAT : ' + co.stat, co.rcs && 'RCS : ' + co.rcs].filter(Boolean).join(' · ')}</div>
          ) : null}
        </div>
        <div className="doc-ti">
          <b>{title}</b>
          <span>N° {no}</span>
          <span>{isTicket && !b.counter ? 'Séance' : 'Date'} : {d.full} · {tm(b.sm)}{!isTicket && b.fctAt ? ' · émise le ' + b.fctAt : ''}</span>
          <span>Format : {mode.l}</span>
        </div>
      </div>

      {isTicket && (
        <div className="doc-amt">
          <small>{(paid ? 'MONTANT PAYÉ' : 'MONTANT À PAYER') + ' · ' + getCode()}</small>
          <b>{ar(t.ttc)}</b>
          <i className={paid ? 'ok' : 'no'}>{paid ? 'PAYÉ' : 'À PAYER'}</i>
        </div>
      )}

      {b.counter ? (
        <>
          <div className="doc-sec">VENTE COMPTOIR DIRECT</div>
          <div className="doc-kv"><span>Client</span><b>{c ? c.name : '—'}</b></div>
          <div className="doc-kv"><span>Date</span><b>{d.full} · {tm(b.sm)}</b></div>
        </>
      ) : (
        <>
          <div className="doc-sec">RÉSERVATION</div>
          {b.no ? <div className="doc-kv"><span>N° réservation</span><b>{resNo(db.settings.resPre, b.noYear || year, b.no)}</b></div> : null}
          <div className="doc-kv"><span>Client</span><b>{c ? c.name : '—'}</b></div>
          <div className="doc-kv"><span>Thérapeute</span><b>{th ? th.name : '—'}</b></div>
          <div className="doc-kv"><span>Séance</span><b>{d.full} · {tm(b.sm)} – {tm(b.sm + b.dm)}</b></div>
          <div className="doc-kv"><span>Adresse</span><b>{b.q || '—'}{b.km ? ' · ' + b.km : ''}</b></div>
        </>
      )}

      <div className="doc-sec">DÉSIGNATION</div>
      <Lines b={b} db={db} mode={b.mode || 'det'} />

      {!isTicket && (b.mode || 'det') === 'det' && (
        <table className="doc-t doc-tva">
          <thead><tr><th>Code TVA</th><th className="r">Taux</th><th className="r">Base HT</th><th className="r">TVA</th></tr></thead>
          <tbody>
            {t.by.map((x) => (
              <tr key={x.code}><td>{x.code}</td><td className="r">{x.rate} %</td><td className="r">{fmt(x.ht)}</td><td className="r">{fmt(x.tva)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="doc-tot">
        <div className="g"><span>Montant TTC ({cur})</span><b>{ar(t.ttc)}</b></div>
        {[['Acomptes', st.aco, b.acomptes], ['Arrhes', st.arr, b.arrhes]].map(([k, v, l]) => (
          <React.Fragment key={k}>
            <div><span>{k}</span><b>{v ? '-' + ar(v) : ar(0)}</b></div>
            {(l || []).map((x, i) => <div key={i}><small>{x.no ? x.no + ' · ' : ''}{(PAY[x.m] || {}).n} le {x.d ? dayInfo(x.d).dm : '—'}</small><small>{ar(+x.a || 0)}</small></div>)}
          </React.Fragment>
        ))}
        <div><span>Net à payer</span><b>{ar(st.net)}</b></div>
        <div className="g"><span>Reste à payer</span><b>{ar(st.reste)}</b></div>
      </div>
      <div className="doc-words">
        <span>Montant en lettres</span>
        <b>{ar(t.ttc)} {SYM[cur] || cur} ({amountInWords(t.ttc, cur)})</b>
      </div>
      {cur !== 'MGA' && (
        <div className="doc-rate">
          Valeur Devise de {db.settings.rateSrc || 'BFMadagascar'} du {rateDateTxt()} : 1 {cur} = {moneyIn(getRates()[cur], 'MGA')} MGA
        </div>
      )}

      <div className="doc-sec">{st.pays.length > 1 ? 'MULTI-PAIEMENTS' : 'PAIEMENT'}</div>
      {st.pays.length ? st.pays.map((x, i) => <div className="doc-kv" key={i}><span>{(PAY[x.m] || {}).n}</span><b>{ar(+x.a || 0)}</b></div>) : <div className="doc-kv"><span>Mode de paiement</span><b>À payer</b></div>}
      {st.pays.length > 1 ? <div className="doc-kv"><span>Total reçu</span><b>{ar(st.pays.reduce((a, x) => a + (+x.a || 0), 0))}</b></div> : null}
      {st.rendu ? <div className="doc-kv"><span>Espèces rendues</span><b>-{ar(st.rendu)}</b></div> : null}
      <div className="doc-kv"><span>Reste à payer</span><b>{ar(st.reste)}</b></div>
      {b.pay && b.payNo ? <div className="doc-kv"><span>Numéro payeur</span><b>{b.payNo}</b></div> : null}
      {b.pay && b.txn ? <div className="doc-kv"><span>Transaction</span><b>{b.txn}</b></div> : null}
      <div className="doc-kv"><span>Statut</span><b>{paid ? 'Payé' : 'En attente de paiement'}</b></div>

      {[co.rib1, co.rib2, co.rib3].some((x) => ibanFormat(x).length > 4) ? (
        <>
          <div className="doc-sec">COORDONNÉES BANCAIRES</div>
          {ibanFormat(co.rib1).length > 4 ? <div className="doc-kv"><span>RIB N°1 (IBAN Gasy)</span><b>{ibanFormat(co.rib1)}</b></div> : null}
          {ibanFormat(co.rib2).length > 4 ? <div className="doc-kv"><span>RIB N°2 (IBAN Vazaha)</span><b>{ibanFormat(co.rib2)}</b></div> : null}
          {ibanFormat(co.rib3).length > 4 ? <div className="doc-kv"><span>RIB N°3</span><b>{ibanFormat(co.rib3)}</b></div> : null}
        </>
      ) : null}
      {db.settings.msg ? <div className="doc-msg">{db.settings.msg}</div> : null}
      <div className="doc-foot">Merci de votre confiance. {co.phone} · {co.email}</div>
    </div>
  )
}

// Rendu dans #print-root pour que l'impression n'affiche QUE le document
export function PrintPortal(props) {
  const root = document.getElementById('print-root')
  return root ? createPortal(<Doc {...props} />, root) : null
}
