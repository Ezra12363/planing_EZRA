// N° des devis, des arrhes et des acomptes : six séries indépendantes et continues (seule l'année change)
export const SERIES = [
  ['dh', 'dhPre', 'DH', 'devis hôtel'], ['dr', 'drPre', 'DR', 'devis resto'], ['ds', 'dsPre', 'DS', 'devis SPA'],
  ['dl', 'dlPre', 'DL', 'devis location de salle'], ['arrh', 'arrhPre', 'ARRH', 'arrhes'], ['ac', 'acPre', 'AC', 'acompte'],
]
export const DEVIS_SERIES = { Chambre: 'dh', Table: 'dr', SPA: 'ds', Salle: 'dl', Terrain: 'dl' }
export const serieNo = (settings, key, n) => {
  const [, pre, def] = SERIES.find((s) => s[0] === key)
  return (settings[pre] || def) + ' – ' + settings.year + '/' + String(n).padStart(7, '0')
}
export const newPayId = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

// Attribue un N° à chaque versement ENREGISTRÉ qui n'en a pas encore (aucun numéro perdu si on annule la saisie).
// payNos garde la correspondance id → N° : un même versement copié (check-in) garde le même numéro.
// Renvoie le MÊME objet si rien ne change.
export function numberPayments(db) {
  const counters = { ...db.counters }, payNos = { ...(db.payNos || {}) }
  let changed = false
  const list = (l, key) => {
    if (!l || l.every((x) => x.no || !(+x.a > 0))) return l
    changed = true
    return l.map((x) => {
      if (x.no || !(+x.a > 0)) return x
      const id = x.id || newPayId()
      if (!payNos[id]) { counters[key] = (counters[key] || 0) + 1; payNos[id] = serieNo(db.settings, key, counters[key]) }
      return { ...x, id, no: payNos[id] }
    })
  }
  const each = (arr, fields) => arr && arr.map((b) => {
    let out = b
    for (const [f, key] of fields) { const v = list(b[f], key); if (v !== b[f]) out = { ...out, [f]: v } }
    return out
  })
  const T = [['acomptes', 'ac'], ['arrhes', 'arrh']]
  const bks = each(db.bks, T), sales = each(db.sales, T)
  const pms = db.pms && { ...db.pms, resas: each(db.pms.resas, [['arr', 'arrh']]), slots: each(db.pms.slots, [['arr', 'arrh']]) }
  return changed ? { ...db, bks, sales, pms, counters, payNos } : db
}
