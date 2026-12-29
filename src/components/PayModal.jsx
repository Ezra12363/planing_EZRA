// Multi-paiements : plusieurs modes sur une même note ou facture
import { useState } from 'react'
import '../start.css'
import { ar, PAY, settle, versLines, mgNow } from '../data'

export default function PayModal({ b, total, no, onSave, onClose, onOpen }) {
  const [pays, setPays] = useState(() => settle(b, total).pays)
  const [m, setM] = useState('mvola')
  const [a, setA] = useState('')
  const [err, setErr] = useState('')
  const st = settle({ ...b, pay: null, pays }, total)
  const add = (e) => {
    e.preventDefault()
    const v = Math.round(Number(a))
    if (!(v > 0)) return setErr('Saisissez un montant supérieur à 0.')
    if (!st.reste) return setErr('La note est déjà soldée.')
    // seules les espèces donnent lieu à un rendu
    if (m !== 'cash' && v > st.reste) return setErr(PAY[m].n + ' : au maximum ' + ar(st.reste) + '.')
    setPays([...pays, { d: mgNow().iso, m, a: v }]); setA(''); setErr('')
  }
  const row = (l, v, c) => <div className="row"><span className="grow">{l}</span><b className={c}>{v}</b></div>
  return (
    <div className="veil" onClick={onClose}>
      <div className="card win" role="dialog" aria-label="Multi-paiements" onClick={(e) => e.stopPropagation()}>
        <div className="row"><h3 className="grow">Multi-paiements · {no}</h3><button className="xs line" onClick={onClose}>Fermer</button></div>
        {row('Total de la note', ar(total))}
        {versLines(b.arrhes, b.acomptes).map((x, i) => <div key={'v' + i}>{row(x.text, '-' + ar(x.a))}</div>)}
        {pays.map((x, i) => (
          <div className="row" key={i}><span className="grow">{(PAY[x.m] || {}).n || x.m}</span><b>{ar(+x.a || 0)}</b>
            <button className="xs line" aria-label="Retirer ce paiement" onClick={() => setPays(pays.filter((_, j) => j !== i))}>✕</button></div>
        ))}
        {st.rendu > 0 && row('Espèces rendues', '-' + ar(st.rendu), 'orange')}
        {row('Reste à payer', ar(st.reste), st.reste ? 'red' : 'green')}
        <form className="row" onSubmit={add}>
          <select aria-label="Mode de paiement" value={m} onChange={(e) => setM(e.target.value)}>{Object.entries(PAY).map(([k, p]) => <option key={k} value={k}>{p.n}</option>)}</select>
          <input className="grow" type="number" min="1" aria-label="Montant" placeholder={'Montant (reste ' + st.reste + ')'} value={a} onChange={(e) => setA(e.target.value)} />
          <button className="xs pay">+ Ajouter</button>
        </form>
        {err && <div className="err" role="alert">{err}</div>}
        <div className="row"><button className="xs line" onClick={onOpen}>Ouvrir la note</button><span className="grow" />
          <button className="xs dark" onClick={() => onSave(pays, st.reste)}>Enregistrer les paiements</button></div>
      </div>
    </div>
  )
}
