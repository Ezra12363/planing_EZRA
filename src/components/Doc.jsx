import { createPortal } from 'react-dom'
import { getCode } from '../currency'
import {
  PAY, INVOICE_MODES, dayInfo, tm, fmt, ar, docNo, resNo, qtyTxt, lineTTC, lineHT, totals
} from '../data'

// Document imprimable : ticket / reçu de paiement ou facture (Détaillé · Simplifié · Réduite)
export function Doc({ kind, b, db }) {
  const co = db.settings.company
  const t = totals(b.lines)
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
  const main = b.lines[0]
  const mode = INVOICE_MODES.find((m) => m.k === b.mode) || INVOICE_MODES[0]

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
          <span>{isTicket ? 'Séance' : 'Date'} : {d.full} · {tm(b.sm)}{!isTicket && b.fctAt ? ' · émise le ' + b.fctAt : ''}</span>
          {!isTicket && <span>Format : {mode.l}</span>}
        </div>
      </div>

      {isTicket && (
        <div className="doc-amt">
          <small>{(paid ? 'MONTANT PAYÉ' : 'MONTANT À PAYER') + ' · ' + getCode()}</small>
          <b>{ar(t.ttc)}</b>
          <i className={paid ? 'ok' : 'no'}>{paid ? 'PAYÉ' : 'À PAYER'}</i>
        </div>
      )}

      <div className="doc-sec">RÉSERVATION</div>
      {b.no ? <div className="doc-kv"><span>N° réservation</span><b>{resNo(db.settings.resPre, b.noYear || year, b.no)}</b></div> : null}
      <div className="doc-kv"><span>Client</span><b>{c ? c.name : '—'}</b></div>
      <div className="doc-kv"><span>Thérapeute</span><b>{th ? th.name : '—'}</b></div>
      <div className="doc-kv"><span>Séance</span><b>{d.full} · {tm(b.sm)} – {tm(b.sm + b.dm)}</b></div>
      <div className="doc-kv"><span>Adresse</span><b>{b.q || '—'}{b.km ? ' · ' + b.km : ''}</b></div>
      {isTicket && <div className="doc-kv"><span>Service</span><b>{main ? main.label : '—'}</b></div>}

      {!isTicket && (
        <>
          <div className="doc-sec">DÉSIGNATION</div>
          {b.mode === 'det' && (
            <table className="doc-t">
              <thead><tr><th>Code</th><th>Désignation</th><th className="r">Qté</th><th className="r">PU TTC</th><th className="r">Rem.</th><th className="r">TVA</th><th className="r">Total TTC</th></tr></thead>
              <tbody>
                {b.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{l.code}</td><td>{l.label}<small>MC {l.mc} · Fam. {l.fam}</small></td>
                    <td className="r">{qtyTxt(l.qty)}</td><td className="r">{fmt(l.pu)}</td>
                    <td className="r">{l.disc ? l.disc + ' %' : '—'}</td><td className="r">{l.tva} ({l.rate} %)</td>
                    <td className="r">{fmt(lineTTC(l))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {b.mode === 'simp' && (
            <table className="doc-t">
              <thead><tr><th>Désignation</th><th className="r">Qté</th><th className="r">PU</th><th className="r">Total TTC</th></tr></thead>
              <tbody>
                {b.lines.map((l, i) => (
                  <tr key={i}><td>{l.label}</td><td className="r">{qtyTxt(l.qty)}</td><td className="r">{fmt(l.pu)}</td><td className="r">{fmt(lineTTC(l))}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {b.mode === 'red' && (
            <table className="doc-t">
              <thead><tr><th>Désignation</th><th className="r">Total TTC</th></tr></thead>
              <tbody>
                <tr>
                  <td>Prestation de bien-être à domicile du {d.full}{b.lines.length > 1 ? ' (services et produits)' : ' – ' + (main ? main.label : '')}</td>
                  <td className="r">{fmt(t.ttc)}</td>
                </tr>
              </tbody>
            </table>
          )}

          {b.mode === 'det' && (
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
            <div className="g"><span>Total TTC ({getCode()})</span><b>{ar(t.ttc)}</b></div>
            <div><span>Total HT</span><b>{ar(t.ht)}</b></div>
            <div><span>TVA</span><b>{ar(t.tva)}</b></div>
          </div>
        </>
      )}

      <div className="doc-sec">PAIEMENT</div>
      <div className="doc-kv"><span>Mode de paiement</span><b>{b.pay ? PAY[b.pay].n : 'À payer'}</b></div>
      {b.pay && b.payNo ? <div className="doc-kv"><span>Numéro payeur</span><b>{b.payNo}</b></div> : null}
      {b.pay && b.txn ? <div className="doc-kv"><span>Transaction</span><b>{b.txn}</b></div> : null}
      <div className="doc-kv"><span>Statut</span><b>{paid ? 'Payé' : 'En attente de paiement'}</b></div>
      {isTicket ? null : b.tk ? <div className="doc-kv"><span>N° ticket</span><b>{docNo(db.settings.tkPre, b.tkYear || db.settings.year, b.tk)}</b></div> : null}

      {(co.rib1 || co.rib2 || co.rib3) ? (
        <>
          <div className="doc-sec">COORDONNÉES BANCAIRES</div>
          {co.rib1 ? <div className="doc-kv"><span>RIB N°1 (IBAN Gasy)</span><b>{co.rib1}</b></div> : null}
          {co.rib2 ? <div className="doc-kv"><span>RIB N°2 (IBAN Vazaha)</span><b>{co.rib2}</b></div> : null}
          {co.rib3 ? <div className="doc-kv"><span>RIB N°3</span><b>{co.rib3}</b></div> : null}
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
