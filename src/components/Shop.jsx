// Menu « Articles » : Vente (catégorie → sous-catégorie → produit), Produits (image / couleur, stock), Catégories.
// Les catégories servent à retrouver les produits : elles ne figurent pas sur la facture.
import { useEffect, useState } from 'react'
import { ar, newId, lineFields, mgNow, COUNTER_ID, totals, sumA } from '../data'
import { AskTicket, DayTickets, TicketPanel } from './TicketPanel'
import { autoIcon } from '../icons'

const sub = (n) => ({ id: n, name: n })
const cat = (name, color, subs) => ({ id: name, name, color, img: '', subs: subs.map(sub) })
const CATS0 = [
  cat('BIÈRE', '#B58A2A', ['BIÈRE BOUTEILLE', 'BIÈRE PRESSION']),
  cat('COCKTAILS', '#8A4FA0', ['COCKTAILS ALCOOLS', 'COCKTAILS SOFT']),
  cat('VIANDES', '#C9524A', ['ZÉBU', 'PORC', 'POULET', 'CANARD', 'MOUTON']),
  cat('POISSONS', '#2A8C99', ['POISSON LAC', 'POISSON MER'])
]
const COLORS = ['#247447', '#1B4A37', '#2A8C99', '#3F6FB0', '#8A4FA0', '#C9524A', '#D9772B', '#B58A2A', '#55655D']

