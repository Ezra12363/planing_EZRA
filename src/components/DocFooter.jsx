// Bas de page commun au ticket (note), à la facture et au devis : imprimé après le total et les paiements
import React from 'react'
import { ibanClean, ibanFormat } from '../iban'
import signDef from '../assets/signature.png'

// « MG » ou « FR » seuls = IBAN non saisi
const ibans = (co) => [co.rib1, co.rib2, co.rib3].filter((v) => ibanClean(v).length > 4)

// kind « ticket » (note) : ni IBAN ni zone de signature
export function DocFooter({ settings, kind }) {
  const isTicket = kind === 'ticket'
  const co = settings.company
  const sign = co.sign ?? signDef   // sonia + tampon : absent = image par défaut, '' = aucune
  const ids = [co.nif && 'NIF : ' + co.nif, co.stat && 'STAT : ' + co.stat, co.rcs && 'RCS : ' + co.rcs].filter(Boolean)
  return (
    <div className="doc-foot">
      <b>{co.name}</b>
      {co.capital ? <div>{co.capital}</div> : null}
      {ids.length > 0 && <div className="df-ids">{ids.join(' – ')}</div>}
      {!isTicket && ibans(co).map((v, i) => <div key={i}>IBAN N°{i + 1} : {ibanFormat(v)}</div>)}
      {!isTicket && <div className="df-sign"><u>Zone de Signature</u>{sign && <img src={sign} alt="Signature et cachet" style={{ display: 'block', width: 180, maxWidth: '90%', height: 'auto', margin: '4px auto 0' }} />}</div>}
      {settings.msg ? <div className="df-msg">{settings.msg}</div> : null}
      <div className="df-thanks">Merci de Votre Visite – Misaotra Tompoko – Thank You for Your Visit.</div>
    </div>
  )
}

// N° de page imprimé dans la marge basse de chaque feuille
export const pageRule = (size, side, bottom) =>
  '@page{size:' + size + ';margin:' + side + ' ' + side + ' ' + bottom + ';@bottom-center{content:"Page " counter(page) " / " counter(pages);font:9px Arial,Helvetica,sans-serif;color:#000}}'
