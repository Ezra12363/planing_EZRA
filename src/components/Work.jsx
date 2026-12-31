import { useState } from 'react'
import ICONS from '../assets/icons'
import { ETABS, getEtab } from '../postes'
import { planWant } from '../planWant'

export default function Work({ me, go }) {
  const [etab, setEtab] = useState(getEtab)
  const hotel = etab !== 'spa', resto = etab === 'hr' || etab === 'hrs', spa = ['spa', 'hotelspa', 'hrs'].includes(etab)
  const items = [hotel && ['hotel', 'Planning Nuitée'], resto && ['resto', 'Planning Restaurant'], spa && [null, 'Planning SPA'], ['vente', 'Vente Directe'], ['dash', 'Dashboard Jour et Mois']].filter(Boolean)
  return (
    <section className="work">
      {me.role === 'sup' && <label>Type d’établissement <select value={etab} onChange={(e) => { setEtab(e.target.value); try { localStorage.setItem('zt-etab', e.target.value) } catch { /* ignoré */ } }}>{Object.entries(ETABS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
      <div>{items.map(([k, l]) => <button key={l} onClick={() => { planWant.k = k === 'hotel' ? 'nuit' : null; go(k) }}><img src={ICONS[k || 'spa']} alt="" /><span>{l}</span></button>)}</div>
    </section>
  )
}
