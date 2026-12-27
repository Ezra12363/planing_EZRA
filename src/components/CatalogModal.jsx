// Préparation des produits à la vente :
//   CODE DE REGROUPEMENT ← CODE MAIN COURANTE (MC) ← CODE FAMILLE ← PRODUIT DE VENTE SIMPLE / PRODUIT PACK
// L'ordre des lignes de chaque tableau = « N° ORDRE » (il commande l'ordre d'impression des lignes, MC par MC).
import { useState } from 'react'
import { backdrop } from './backdrop'
import MoneyInput from './MoneyInput'
import { UNITS, unitKey, fmt, packParts } from '../data'

import iconClass from './iconColor'
const Ico = ({ d }) => (
  <svg className={iconClass(d)} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">{d}</svg>
)
const X = <Ico d={<path d="M6 6l12 12M18 6L6 18" />} />
const UP = <Ico d={<path d="M6 15l6-6 6 6" />} />
const DOWN = <Ico d={<path d="M6 9l6 6 6-6" />} />
const up = (s) => String(s).toUpperCase()
const swap = (arr, i, j) => { if (j < 0 || j >= arr.length) return arr; const a = arr.slice(); [a[i], a[j]] = [a[j], a[i]]; return a }

function Fld({ label, children }) {
  return <div className="fld"><label>{label}</label>{children}</div>
}
// colonne « N° ORDRE » : numéro + monter / descendre
function Ord({ i, n, onMove }) {
  return (
    <td className="ord">
      <b>{String(i + 1).padStart(2, '0')}</b>
      <span>
        <button type="button" className="ibtn sm" aria-label="Monter" disabled={i === 0} onClick={() => onMove(i, i - 1)}>{UP}</button>
        <button type="button" className="ibtn sm" aria-label="Descendre" disabled={i === n - 1} onClick={() => onMove(i, i + 1)}>{DOWN}</button>
      </span>
    </td>
  )
}
function Sec({ title, hint, tag, children, open }) {
  return (
    <details className="msec cat" open={open}>
      <summary><h3><span className={'ctag ' + (tag || '')}>{title}</span></h3>{hint ? <small>{hint}</small> : null}</summary>
      {children}
    </details>
  )
}

