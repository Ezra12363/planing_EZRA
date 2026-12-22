// Données de démonstration (fictives) : ne remplit que les champs encore vides
const Q = ['Analakely', 'Ankorondrano', 'Ivandry', 'Isoraka', 'Ambatobe', 'Behoririka']
const FIRST = ['Hery', 'Voahirana', 'Tiana', 'Mamy', 'Lalaina', 'Fara']
const LAST = ['Rakoto', 'Rabe', 'Randria', 'Rasoa', 'Andrianina', 'Razafy']
const put = (x, d) => { const o = { ...x }; for (const k in d) if (o[k] == null || o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) o[k] = d[k]; return o }
const n2 = (n) => String(n).padStart(2, '0')

function common(x, i, sex) {
  const age = x.age || 24 + (i * 7) % 25
  return {
    sex: sex || (i % 2 ? 'H' : 'F'), fl: 'MG', age,
    dob: (2026 - age) + '-' + n2(1 + (i * 5) % 11) + '-' + n2(1 + (i * 11) % 27),
    tel: '034 ' + n2(10 + i % 89) + ' ' + String(100 + (i * 37) % 900) + ' ' + n2(10 + (i * 13) % 89),
    address: 'Lot ' + (10 + i) + ' ' + Q[i % 6] + ', Antananarivo', cin: 'DEMO-' + String(100000 + i)
  }
}
function names(x, i, isT) {
  if (x.first || x.last) return { first: FIRST[i % 6], last: LAST[(i + 2) % 6] }
  const p = String(x.name || '').split(' ')
  if (isT || p.length < 2) return { first: p[0], last: LAST[i % 6] }
  return { first: p[p.length - 1], last: p.slice(0, -1).join(' ') }
}
const mail = (x, i) => (x.first + '.' + i).toLowerCase().normalize('NFD').replace(/[^a-z0-9.]/g, '') + '@example.com'
const fill = (x, i, isT, extra, sex) => { const y = put(x, { ...names(x, i, isT), ...common(x, i, sex) }); return put(y, { email: mail(y, i), ...extra }) }

export const fillDb = (db) => ({
  ...db, filled: 1,
  clients: db.clients.map((c, i) => (c.id === 'cd' ? c : fill(c, i, false, { notes: 'Préfère une pression moyenne.', code: String(700000 + i) }))),
  th: db.th.map((t, i) => fill(t, i, true, { bio: 'Thérapeute spécialisé(e) en ' + (t.spec || ['massage'])[0] + '.', exp: 2 + i % 9, radius: 5 + i % 10, price: 100000, commission: 10, verif: 'approved', zone: Q[i % 6], code: String(800000 + i) }, 'F'))
})
export const fillUsers = (users) => users.map((u, i) => fill(u, i + 1, true, {}, u.sex))
