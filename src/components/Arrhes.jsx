// Demande d'arrhes : les pourcentages (paramétrables dans Réglages) sur une même ligne, sur le TTC
import React from 'react'
import { ar } from '../data'
import { noZero } from '../currency'

export const arrPcts = (s) => {
  const l = String(s?.arrPcts || '').split(/[^\d]+/).map(Number).filter((n) => n > 0 && n <= 100)
  return l.length ? l : [30, 50, 70]
}

export function ArrhesDemand({ settings, total, unit = '' }) {
  if (!(total > 0)) return null
  return (
    <div className="arr-dem">
      <span>Demande d’arrhes pour confirmer votre réservation</span>
      <div>{arrPcts(settings).map((p) => <b key={p}>{p} % : {noZero(ar(Math.round((total * p) / 100)))}{unit && '\u00a0' + unit}</b>)}</div>
    </div>
  )
}
