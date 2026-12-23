import { useState } from 'react'
import ICONS from '../assets/icons'
import { ETABS, getEtab } from '../postes'
import Hexa from './Hexa'

export default function Work({ me, go }) {
  const [etab, setEtab] = useState(getEtab)
  const hotel = etab !== 'spa', resto = etab === 'hr' || etab === 'hrs', spa = ['spa', 'hotelspa', 'hrs'].includes(etab)
  const items = [hotel && ['hotel', 'Planning hôtel'], resto && ['resto', 'Planning restaurant'], spa && [null, 'Planning spa'], ['vente', 'Vente comptoir'], ['dash', 'Tableau de bord']].filter(Boolean)
  return (
    <>
    <Hexa />
    <section className="work">
      {me.role === 'sup' && <label>Type d’établissement <select value={etab} onChange={(e) => { setEtab(e.target.value); try { localStorage.setItem('zt-etab', e.target.value) } catch { /* ignoré */ } }}>{Object.entries(ETABS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
      <div>{items.map(([k, l]) => <button key={l} onClick={() => go(k)}><img src={ICONS[k || 'spa']} alt="" /><span>{l}</span></button>)}</div>
    </section>
    </>
  )
}
