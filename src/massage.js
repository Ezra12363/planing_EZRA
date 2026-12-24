// Types de massage : données initiales et synchronisation avec les spécialités et le catalogue
export const ICONS = ['💆', '🌿', '💪', '🔥', '🧘', '🏃', '🦶', '👐', '🪷', '🇲🇬', '🤰', '🕯️']
const px = (s) => 'https://www.pexels.com/' + s + '/'
const un = (s) => 'https://unsplash.com/s/photos/' + s
// nom, description, durée min, max, prix min, prix recommandé, catégorie, icône, lien
const RAW = [
  ['Massage Relaxant', 'Massage doux destiné à réduire le stress et favoriser la relaxation générale.', 30, 90, 20000, 40000, 'Relaxation', '🌿', px('photo/a-person-getting-a-massage-8312863')],
  ['Massage Californien', 'Massage fluide et enveloppant favorisant la détente du corps et de l’esprit.', 45, 90, 30000, 50000, 'Relaxation', '💆', px('photo/massage-session-3865799')],
  ['Massage Suédois', 'Massage dynamique utilisant différentes techniques pour détendre les muscles et améliorer la circulation.', 45, 90, 30000, 55000, 'Thérapeutique', '💪', px('search/swedish%20massage')],
  ['Massage aux Pierres Chaudes', 'Massage réalisé avec des pierres chaudes pour procurer une profonde sensation de détente.', 60, 120, 45000, 70000, 'Relaxation', '🔥', un('hot-stone-massage')],
  ['Massage du Dos', 'Massage ciblé sur le dos, les épaules et la nuque pour soulager les tensions musculaires.', 30, 60, 20000, 35000, 'Thérapeutique', '🧘', px('photo/a-woman-having-a-massage-5888099')],
  ['Massage Sportif', 'Massage destiné aux personnes pratiquant une activité physique afin de détendre les muscles sollicités.', 45, 90, 30000, 55000, 'Sportif', '🏃', px('search/sports%20massage')],
  ['Réflexologie Plantaire', 'Massage et stimulation des pieds favorisant la relaxation et le bien-être général.', 30, 60, 20000, 35000, 'Réflexologie', '🦶', px('search/foot%20reflexology')],
  ['Shiatsu', 'Technique de pression exercée avec les doigts et les paumes sur différentes zones du corps.', 45, 90, 30000, 50000, 'Thérapeutique', '👐', px('search/shiatsu%20massage')],
  ['Massage Ayurvédique', 'Massage inspiré des traditions ayurvédiques utilisant des mouvements adaptés pour favoriser détente et équilibre.', 60, 120, 40000, 65000, 'Bien-être', '🪷', px('search/ayurvedic%20massage')],
  ['Massage Traditionnel Malgache', 'Massage inspiré des pratiques traditionnelles malgaches, adapté à la relaxation et au bien-être.', 45, 90, 25000, 45000, 'Traditionnel', '🇲🇬', un('massage')]
]
const TYPES0 = RAW.map(([name, desc, dmin, dmax, pmin, prec, cat, icon, url], i) =>
  ({ id: 'mt' + (i + 1), name, desc, dmin, dmax, pmin, prec, cat, order: i + 1, icon, url, img: url, active: true }))

// images de démonstration : illustrations intégrées (aucune connexion nécessaire)
const TINT = ['#2f7d5b', '#8a5a9e', '#2d6c9f', '#b5562f', '#6b7a2a', '#c23b4e', '#1f7f86', '#7a5c46', '#a8497a', '#3d5a80']
export const demoArt = (t, i = 0) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360"><rect width="600" height="360" fill="${TINT[i % 10]}"/><circle cx="300" cy="180" r="120" fill="#fff" opacity=".18"/><text x="300" y="220" font-size="110" text-anchor="middle">${t.icon}</text></svg>`)
// photos Pexels citées dans le PDF
const PHOTO = { mt1: 8312863, mt2: 3865799, mt5: 5888099 }
const isPage = (s) => !s || /(www\.pexels\.com|unsplash\.com)\//.test(s)
const withArt = (t, i) => ({
  ...t,
  url: isPage(t.url) ? demoArt(t, i) : t.url,
  img: isPage(t.img) ? (PHOTO[t.id] ? `https://images.pexels.com/photos/${PHOTO[t.id]}/pexels-photo-${PHOTO[t.id]}.jpeg?auto=compress&cs=tinysrgb&w=600` : demoArt(t, i)) : t.img
})

// anciens libellés -> nouveaux noms
const OLD = { 'Relaxant': 0, 'Californien': 1, 'Massage Californien': 1, 'Suédois': 2, 'Pierres chaudes': 3, 'Sportif': 5, 'Réflexologie': 6 }
const low = (s) => String(s).trim().toLowerCase()

// ajoute au catalogue (réservations) les types actifs et garde les noms identiques
export function syncCatalog(db) {
  const catalog = [...db.catalog]
  for (const t of db.mtypes) {
    let i = catalog.findIndex((p) => p.tid === t.id)
    if (i < 0) i = catalog.findIndex((p) => !p.tid && p.kind !== 'pack' && (low(p.label) === low(t.name) || TYPES0[OLD[p.label]]?.id === t.id))
    if (i >= 0) catalog[i] = { ...catalog[i], tid: t.id, label: t.name }
    else if (t.active) catalog.push({ id: 'p-' + t.id, tid: t.id, code: 'SRV-' + t.id.toUpperCase(), label: t.name, fam: 'MASSAGE', unit: 'h', prices: (db.levels || [0, 0, 0]).map(() => t.prec) })
  }
  return { ...db, catalog }
}

export function withTypes(db) {
  if (db.mtypes) return syncCatalog({ ...db, mtypes: db.mtypes.map(withArt) })
  const th = db.th.map((x) => ({ ...x, spec: [...new Set((x.spec || []).map((s) => TYPES0[OLD[s]]?.name || s))] }))
  return syncCatalog({ ...db, th, mtypes: TYPES0.map(withArt) })
}
