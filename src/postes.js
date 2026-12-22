// Établissements, postes et utilisateurs de démonstration du menu de démarrage
export const ETABS = { spa: 'SPA', hotel: 'HOTEL', hr: 'HOTEL RESTAURANT', hotelspa: 'HOTEL + SPA', hrs: 'HOTEL RESTAURANT + SPA' }
export const POSTES = { resp: 'Responsables', recep: 'Réceptionnistes', mass: 'Masseurs / Masseuses', coif: 'Coiffeurs / Coiffeuses', serv: 'Serveurs', stag: 'Stagiaires', menage: 'Agents de surface', zebu: 'ZEBUTECH' }
export const MENU = {
  spa: ['resp', 'mass', 'coif', 'zebu'],
  hotel: ['resp', 'recep', 'stag', 'menage', 'zebu'],
  hr: ['resp', 'recep', 'serv', 'stag', 'menage', 'zebu'],
  hotelspa: ['resp', 'recep', 'mass', 'coif', 'stag', 'menage', 'zebu'],
  hrs: ['resp', 'recep', 'mass', 'coif', 'serv', 'stag', 'menage', 'zebu']
}
export const posteOf = (u) => u.poste || ({ sup: 'zebu', resp: 'resp', stag: 'stag' })[u.role] || 'recep'
export const STAFF = [['m1', 'Voahangy', 'F', 'mass', '600101'], ['m2', 'Tahina', 'H', 'mass', '600102'], ['c1', 'Nirina', 'F', 'coif', '600201'], ['s1', 'Mamy', 'H', 'serv', '600301'], ['f1', 'Lalao', 'F', 'menage', '600401']]
  .map(([id, name, sex, poste, code]) => ({ id, name, sex, poste, code, role: 'emp' }))
export const getEtab = () => { try { return MENU[localStorage.getItem('zt-etab')] ? localStorage.getItem('zt-etab') : 'hrs' } catch { return 'hrs' } }