// Qv = quantités vendues (séances + ventes comptoir), composants des packs compris
function sold(db) {
  const q = {}
  const add = (id, n) => { q[id] = (q[id] || 0) + n }
  ;[...db.bks, ...(db.sales || [])].forEach((b) => b.lines.forEach((l) => {
    add(l.pid, +l.qty || 0)
    const p = db.catalog.find((x) => x.id === l.pid)
    if (p && p.kind === 'pack') (p.items || []).forEach((i) => add(i.pid, (+l.qty || 0) * (+i.qty || 1)))
  }))
  return q
}
function beep() {
  try {
    const a = new AudioContext()
    ;[0, 0.18].forEach((t) => {
      const o = a.createOscillator(), g = a.createGain()
      o.frequency.value = 880; g.gain.value = 0.15
      o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.1)
    })
    setTimeout(() => a.close(), 600)
  } catch { /* son indisponible */ }
}
// image réduite à 240 px pour tenir dans le stockage du navigateur
function readImg(file, done) {
  if (!file) return
  const img = new Image(), url = URL.createObjectURL(file)
  img.onload = () => {
    const k = Math.min(1, 240 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    done(c.toDataURL('image/webp', 0.8)); URL.revokeObjectURL(url)
  }
  img.src = url
}
// image choisie par l'utilisateur, sinon illustration automatique sur la couleur
function Pic({ v }) {
  if (v.img) return <img src={v.img} alt="" />
  const i = autoIcon(v.label || v.name, v.sub, v.cat, v.fam)
  return i ? <img className="auto" src={i} alt="" /> : null
}
function Visual({ v, onChange }) {
  return (
    <div className="vis">
      <span className="thumb" style={{ background: v.img ? '#fff' : v.color || '#247447' }}><Pic v={v} /></span>
      {COLORS.map((c) => <button key={c} type="button" className={'sw' + (!v.img && v.color === c ? ' on' : '')} style={{ background: c }} aria-label={'Couleur ' + c} onClick={() => onChange({ color: c, img: '' })} />)}
      <label className="btn">Image<input type="file" accept="image/*" hidden onChange={(e) => { readImg(e.target.files[0], (img) => onChange({ img })); e.target.value = '' }} /></label>
    </div>
  )
}
const Tile = ({ v, note, onClick }) => (
  <button type="button" className="tile" style={{ background: v.color || '#247447' }} onClick={onClick}>
    <Pic v={v} /><span><b>{v.name}</b><small>{note}</small></span>
  </button>
)

export default function Shop({ page, db, setDb, canEdit, canSell, newSale, onOpen, onAddClient, say, q = '' }) {
  const [cid, setCid] = useState(null)
  const [sid, setSid] = useState(null)
  const [tid, setTid] = useState(null)        // ticket affiché
  const [ask, setAsk] = useState(canSell)      // « Voulez-vous créer un ticket ? »
  const [day, setDay] = useState(false)        // liste des tickets du jour
  const [nw, setNw] = useState({ label: '', price: '', fam: '' })
  const cats = db.cats || CATS0
  // une seule fois : retire les anciennes images inadaptées, l'illustration automatique les remplace
  useEffect(() => {
    if (db.imgFix) return
    const bad = ['Massage relaxant', 'Massage thérapeutique', 'BIÈRE', 'COCKTAILS']
    const fix = (x) => (bad.includes(x.label || x.name) ? { ...x, img: '' } : x)
    setDb((p) => ({ ...p, imgFix: 1, catalog: p.catalog.map(fix), ...(p.cats ? { cats: p.cats.map(fix) } : {}) }))
  }, [db.imgFix, setDb])
  const qv = sold(db)
  const setCats = (fn) => setDb((p) => ({ ...p, cats: fn(p.cats || CATS0) }))
  const setCat = (id, o) => setCats((l) => l.map((c) => (c.id === id ? { ...c, ...o } : c)))
  const setProd = (id, o) => setDb((p) => ({ ...p, catalog: p.catalog.map((x) => (x.id === id ? { ...x, ...o } : x)) }))
  const qs = (p) => (p.stockIn == null ? null : p.stockIn - (qv[p.id] || 0))
  const low = (p, n = 0) => qs(p) != null && qs(p) - n <= (p.alert || 0)
  const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const nq = norm(q).trim()
  const hit = (...v) => norm(v.join(' ')).includes(nq)   // filtre de la recherche de l'en-tête
  const catOf = (p) => (cats.some((c) => c.id === p.cat) ? p.cat : '')

  if (page === 'cats') return (
    <main className="shop">
      <h2>Catégories et sous-catégories</h2>
      {cats.map((c, i) => hit(c.name, ...c.subs.map((x) => x.name)) && (
        <section className="card" key={c.id}>
          <div className="row"><b>{String(i + 1).padStart(2, '0')}</b><input aria-label="Nom de la catégorie" value={c.name} onChange={(e) => setCat(c.id, { name: e.target.value })} />
            <button className="btn" disabled={db.catalog.some((p) => p.cat === c.id)} title="Possible si aucun produit n’y est classé" onClick={() => { setCats((l) => l.filter((x) => x.id !== c.id)); say('Catégorie supprimée : ' + c.name) }}>Supprimer</button></div>
          <Visual v={c} onChange={(o) => setCat(c.id, o)} />
          {c.subs.map((s, j) => (
            <div className="row indent" key={s.id}><b>{String(j + 1).padStart(2, '0')}</b><input aria-label="Nom de la sous-catégorie" value={s.name} onChange={(e) => setCat(c.id, { subs: c.subs.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)) })} />
              <button className="btn" disabled={db.catalog.some((p) => p.cat === c.id && p.sub === s.id)} onClick={() => { setCat(c.id, { subs: c.subs.filter((x) => x.id !== s.id) }); say('Sous-catégorie retirée.') }}>Retirer</button></div>
          ))}
          <button className="btn indent" onClick={() => { setCat(c.id, { subs: [...c.subs, { id: newId(), name: '' }] }); say('Sous-catégorie ajoutée.') }}>+ Sous-catégorie</button>
        </section>
      ))}
      <button className="btn blue" onClick={() => { setCats((l) => [...l, { id: newId(), name: '', color: '#247447', img: '', subs: [] }]); say('Catégorie ajoutée.') }}>+ Catégorie</button>
    </main>
  )

  if (page === 'prods') {
    const fam = nw.fam || (db.families[0] || {}).code
    const add = () => {
      if (!nw.label.trim()) return
      const id = newId()
      setDb((p) => ({ ...p, catalog: [...p.catalog, { id, code: id.slice(-6).toUpperCase(), label: nw.label.trim(), fam, unit: 'u', prices: p.levels.map(() => +nw.price || 0) }] }))
      setNw({ label: '', price: '', fam })
      say('Produit ajouté : ' + nw.label.trim())
    }
    return (
      <main className="shop">
        <h2>Produits de vente</h2>
        <div className="card row">
          <input placeholder="Nom du produit" value={nw.label} onChange={(e) => setNw({ ...nw, label: e.target.value })} />
          <input type="number" min="0" placeholder="Prix" value={nw.price} onChange={(e) => setNw({ ...nw, price: e.target.value })} />
          <select aria-label="Famille (comptabilité)" value={fam} onChange={(e) => setNw({ ...nw, fam: e.target.value })}>{db.families.map((f) => <option key={f.code} value={f.code}>{f.label || f.code}</option>)}</select>
          <button className="btn blue" onClick={add}>Ajouter le produit</button>
        </div>
        {db.catalog.filter((p) => hit(p.label, p.code)).map((p) => {
          const c = cats.find((x) => x.id === p.cat)
          return (
            <section className="card" key={p.id}>
              <div className="row">
                <b className="grow">{p.label}</b>
                <label>Catégorie<select value={catOf(p)} onChange={(e) => setProd(p.id, { cat: e.target.value, sub: '' })}><option value="">Aucune</option>{cats.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                <label>Sous-catégorie<select value={p.sub || ''} disabled={!c} onChange={(e) => setProd(p.id, { sub: e.target.value })}><option value="">Aucune</option>{c && c.subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
                <label>Stock (Qs)<input type="number" value={qs(p) ?? ''} placeholder="Non suivi" onChange={(e) => setProd(p.id, { stockIn: e.target.value === '' ? null : +e.target.value + (qv[p.id] || 0) })} /></label>
                <label>Alerte (Qa)<input type="number" min="0" value={p.alert ?? ''} onChange={(e) => setProd(p.id, { alert: +e.target.value })} /></label>
              </div>
              <Visual v={p} onChange={(o) => setProd(p.id, o)} />
            </section>
          )
        })}
      </main>
    )
  }

  const all = cats
  const cur = all.find((c) => c.id === cid)
  // pendant une recherche : tous les produits correspondants, quelle que soit la catégorie
  const list = nq ? db.catalog.filter((p) => hit(p.label, p.code))
    : cur ? db.catalog.filter((p) => catOf(p) === cur.id && (!sid || p.sub === sid)) : db.catalog.filter((p) => !catOf(p))   // sans catégorie : affichés directement
  const today = mgNow().iso
  const todays = (db.sales || []).filter((x) => x.date === today && x.tk)
  const sale = (db.sales || []).find((x) => x.id === tid)
  const putLines = (lines) => setDb((p) => ({ ...p, sales: p.sales.map((x) => (x.id === sale.id ? { ...x, lines } : x)) }))
  const create = (cl, name) => {
    const client = name ? onAddClient({ name, tel: '', fl: db.settings.company.country || 'MG' }) : cl
    setAsk(false)
    // un ticket resté vide est repris : pas de numéro perdu
    const empty = todays.find((x) => !x.lines.length && !x.fct && x.counter && !x.table)
    if (empty) {
      setDb((p) => ({ ...p, sales: p.sales.map((x) => (x.id === empty.id ? { ...x, cl: client || COUNTER_ID } : x)) }))
      return setTid(empty.id)
    }
    const tk = Math.max(db.counters.tk || 0, ...[...db.bks, ...(db.sales || [])].map((b) => +b.tk || 0)) + 1
    const s = { ...newSale(), cl: client || COUNTER_ID, pay: null, st: 'res', tk, tkYear: db.settings.year }
    setDb((p) => ({ ...p, sales: [...(p.sales || []), s], counters: { ...p.counters, tk } }))
    setTid(s.id)
  }
  // un paiement « global » est figé avant d'ajouter des articles : la différence reste due
  const freeze = (x) => (x.pay && !(x.pays || []).length ? { pays: [{ d: x.date, m: x.pay, a: Math.max(0, totals(x.lines).ttc - sumA(x.arrhes) - sumA(x.acomptes)) }], pay: null, st: 'res' } : {})
  const pick = (p) => {
    if (!canSell) return say('Vente réservée aux utilisateurs autorisés.', 'err')
    if (!sale) return setAsk(true)
    if (sale.fct) return say('Ce ticket est déjà facturé : ouvrez un nouveau ticket.', 'err')
    const i = sale.lines.findIndex((l) => l.pid === p.id && l.d === today && !l.disc && !l.lvl)
    const lines = i < 0 ? [...sale.lines, { ...lineFields(p, 0, db), lvl: 0, qty: 1, disc: 0, d: today }] : sale.lines.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l))
    setDb((s) => ({ ...s, sales: s.sales.map((x) => (x.id === sale.id ? { ...x, ...freeze(x), lines } : x)) }))
    if (low(p, 1)) beep()
    say(p.label + ' ajouté au ticket')
  }
  const remove = (i) => putLines(sale.lines.map((l, j) => (j === i ? { ...l, qty: l.qty - 1 } : l)).filter((l) => l.qty > 0))
  return (
    <main className="shop">
      <div className="row">
        <button className="btn" disabled={!cur} onClick={() => { setCid(null); setSid(null) }}>Menu</button>
        <h2 className="grow">{cur ? cur.name : 'Vente'}</h2>
        {canSell && <button type="button" className="btn blue" onClick={() => setAsk(true)}>Nouveau ticket ?</button>}
        <button type="button" className="btn" onClick={() => setDay(true)}>Liste des tickets du jour ({todays.length})</button>
      </div>
      {cur && cur.subs.length > 0 && <div className="row">{[{ id: null, name: 'Tout' }, ...cur.subs].map((s) => <button key={s.id || 'all'} className={'btn' + (sid === s.id ? ' blue' : '')} onClick={() => setSid(s.id)}>{s.name}</button>)}</div>}
      <div className="vente">
        <div className="tiles">
          {!cur && all.filter((c) => hit(c.name)).map((c) => <Tile key={c.id} v={c} note={db.catalog.filter((p) => catOf(p) === c.id).length + ' produits'} onClick={() => { setCid(c.id); setSid(null) }} />)}
          {list.map((p) => (
            <button type="button" key={p.id} className={'prod' + (low(p) ? ' low' : '')} onClick={() => pick(p)}>
              <span className="thumb" style={{ background: p.img ? '#fff' : p.color || '#247447' }}><Pic v={p} /></span>
              <b>{ar(p.prices[0])}</b><span>{p.label}</span>
              {qs(p) != null && <small>Qv {qv[p.id] || 0} · Qs {qs(p)} · Qa {p.alert || 0}</small>}
            </button>
          ))}
          {cur && !nq && !list.length && <p>Aucun produit ici. Classez-en un dans Articles › Produits.</p>}
        </div>
        <TicketPanel db={db} sale={sale} canSell={canSell} onRemove={remove} onOpen={onOpen} />
      </div>
      {ask && <AskTicket db={db} onNo={() => setAsk(false)} onYes={create} />}
      {day && <DayTickets db={db} list={todays} onClose={() => setDay(false)} onPick={(id) => { setTid(id); setDay(false) }} />}
    </main>
  )
}
