// Remises et tarifs spécifiques du client appliqués aux prestations hôtel ; codes MC et leur ordre
export const MC = ['Forfait ½ ou pension complète', 'Hôtel', 'Chambre directe', 'Chambre demi-pension', 'Chambre on line', 'Chambre day use', 'Supplément chambre', 'Petit-déjeuner', 'Supplément PDJ', 'Supplément ½ pension', 'Restaurant', 'Boissons', 'SPA massage', 'Salle']

export function mcOf(l) {
  if (!l) return ''
  if (l.mc) return l.mc
  if (/petit-d/i.test(l.label)) return 'Petit-déjeuner'
  if (/lit suppl/i.test(l.label)) return 'Supplément chambre'
  if (/repas/i.test(l.label)) return 'Restaurant'
  return 'Hôtel'
}

export function clientLines(lines, { r, room, client, tableOf }) {
  const cat = client?.rem && Object.keys(client.rem).find((k) => k.startsWith('cat:') && k.slice(4) === room.catLabel)
  return lines.map((l) => {
    const night = l.label.startsWith(tableOf(room) + ' · ')
    const mc = night ? (r.h1 != null ? 'Chambre day use' : r.st === 'web' ? 'Chambre on line' : 'Chambre directe') : mcOf(l)
    // tarif spécifique chambre : catégorie + nombre de pax + zone (le prix saisi à la main reste prioritaire)
    const tar = night && r.h1 == null && !r.pu ? client?.tar?.['tch|' + room.catId + '|' + r.pers + '|' + (r.zone || 1)] : undefined
    // remise : saisie sur la réservation, sinon catégorie (chambre), sinon code MC
    const rem = l.disc || (night && cat ? client.rem[cat] : 0) || client?.rem?.['mc:' + mc] || 0
    return { ...l, mc, pu: tar ?? l.pu, disc: rem }
  })
}

// Ventes (comptoir, SPA, restaurant, packs) : applique une fois par ligne la remise du client ; la saisie manuelle reste prioritaire
export function applyOne(b, db) {
  if (!b || b.fct || !b.lines?.length) return b
  const cl = db.clients.find((c) => c.id === b.cl)
  const stay = [...(db.pms?.resas || []), ...(db.pms?.slots || [])].find((r) => r.sale === b.id || (b.stayId && r.id === b.stayId))
  const room = stay && db.pms?.rooms?.find((x) => x.id === stay.room)
  const cat = room && db.pms?.cats?.find((c) => c.id === room.catId)
  let changed = false
  const lines = b.lines.map((l) => {
    if (l.code === 'HTL' || (l.remFor ?? '') === (b.cl || '')) return l   // l'hôtel est déjà calculé par clientLines
    const pack = (db.catalog || []).find((p) => p.id === l.pid && p.kind === 'pack')
    const rem = cl?.rem || {}
    const auto = (pack && rem['pack:' + pack.label]) || (cat && rem['cat:' + cat.label]) || rem['mc:' + ((db.mcs || []).find((m) => m.code === l.mc)?.label || mcOf({ label: l.label }))] || 0
    const manual = l.disc && l.disc !== l.remAuto
    const tar = pack && cat ? cl?.tar?.['tpk|' + cat.id + '|' + (+stay.pers || 1) + '|' + (stay.zone || 1)] : undefined
    const base = l.puBase ?? l.pu
    if (!b.cl && !l.remFor) return l
    changed = true
    return { ...l, remFor: b.cl || '', remAuto: manual ? 0 : auto, disc: manual ? l.disc : auto, puBase: base, pu: tar ?? base }
  })
  return changed ? { ...b, lines } : b
}
export function applyClientRates(db) {
  let changed = false
  const each = (a) => a && a.map((b) => { const n = applyOne(b, db); if (n !== b) changed = true; return n })
  const bks = each(db.bks), sales = each(db.sales)
  return changed ? { ...db, bks, sales } : db
}
