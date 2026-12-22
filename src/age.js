// Âge (années révolues) calculé à partir de la date de naissance « AAAA-MM-JJ »
export const ageOf = (dob) => {
  if (!dob) return null
  const [y, m, d] = dob.split('-').map(Number), now = new Date()
  const n = now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0)
  return n >= 0 && n < 130 ? n : null
}
// remet à jour l'âge de chaque fiche qui a une date de naissance
export const withAges = (list) => (list || []).map((x) => (ageOf(x.dob) == null ? x : { ...x, age: ageOf(x.dob) }))
