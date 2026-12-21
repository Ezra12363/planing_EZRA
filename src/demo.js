// Données de démonstration : clients, produits classés, stock et ventes comptoir (ajoutées une seule fois)
import { lineFields, addDays, COUNTER_ID } from './data'

const PRODS = [
  ['BIÈRE', 'BIÈRE BOUTEILLE', 'THB GM|9000,Fresh|9000,Carlsberg|23000,Corona|23000,Edelweiss|23000,Leffe|27000,Pietra|27000,Hoegaarden|19000,Grimbergen|19000'],
  ['BIÈRE', 'BIÈRE PRESSION', 'THB pression 25 cl|6000,THB pression 50 cl|11000,Kronenbourg 1664|23000'],
  ['COCKTAILS', 'COCKTAILS ALCOOLS', 'Mojito|18000,Piña colada|20000,Punch coco|15000,Caïpirinha|18000'],
  ['COCKTAILS', 'COCKTAILS SOFT', 'Virgin mojito|12000,Cocktail de fruits|10000,Citronnade|8000'],
  ['VIANDES', 'ZÉBU', 'Filet de zébu|35000,Brochettes de zébu|22000'],
  ['VIANDES', 'PORC', 'Côte de porc|25000,Ravitoto au porc|20000'],
  ['VIANDES', 'POULET', 'Poulet rôti|24000,Poulet au coco|26000'],
  ['VIANDES', 'CANARD', 'Magret de canard|38000,Canard à la vanille|36000'],
  ['VIANDES', 'MOUTON', 'Gigot de mouton|34000'],
  ['POISSONS', 'POISSON LAC', 'Tilapia grillé|22000,Carpe frite|20000'],
  ['POISSONS', 'POISSON MER', 'Capitaine grillé|32000,Thon mi-cuit|34000,Crevettes sautées|36000']
]
const TINT = { 'BIÈRE': '#B58A2A', COCKTAILS: '#8A4FA0', VIANDES: '#C9524A', POISSONS: '#2A8C99' }
const FIRST = ['Hery', 'Lalaina', 'Fanja', 'Tojo', 'Miora', 'Njaka', 'Sitraka', 'Voahirana', 'Claire', 'Paul']
const LAST = ['Rakoto', 'Rabe', 'Andrianina', 'Randria', 'Razafy', 'Rasolofo', 'Martin', 'Durand']
const MODES = ['cash', 'mvola', 'orange', 'airtel', 'visa']

export function withDemo(db, today) {
  if (db.demo) return db
  const fam = (db.families.find((f) => /bar|bout|boisson|resto/i.test(f.code + f.label)) || db.families[0]).code
  const prods = []
  PRODS.forEach(([cat, sub, txt]) => txt.split(',').forEach((s) => {
    const [label, price] = s.split('|'), n = prods.length + 1
    prods.push({ id: 'dp' + n, code: 'D' + String(n).padStart(3, '0'), label, fam, unit: 'U', prices: db.levels.map(() => +price), cat, sub, color: TINT[cat], alert: 5 })
  }))
  const clients = Array.from({ length: 80 }, (_, i) => ({
    id: 'dc' + i, name: LAST[i % 8] + ' ' + FIRST[(i * 3 + (i >> 3)) % 10], fl: i % 8 > 5 ? 'FR' : 'MG',
    tel: '034 ' + String(10 + (i * 37) % 90) + ' ' + String(100 + (i * 113) % 900) + ' ' + String(10 + (i * 29) % 90),
    visits: 1 + (i * 7) % 30, ca: ((i * 137) % 400) * 10000, fav: MODES[i % 5]
  }))
  const next = { ...db, demo: true, catalog: [...db.catalog, ...prods], clients: [...db.clients, ...clients] }
  let tk = (db.counters && db.counters.tk) || 0
  const qv = {}
  const sales = Array.from({ length: 240 }, (_, i) => {
    const date = addDays(today, -29 + Math.floor(i / 8))
    const lines = [0, 1, 2].slice(0, 1 + i % 3).map((j) => {
      const p = prods[(i * 7 + j * 11) % prods.length], qty = 1 + (i + j) % 3
      qv[p.id] = (qv[p.id] || 0) + qty
      return { ...lineFields(p, 0, next), lvl: 0, qty, disc: 0 }
    })
    return { id: 'ds' + i, counter: true, date, sm: 600 + (i % 8) * 75, dm: 0, th: '', cl: i % 4 ? clients[(i * 13) % 80].id : COUNTER_ID, q: '', km: '', st: 'pay', pay: MODES[(i * 3) % 5], payNo: '', txn: '', tk: ++tk, tkYear: +date.slice(0, 4), fct: null, fctYear: null, fctAt: '', mode: db.settings.defMode, lines }
  })
  prods.forEach((p, i) => { p.stockIn = (qv[p.id] || 0) + (i % 7 === 0 ? 3 : 15 + (i * 9) % 60) })
  return { ...next, sales: [...(db.sales || []), ...sales], counters: { ...db.counters, tk } }
}
