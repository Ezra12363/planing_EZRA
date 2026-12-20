// Préparation des produits à la vente : codes MC / famille / TVA + plusieurs niveaux de prix
import { backdrop } from './backdrop'
import MoneyInput from './MoneyInput'
const Ico = ({ d }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">{d}</svg>
)

export default function CatalogModal({ db, setDb, onClose }) {
  const setCat = (fn) => setDb((p) => ({ ...p, catalog: fn(p.catalog) }))
  const patch = (id, o) => setCat((c) => c.map((x) => (x.id === id ? { ...x, ...o } : x)))
  const setPrice = (id, k, v) => setCat((c) => c.map((x) => (x.id === id ? { ...x, prices: x.prices.map((n, j) => (j === k ? v : n)) } : x)))
  const add = () =>
    setCat((c) => [
      ...c,
      { id: 'p' + Date.now().toString(36), code: 'NEW-' + (c.length + 1), label: 'Nouveau produit', mc: '707100', fam: 'PRD', tva: db.tva[0].code, unit: 'u', prices: db.levels.map(() => 0) }
    ])
  const del = (id) => setCat((c) => c.filter((x) => x.id !== id))
  const setLevel = (k, v) => setDb((p) => ({ ...p, levels: p.levels.map((n, j) => (j === k ? v : n)) }))
  const addLevel = () =>
    setDb((p) => ({ ...p, levels: [...p.levels, 'Niveau ' + (p.levels.length + 1)], catalog: p.catalog.map((x) => ({ ...x, prices: [...x.prices, x.prices[0] || 0] })) }))
  const setTva = (i, o) => setDb((p) => ({ ...p, tva: p.tva.map((x, j) => (j === i ? { ...x, ...o } : x)) }))
  const addTva = () => setDb((p) => ({ ...p, tva: [...p.tva, { code: 'T' + String(p.tva.length + 1).padStart(2, '0'), rate: 0, label: 'Nouveau taux' }] }))

  const mcs = [...new Set(db.catalog.map((x) => x.mc))]
  const fams = [...new Set(db.catalog.map((x) => x.fam))]

  return (
    <div className="mback" {...backdrop(() => onClose())}>
      <div className="modal wide" role="dialog" aria-label="Préparation des produits à la vente">
        <div className="mh">
          <h2>Préparation des produits à la vente<small>Les modifications sont enregistrées automatiquement. Les factures déjà créées gardent leurs anciens prix.</small></h2>
          <button className="btn pr" onClick={onClose}>Terminer</button>
        </div>
        <div className="mb">
          <section className="msec">
            <h3>Niveaux de prix</h3>
            <div className="lvrow">
              {db.levels.map((n, k) => (
                <Fld key={k} label={'Niveau ' + (k + 1)}><input value={n} onChange={(e) => setLevel(k, e.target.value)} /></Fld>
              ))}
              <button className="btn" onClick={addLevel}>+ Niveau</button>
            </div>
          </section>

          <section className="msec">
            <h3>Codes TVA</h3>
            <div className="tvarow">
              {db.tva.map((x, i) => (
                <div className="tvaitem" key={i}>
                  <input value={x.code} onChange={(e) => setTva(i, { code: e.target.value })} aria-label="Code TVA" style={{ width: 70 }} />
                  <input type="number" min="0" step="0.5" value={x.rate} onChange={(e) => setTva(i, { rate: +e.target.value || 0 })} aria-label="Taux" style={{ width: 70, textAlign: 'right' }} /> %
                  <input value={x.label} onChange={(e) => setTva(i, { label: e.target.value })} aria-label="Libellé" style={{ flex: 1, minWidth: 120 }} />
                </div>
              ))}
              <button className="btn" onClick={addTva}>+ Code TVA</button>
            </div>
          </section>

          <section className="msec">
            <h3>Produits et services</h3>
            <div className="tscroll">
              <table className="lt">
                <thead>
                  <tr>
                    <th>Code</th><th style={{ minWidth: 180 }}>Désignation</th><th>Code MC</th><th>Code famille</th><th>Code TVA</th><th>Unité</th>
                    {db.levels.map((n, k) => <th key={k} className="r">Prix {k + 1}<small>{n}</small></th>)}<th />
                  </tr>
                </thead>
                <tbody>
                  {db.catalog.map((p) => (
                    <tr key={p.id}>
                      <td><input value={p.code} onChange={(e) => patch(p.id, { code: e.target.value })} style={{ width: 92 }} /></td>
                      <td><input value={p.label} onChange={(e) => patch(p.id, { label: e.target.value })} style={{ width: '100%' }} /></td>
                      <td><input list="mcs" value={p.mc} onChange={(e) => patch(p.id, { mc: e.target.value })} style={{ width: 96 }} /></td>
                      <td><input list="fams" value={p.fam} onChange={(e) => patch(p.id, { fam: e.target.value })} style={{ width: 66 }} /></td>
                      <td>
                        <select value={p.tva} onChange={(e) => patch(p.id, { tva: e.target.value })}>
                          {db.tva.map((x) => <option key={x.code} value={x.code}>{x.code}</option>)}
                        </select>
                      </td>
                      <td>
                        <select value={p.unit} onChange={(e) => patch(p.id, { unit: e.target.value })}>
                          <option value="h">heure</option><option value="u">unité</option>
                        </select>
                      </td>
                      {p.prices.map((v, k) => (
                        <td key={k} className="r"><MoneyInput value={v} onChange={(x) => setPrice(p.id, k, x)} style={{ width: 104, textAlign: 'right' }} /></td>
                      ))}
                      <td><button className="ibtn danger sm" aria-label="Supprimer le produit" onClick={() => del(p.id)}><Ico d={<path d="M6 6l12 12M18 6L6 18" />} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn" style={{ marginTop: 8 }} onClick={add}>+ Ajouter un produit</button>
            <datalist id="mcs">{mcs.map((x) => <option key={x} value={x} />)}</datalist>
            <datalist id="fams">{fams.map((x) => <option key={x} value={x} />)}</datalist>
          </section>
          <p className="note">Prix saisis TTC, dans la devise choisie en haut de l'écran. Code MC = code Main Courante ou Comptable. Un prix « heure » est multiplié par la durée de la réservation.</p>
        </div>
      </div>
    </div>
  )
}

function Fld({ label, children }) {
  return <div className="fld"><label>{label}</label>{children}</div>
}