export default function CatalogModal({ db, setDb, onClose }) {
  const [msg, setMsg] = useState('')
  const set = (k, fn) => setDb((p) => ({ ...p, [k]: fn(p[k]) }))
  const guard = (used, what) => { if (used) { setMsg('Suppression impossible : ' + what); return false } setMsg(''); return true }

  // ----- regroupements -----
  const setGroup = (i, o) => setDb((p) => {
    const old = p.groups[i].code
    const groups = p.groups.map((x, j) => (j === i ? { ...x, ...o } : x))
    return { ...p, groups, mcs: o.code !== undefined ? p.mcs.map((m) => (m.group === old ? { ...m, group: o.code } : m)) : p.mcs }
  })
  const delGroup = (i) => guard(!db.mcs.some((m) => m.group === db.groups[i].code), 'des codes MC utilisent ce regroupement.') && set('groups', (g) => g.filter((_, j) => j !== i))
  // ----- types de produit -----
  const setType = (i, v) => setDb((p) => {
    const old = p.types[i]
    return { ...p, types: p.types.map((x, j) => (j === i ? v : x)), families: p.families.map((f) => (f.type === old ? { ...f, type: v } : f)) }
  })
  const delType = (i) => guard(!db.families.some((f) => f.type === db.types[i]), 'des familles utilisent ce type.') && set('types', (t) => t.filter((_, j) => j !== i))
  // ----- main courante -----
  const setMc = (i, o) => setDb((p) => {
    const old = p.mcs[i].code
    return { ...p, mcs: p.mcs.map((x, j) => (j === i ? { ...x, ...o } : x)), families: o.code !== undefined ? p.families.map((f) => (f.mc === old ? { ...f, mc: o.code } : f)) : p.families }
  })
  const delMc = (i) => guard(!db.families.some((f) => f.mc === db.mcs[i].code), 'des familles utilisent ce code MC.') && set('mcs', (m) => m.filter((_, j) => j !== i))
  // ----- TVA -----
  const setTva = (i, o) => setDb((p) => {
    const old = p.tva[i].code
    return { ...p, tva: p.tva.map((x, j) => (j === i ? { ...x, ...o } : x)), families: o.code !== undefined ? p.families.map((f) => (f.tva === old ? { ...f, tva: o.code } : f)) : p.families }
  })
  const delTva = (i) => guard(!db.families.some((f) => f.tva === db.tva[i].code), 'des familles utilisent ce code TVA.') && set('tva', (t) => t.filter((_, j) => j !== i))
  // ----- familles -----
  const setFam = (i, o) => setDb((p) => {
    const old = p.families[i].code
    return { ...p, families: p.families.map((x, j) => (j === i ? { ...x, ...o } : x)), catalog: o.code !== undefined ? p.catalog.map((c) => (c.fam === old ? { ...c, fam: o.code } : c)) : p.catalog }
  })
  const delFam = (i) => guard(!db.catalog.some((c) => c.fam === db.families[i].code), 'des produits utilisent cette famille.') && set('families', (f) => f.filter((_, j) => j !== i))
  // ----- produits -----
  const patch = (id, o) => set('catalog', (c) => c.map((x) => (x.id === id ? { ...x, ...o } : x)))
  const setPrice = (id, k, v) => set('catalog', (c) => c.map((x) => (x.id === id ? { ...x, prices: x.prices.map((n, j) => (j === k ? v : n)) } : x)))
  const addProd = () => set('catalog', (c) => [...c, { id: 'p' + Date.now().toString(36), code: 'NEW-' + (c.length + 1), label: 'Nouveau produit', fam: db.families[0] ? db.families[0].code : '', unit: 'u', prices: db.levels.map(() => 0) }])
  const delProd = (id) => guard(!db.catalog.some((k) => k.kind === 'pack' && k.items.some((i) => i.pid === id)), 'ce produit est dans un PACK.') && set('catalog', (c) => c.filter((x) => x.id !== id))
  const addPack = () => set('catalog', (c) => {
    const first = c.find((x) => x.kind !== 'pack')
    return [...c, { id: 'k' + Date.now().toString(36), kind: 'pack', code: 'PACK-' + (c.filter((x) => x.kind === 'pack').length + 1), label: 'Nouveau pack', unit: 'u', mode: 'diff', prices: db.levels.map(() => 0),
      items: first ? [{ pid: first.id, qty: 1, pu: 0, pct: 100 }] : [] }]
  })
  const setItem = (id, i, o) => set('catalog', (c) => c.map((x) => (x.id === id ? { ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...o } : it)) } : x)))
  const addItem = (pk) => set('catalog', (c) => c.map((x) => {
    if (x.id !== pk.id) return x
    const p = c.find((y) => y.kind !== 'pack' && !x.items.some((it) => it.pid === y.id)) || c.find((y) => y.kind !== 'pack')
    return p ? { ...x, items: [...x.items, { pid: p.id, qty: 1, pu: p.prices[0] || 0, pct: 0 }] } : x
  }))
  const delItem = (id, i) => set('catalog', (c) => c.map((x) => (x.id === id ? { ...x, items: x.items.filter((_, j) => j !== i) } : x)))
  const moveItem = (id, i, j) => set('catalog', (c) => c.map((x) => (x.id === id ? { ...x, items: swap(x.items, i, j) } : x)))
  // ----- niveaux de prix -----
  const setLevel = (k, v) => setDb((p) => ({ ...p, levels: p.levels.map((n, j) => (j === k ? v : n)) }))
  const addLevel = () => setDb((p) => ({ ...p, levels: [...p.levels, 'Niveau ' + (p.levels.length + 1)], catalog: p.catalog.map((x) => ({ ...x, prices: [...x.prices, x.prices[0] || 0] })) }))

  const simple = db.catalog.filter((x) => x.kind !== 'pack')
  const packs = db.catalog.filter((x) => x.kind === 'pack')
  const famOf = (c) => db.families.find((f) => f.code === c) || {}
  const N = (v) => (v === '' || v == null ? '' : v)

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal wide" role="dialog" aria-label="Préparation des produits à la vente">
        <div className="mh">
          <h2>Préparation des produits à la vente<small>Les modifications sont enregistrées automatiquement. Les factures déjà créées gardent leurs anciens prix. Codes en MAJUSCULES.</small></h2>
          <button className="btn pr" onClick={onClose}>Terminer</button>
        </div>
        <div className="mb">
          {msg && <div className="err" role="alert">{msg}</div>}

          <Sec title="Code de regroupement" tag="y" hint="SPA, Produits de beauté, Annexe, Hébergement, Boissons… (rajout possible)">
            <div className="tscroll"><table className="lt">
              <thead><tr><th style={{ width: 92 }}>N° ordre</th><th>Code de regroupement (MAJ)</th><th>Libellé regroupement</th><th /></tr></thead>
              <tbody>
                {db.groups.map((g, i) => (
                  <tr key={i}>
                    <Ord i={i} n={db.groups.length} onMove={(a, b) => set('groups', (x) => swap(x, a, b))} />
                    <td><input value={g.code} onChange={(e) => setGroup(i, { code: up(e.target.value) })} /></td>
                    <td><input value={g.label} onChange={(e) => setGroup(i, { label: e.target.value })} /></td>
                    <td><button type="button" className="ibtn danger sm" aria-label="Supprimer" onClick={() => delGroup(i)}>{X}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => set('groups', (g) => [...g, { code: 'NOUVEAU', label: 'Nouveau' }])}>+ Regroupement</button>
          </Sec>

          <Sec title="Code type de produit" tag="m" hint="Liquide, solide, spa, hébergement, divers, taxes… (on peut toujours rajouter)">
            <div className="tscroll"><table className="lt">
              <thead><tr><th style={{ width: 92 }}>N° ordre</th><th>Code type de produit (MAJ)</th><th /></tr></thead>
              <tbody>
                {db.types.map((t, i) => (
                  <tr key={i}>
                    <Ord i={i} n={db.types.length} onMove={(a, b) => set('types', (x) => swap(x, a, b))} />
                    <td><input value={t} onChange={(e) => setType(i, up(e.target.value))} /></td>
                    <td><button type="button" className="ibtn danger sm" aria-label="Supprimer" onClick={() => delType(i)}>{X}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => set('types', (t) => [...t, 'NOUVEAU TYPE'])}>+ Type</button>
          </Sec>

          <Sec title="Code Main Courante (code MC)" tag="g" hint="Détaillé et Simplifié s'impriment dans CET ordre · le libellé est imprimé sur ticket et facture (Simplifié)">
            <div className="tscroll"><table className="lt">
              <thead><tr><th style={{ width: 92 }}>N° ordre</th><th>Code main courante (MAJ)</th><th>Libellé main courante<small>imprimable sur ticket et facture – Simplifié</small></th><th>Code de regroupement (liste)</th><th /></tr></thead>
              <tbody>
                {db.mcs.map((m, i) => (
                  <tr key={i}>
                    <Ord i={i} n={db.mcs.length} onMove={(a, b) => set('mcs', (x) => swap(x, a, b))} />
                    <td><input value={m.code} onChange={(e) => setMc(i, { code: up(e.target.value) })} /></td>
                    <td><input value={m.label} onChange={(e) => setMc(i, { label: e.target.value })} /></td>
                    <td>
                      <select value={m.group} onChange={(e) => setMc(i, { group: e.target.value })}>
                        {!db.groups.some((g) => g.code === m.group) && <option value={m.group}>{m.group}</option>}
                        {db.groups.map((g) => <option key={g.code} value={g.code}>{g.code}</option>)}
                      </select>
                    </td>
                    <td><button type="button" className="ibtn danger sm" aria-label="Supprimer" onClick={() => delMc(i)}>{X}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => set('mcs', (m) => [...m, { code: 'NOUVEAU MC', label: 'Nouveau', group: db.groups[0] ? db.groups[0].code : '' }])}>+ Code MC</button>
          </Sec>

          <Sec title="Code de TVA" tag="m" hint="Libellé modifiable selon le pays">
            <div className="tscroll"><table className="lt">
              <thead><tr><th style={{ width: 92 }}>N° ordre</th><th>Code TVA</th><th className="r">Taux %</th><th>Libellé de TVA (modifiable selon pays)</th><th /></tr></thead>
              <tbody>
                {db.tva.map((x, i) => (
                  <tr key={i}>
                    <Ord i={i} n={db.tva.length} onMove={(a, b) => set('tva', (t) => swap(t, a, b))} />
                    <td><input value={x.code} onChange={(e) => setTva(i, { code: up(e.target.value) })} /></td>
                    <td className="r"><input type="number" min="0" step="0.5" value={x.rate} onChange={(e) => setTva(i, { rate: +e.target.value || 0 })} style={{ width: 80, textAlign: 'right' }} /></td>
                    <td><input value={x.label} onChange={(e) => setTva(i, { label: e.target.value })} /></td>
                    <td><button type="button" className="ibtn danger sm" aria-label="Supprimer" onClick={() => delTva(i)}>{X}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => set('tva', (t) => [...t, { code: 'TVA ' + (t.length + 1), rate: 0, label: '0%' }])}>+ Code TVA</button>
          </Sec>

          <Sec title="Code famille" tag="b" hint="Chaque famille fixe le code MC, la TVA et le type de ses produits">
            <div className="tscroll"><table className="lt">
              <thead><tr><th style={{ width: 92 }}>N° ordre</th><th>Code famille (MAJ)</th><th>Libellé famille</th><th>Code MC (liste)</th><th>Code TVA (liste)</th><th>Code type produit (liste)</th><th /></tr></thead>
              <tbody>
                {db.families.map((f, i) => (
                  <tr key={i}>
                    <Ord i={i} n={db.families.length} onMove={(a, b) => set('families', (x) => swap(x, a, b))} />
                    <td><input value={f.code} onChange={(e) => setFam(i, { code: up(e.target.value) })} /></td>
                    <td><input value={f.label} onChange={(e) => setFam(i, { label: e.target.value })} /></td>
                    <td><select value={f.mc} onChange={(e) => setFam(i, { mc: e.target.value })}>{db.mcs.map((m) => <option key={m.code} value={m.code}>{m.code}</option>)}</select></td>
                    <td><select value={f.tva} onChange={(e) => setFam(i, { tva: e.target.value })}>{db.tva.map((m) => <option key={m.code} value={m.code}>{m.code}</option>)}</select></td>
                    <td><select value={f.type} onChange={(e) => setFam(i, { type: e.target.value })}>{db.types.map((m) => <option key={m} value={m}>{m}</option>)}</select></td>
                    <td><button type="button" className="ibtn danger sm" aria-label="Supprimer" onClick={() => delFam(i)}>{X}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => set('families', (f) => [...f, { code: 'NOUVELLE FAMILLE', label: 'Nouvelle famille', mc: db.mcs[0] ? db.mcs[0].code : '', tva: db.tva[0] ? db.tva[0].code : '', type: db.types[0] || '' }])}>+ Famille</button>
          </Sec>

          <Sec title="Niveaux de prix" tag="" hint="Public · VIP · De gros (rajout possible)">
            <div className="lvrow">
              {db.levels.map((n, k) => (
                <Fld key={k} label={'Niveau ' + (k + 1)}><input value={n} onChange={(e) => setLevel(k, e.target.value)} /></Fld>
              ))}
              <button className="btn" onClick={addLevel}>+ Niveau</button>
            </div>
          </Sec>

          <Sec title="Produit de vente simple" tag="" open hint="Prix saisis TTC. Un prix « heure » est multiplié par la durée de la réservation.">
            <div className="tscroll">
              <table className="lt">
                <thead>
                  <tr>
                    <th>Code vente</th><th style={{ minWidth: 170 }}>Libellé sur vente</th><th>Famille (liste)</th><th>MC · TVA</th><th>Unité ou H</th>
                    {db.levels.map((n, k) => <th key={k} className="r">PU {n}<small>TTC</small></th>)}<th />
                  </tr>
                </thead>
                <tbody>
                  {simple.map((p) => {
                    const f = famOf(p.fam)
                    return (
                      <tr key={p.id}>
                        <td><input value={p.code} onChange={(e) => patch(p.id, { code: up(e.target.value) })} style={{ width: 112 }} /></td>
                        <td><input value={p.label} onChange={(e) => patch(p.id, { label: e.target.value })} style={{ width: '100%' }} /></td>
                        <td>
                          <select value={p.fam} onChange={(e) => patch(p.id, { fam: e.target.value })}>
                            {!db.families.some((x) => x.code === p.fam) && <option value={p.fam}>{p.fam}</option>}
                            {db.families.map((x) => <option key={x.code} value={x.code}>{x.code}</option>)}
                          </select>
                        </td>
                        <td className="mut">{f.mc || '—'}<small>{f.tva || '—'}</small></td>
                        <td>
                          <select aria-label="Unité" value={unitKey(p.unit)} onChange={(e) => patch(p.id, { unit: e.target.value })}>
                            {UNITS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                        </td>
                        {p.prices.map((v, k) => (
                          <td key={k} className="r"><MoneyInput value={v} onChange={(x) => setPrice(p.id, k, x)} style={{ width: 104, textAlign: 'right' }} /></td>
                        ))}
                        <td><button type="button" className="ibtn danger sm" aria-label="Supprimer le produit" onClick={() => delProd(p.id)}>{X}</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <button className="btn" style={{ marginTop: 8 }} onClick={addProd}>+ Ajouter un produit</button>
          </Sec>

          <Sec title="Produit PACK (composé ou menu · forfait tout compris)" tag="y" open hint="Composé de plusieurs produits de vente simple. Seul le PRIX DU PACK est imprimé sur le ticket et la facture, sans le détail.">
            {packs.length === 0 && <p className="note">Aucun pack pour le moment.</p>}
            {packs.map((pk) => {
              const rows = pk.items.map((it) => ({ it, p: db.catalog.find((x) => x.id === it.pid) }))
              const sumPct = pk.items.reduce((a, it) => a + (+it.pct || 0), 0)
              const normal = rows.reduce((a, r) => a + (r.p ? (+r.it.qty || 1) * (r.p.prices[0] || 0) : 0), 0)
              return (
                <div className="pack" key={pk.id}>
                  <div className="pkh">
                    <Fld label="Code vente"><input value={pk.code} onChange={(e) => patch(pk.id, { code: up(e.target.value) })} style={{ width: 120 }} /></Fld>
                    <Fld label="Libellé vente"><input value={pk.label} onChange={(e) => patch(pk.id, { label: e.target.value })} style={{ minWidth: 220 }} /></Fld>
                    <Fld label="Ventilation">
                      <select value={pk.mode} onChange={(e) => patch(pk.id, { mode: e.target.value })}>
                        <option value="diff">Par différence (sur la ligne N°1)</option>
                        <option value="pct">Par % (total = 100 %)</option>
                      </select>
                    </Fld>
                    <button type="button" className="ibtn danger" aria-label="Supprimer le pack" onClick={() => set('catalog', (c) => c.filter((x) => x.id !== pk.id))}>{X}</button>
                  </div>
                  <div className="tscroll">
                    <table className="lt">
                      <thead>
                        <tr>
                          <th style={{ width: 92 }}>N° ordre</th><th style={{ minWidth: 190 }}>Code vente (liste)</th><th>Libellé vente</th><th className="r">Qté</th>
                          <th className="r">{pk.mode === 'pct' ? 'PU par %' : 'PU par #'}</th>
                          {pk.mode === 'pct' && <th className="r">%</th>}
                          <th className="r">PU normal indicatif</th><th />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(({ it, p }, i) => {
                          const parts = packParts(pk, 0, db)
                          const share = parts[i] ? parts[i].w : 0
                          return (
                            <tr key={i}>
                              <Ord i={i} n={rows.length} onMove={(a, b) => moveItem(pk.id, a, b)} />
                              <td>
                                <select value={it.pid} onChange={(e) => setItem(pk.id, i, { pid: e.target.value })}>
                                  {simple.map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}
                                </select>
                              </td>
                              <td>{p ? p.label : '—'}</td>
                              <td className="r"><input type="number" min="0" step="0.25" value={N(it.qty)} onChange={(e) => setItem(pk.id, i, { qty: +e.target.value || 0 })} style={{ width: 60, textAlign: 'right' }} /></td>
                              <td className="r">
                                {pk.mode === 'diff' && i === 0
                                  ? <span className="star" title="Ligne N°1 : prix du pack moins les autres lignes">(*)</span>
                                  : pk.mode === 'diff'
                                    ? <MoneyInput value={it.pu} onChange={(v) => setItem(pk.id, i, { pu: v })} style={{ width: 96, textAlign: 'right' }} />
                                    : <span className="star">(*) {fmt(share)}</span>}
                              </td>
                              {pk.mode === 'pct' && <td className="r"><input type="number" min="0" max="100" step="0.5" value={N(it.pct)} onChange={(e) => setItem(pk.id, i, { pct: +e.target.value || 0 })} style={{ width: 64, textAlign: 'right' }} /> %</td>}
                              <td className="r mut">{p ? fmt(p.prices[0]) : '—'}</td>
                              <td><button type="button" className="ibtn danger sm" aria-label="Retirer la ligne" onClick={() => delItem(pk.id, i)}>{X}</button></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <button className="btn" style={{ margin: '8px 0' }} onClick={() => addItem(pk)}>+ Ligne du pack</button>
                  {pk.mode === 'pct' && sumPct !== 100 && <div className="err" role="alert">Le total des % doit faire 100 % (actuellement {sumPct} %).</div>}
                  <div className="pkp">
                    {db.levels.map((n, k) => {
                      const parts = packParts(pk, k, db)
                      const first = parts[0] ? parts[0].w : 0
                      return (
                        <div key={k} className="pkl">
                          <span>Prix de vente {n}</span>
                          <MoneyInput value={pk.prices[k] || 0} onChange={(v) => set('catalog', (c) => c.map((x) => (x.id === pk.id ? { ...x, prices: x.prices.map((q, j) => (j === k ? v : q)) } : x)))} style={{ width: 120, textAlign: 'right' }} />
                          {pk.mode === 'diff' && <em className={first <= 0 ? 'bad' : ''}>(*) {fmt(first)}</em>}
                          {pk.mode === 'pct' && parts.map((x, n) => <em key={n}>(*) {x.label} : {fmt(x.w)}</em>)}
                        </div>
                      )
                    })}
                  </div>
                  <p className="note">Prix indicatif des produits à l'unité : {fmt(normal)}. Sur le ticket et la facture : « 1 {pk.label} = {fmt(pk.prices[0])} » (public), sans détail.{pk.mode === 'diff' ? ' La différence retombe toujours sur la ligne N°1.' : ''}</p>
                </div>
              )
            })}
            <button className="btn" onClick={addPack}>+ Ajouter un pack</button>
          </Sec>

          <p className="note">Prix saisis TTC, dans la devise choisie en haut de l'écran. Code MC = code Main Courante ou Comptable.</p>
        </div>
      </div>
    </div>
  )
}
