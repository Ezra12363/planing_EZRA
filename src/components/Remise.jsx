// Remises du client : par code main courante, par catégorie de chambre, par pack
import { useState } from 'react'
const MC = ['Forfait ½ ou pension complète', 'Hôtel', 'Chambre directe', 'Chambre demi-pension', 'Chambre on line', 'Chambre day use', 'Supplément chambre', 'Petit-déjeuner', 'Supplément PDJ', 'Supplément ½ pension', 'Restaurant', 'Boissons', 'SPA massage', 'Salle']

export default function Remise({ db, value, onChange }) {
  const [t, setT] = useState('mc')
  const cats = db.pms?.cats.map((c) => c.label) || ['STANDARD', 'FAMILIALE', 'APPARTEMENT', 'BOX SPA', 'SALLE']
  const rows = t === 'mc' ? MC : t === 'cat' ? cats : db.catalog.filter((p) => p.kind === 'pack').map((p) => p.label)
  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <div className="row">{[['mc', 'Par code main courante'], ['cat', 'Par catégorie'], ['pack', 'Par pack']].map(([k, l]) => <button type="button" key={k} className={'btn' + (t === k ? ' blue' : '')} onClick={() => setT(k)}>{l}</button>)}</div>
      {rows.map((n) => (
        <label className="rem" key={n}><span>{n}</span>
          <input type="number" min="0" max="100" value={value?.[t + ':' + n] ?? 0} onChange={(e) => onChange({ ...value, [t + ':' + n]: Math.min(100, Math.max(0, +e.target.value)) })} /> %</label>
      ))}
      {!rows.length && <p>Aucun pack dans le catalogue.</p>}
    </div>
  )
}
