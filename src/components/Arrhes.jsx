// Demande d'arrhes : 30, 50 ou 70 % du total TTC (devis, note et facture)
import React from 'react'
import { ar } from '../data'
import { noZero } from '../currency'

export const ARR_PCTS = [30, 50, 70]

export function ArrhesPick({ value, onChange }) {
  return (
    <div className="no-print arr-pick">
      <span>Demande d’arrhes :</span>
      {[0, ...ARR_PCTS].map((p) => (
        <button type="button" key={p} className={'btn' + (value === p ? ' pr' : '')} aria-pressed={value === p} onClick={() => onChange(p)}>{p ? p + ' %' : 'Aucune'}</button>
      ))}
    </div>
  )
}

// total : total TTC (MGA) · verse : arrhes déjà encaissées (MGA)
export function ArrhesDemand({ pct, total, verse = 0, unit = '' }) {
  if (!pct || !(total > 0)) return null
  const due = Math.round((total * pct) / 100)
  const txt = (v) => noZero(ar(v)) + (unit ? '\u00a0' + unit : '')
  return (
    <div className="arr-dem">
      <div><span>DEMANDE D’ARRHES {pct} %</span><b>{txt(due)}</b></div>
      {verse > 0 && <div><span>Arrhes restant à verser</span><b>{txt(Math.max(0, due - verse))}</b></div>}
    </div>
  )
}
