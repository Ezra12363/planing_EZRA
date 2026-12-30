// Remises du client (par code main courante, par catégorie de chambre, par pack) et tarifs spécifiques
import { useState } from 'react'
const MC = ['Forfait ½ ou pension complète', 'Hôtel', 'Chambre directe', 'Chambre demi-pension', 'Chambre on line', 'Chambre day use', 'Supplément chambre', 'Petit-déjeuner', 'Supplément PDJ', 'Supplément ½ pension', 'Restaurant', 'Boissons', 'SPA massage', 'Salle']
const TABS = [['mc', 'Par code main courante', 'Code MC'], ['cat', 'Par catégorie', 'Catégorie de chambre'], ['pack', 'Par pack', 'Pack'], ['tch', 'Tarifs chambre', ''], ['tpk', 'Tarifs pack', '']]
const no = (i) => String(i + 1).padStart(2, '0')

export default function Remise({ db, value, onChange, tarifs, onTarifs }) {
  const [t, setT] = useState('mc')
  const all = db.pms?.cats || ['STANDARD', 'CONFORT', 'SUPERIEURE', 'SUITE', 'FAMILIALE'].map((label) => ({ id: label, label, places: 2 }))
  const hotel = all.filter((c) => (db.pms?.rooms || []).some((r) => r.type === 'Chambre' && r.catId === c.id))
  const cats = hotel.length ? hotel : all
  const rows = t === 'mc' ? MC : t === 'cat' ? cats.map((c) => c.label) : t === 'pack' ? db.catalog.filter((p) => p.kind === 'pack').map((p) => p.label) : []
  const isTar = t === 'tch' || t === 'tpk'
  const cell = (key, z) => (
    <td className={'z' + z}><input type="number" min="0" step="1000" value={tarifs?.[key + '|' + z] ?? ''} onChange={(e) => onTarifs({ ...tarifs, [key + '|' + z]: e.target.value === '' ? undefined : Math.max(0, +e.target.value) })} /></td>
  )
  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <div className="row" style={{ flexWrap: 'wrap' }}>{TABS.map(([k, l]) => <button type="button" key={k} className={'btn' + (t === k ? ' blue' : '')} onClick={() => setT(k)}>{l}</button>)}</div>
      {!isTar && <table className="rem-tb">
        <thead><tr><th>N° ordre</th><th>{TABS.find((x) => x[0] === t)[2]}</th><th>Remise (%)</th></tr></thead>
        <tbody>{rows.map((n, i) => (
          <tr key={n}><td>{no(i)}</td><td>{n}</td>
            <td><input type="number" min="0" max="100" aria-label={'Remise ' + n} value={value?.[t + ':' + n] ?? 0} onChange={(e) => onChange({ ...value, [t + ':' + n]: Math.min(100, Math.max(0, +e.target.value)) })} /></td></tr>
        ))}</tbody>
      </table>}
      {isTar && <table className="rem-tb">
        <thead><tr><th>N° ordre</th><th>Cat.</th><th>Nb pax</th><th>Zone 1</th><th>Zone 2</th></tr></thead>
        <tbody>{cats.flatMap((c, i) => Array.from({ length: Math.max(2, +c.places || 0, ...(db.pms?.rooms || []).filter((r) => r.type === 'Chambre' && r.catId === c.id).map((r) => +r.places || 0)) }, (_, p) => {
          const key = t + '|' + c.id + '|' + (p + 1)
          return <tr key={key}><td>{no(i)}</td><td>{c.code || c.label}</td><td>{p + 1}</td>{cell(key, 1)}{cell(key, 2)}</tr>
        }))}</tbody>
      </table>}
      {t === 'pack' && !rows.length && <p>Aucun pack dans le catalogue.</p>}
    </div>
  )
}
