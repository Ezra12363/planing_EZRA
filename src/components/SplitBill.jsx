// Fenêtre « Partager le ticket » : 2, 3 clients ou plus, parts égales ou par article, encaissement par personne
import { useEffect, useState } from 'react'
import { PrintPortal } from './Doc'
import { backdrop } from './backdrop'
import { splitShares, personName } from '../split'
import { PAY, ar, qtyTxt, lineTTC, totals, settle, mgNow } from '../data'
import { useCurrency } from '../currency'

const MAX = 20

export default function SplitBill({ b, db, onSave, onClose }) {
  useCurrency()
  const [d, setD] = useState(() => ({ ...b, split: b.split?.n > 1 ? b.split : { n: 2, mode: 'eq', names: [] } }))
  const [mode, setMode] = useState({})          // mode de paiement choisi par personne
  const [paper, setPaper] = useState(null)      // { b, person }
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState(false)
  const sp = splitShares(d)
  const split = d.split
  // une personne qui a déjà payé ne peut pas être retirée
  const min = Math.max(2, ...settle(d, totals(d.lines).ttc).pays.map((p) => (p.who ?? -1) + 1))

  useEffect(() => {
    if (!paper) return
    const id = setTimeout(() => { window.print(); setPaper(null) }, 150)
    return () => clearTimeout(id)
  }, [paper])

  const change = (nx) => { setSaved(false); setErr(''); setD(nx) }
  const setSplit = (o) => change({ ...d, split: { ...split, ...o } })
  const setN = (n) => setSplit({ n: Math.min(MAX, Math.max(min, n || min)) })
  const toggle = (li, i) => change({
    ...d, lines: d.lines.map((l, j) => {
      if (j !== li) return l
      const sh = (l.sh || []).filter((x) => x < split.n)
      return { ...l, sh: sh.includes(i) ? sh.filter((x) => x !== i) : [...sh, i].sort((x, y) => x - y) }
    })
  })

  const commit = (nx) => {
    const r = onSave(nx) || {}
    if (r.err) { setErr(r.err); return null }
    const out = r.b || nx
    setD(out); setSaved(true); setErr('')
    return out
  }
  const withPays = (pays) => {
    const x = settle({ ...d, pays, pay: null }, totals(d.lines).ttc)
    const pay = pays.length && !x.reste ? pays[0].m : null
    return { ...d, pays, pay, st: pay && d.st === 'res' ? 'pay' : !pay && d.st === 'pay' ? 'res' : d.st }
  }
  const payPart = (p) => {
    const old = settle(d, totals(d.lines).ttc).pays
    commit(withPays([...old, { d: mgNow().iso, m: mode[p.i] || 'cash', a: p.reste, who: p.i }]))
  }
  const unpay = (p) => commit(withPays((d.pays || []).filter((x) => x.who !== p.i)))
  const print = (person) => { const out = commit(d); if (out) setPaper({ b: out, person }) }

  return (
    <div className="mback top" {...backdrop(() => onClose())}>
      <div className="modal splitm" role="dialog" aria-label="Partager le ticket">
        <div className="mh"><h2>Partager le ticket<small>Total {ar(sp.ttc)} · Reste à payer {ar(sp.reste)}</small></h2><button className="btn" onClick={onClose}>✕</button></div>
        <div className="mb">
          <div className="sp-bar">
            <div className="fld">
              <label>Nombre de clients</label>
              <div className="sp-n">
                <button type="button" className="btn" aria-label="Moins" disabled={split.n <= min} onClick={() => setN(split.n - 1)}>−</button>
                <input type="number" min={min} max={MAX} value={split.n} onChange={(e) => setN(+e.target.value)} />
                <button type="button" className="btn" aria-label="Plus" disabled={split.n >= MAX} onClick={() => setN(split.n + 1)}>+</button>
              </div>
            </div>
            <div className="fld">
              <label>Façon de partager</label>
              <div className="seg">
                <button type="button" className={split.mode !== 'art' ? 'on' : ''} onClick={() => setSplit({ mode: 'eq' })}>Parts égales</button>
                <button type="button" className={split.mode === 'art' ? 'on' : ''} onClick={() => setSplit({ mode: 'art' })}>Par article</button>
              </div>
            </div>
          </div>

          {split.mode === 'art' && (
            <section className="msec">
              <h3>Qui a pris quoi ?</h3>
              <p className="note">Cochez une ou plusieurs personnes par article : son prix est divisé entre elles. Rien de coché : divisé entre tous.</p>
              {d.lines.map((l, li) => (
                <div className="sp-line" key={li}>
                  <span>{qtyTxt(l.qty)} × {l.label}</span><b>{ar(lineTTC(l))}</b>
                  <div className="sp-chips">
                    {sp.persons.map((p) => (
                      <button type="button" key={p.i} aria-pressed={(l.sh || []).includes(p.i)} className={'chp' + ((l.sh || []).includes(p.i) ? ' on' : '')} onClick={() => toggle(li, p.i)}>{p.name}</button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          <div className="sp-grid">
            {sp.persons.map((p) => (
              <section className="sp-card" key={p.i}>
                <input aria-label={'Nom du client ' + (p.i + 1)} placeholder={'Client ' + (p.i + 1)} value={split.names?.[p.i] || ''}
                  onChange={(e) => { const names = Array.from({ length: split.n }, (_, i) => split.names?.[i] || ''); names[p.i] = e.target.value; setSplit({ names }) }} />
                <b className="sp-amt">{ar(p.share)}</b>
                <small>{p.paid ? 'Payé ' + ar(p.paid) + ' · ' : ''}{p.reste ? 'Reste ' + ar(p.reste) : p.share ? 'Soldé ✓' : 'Rien à payer'}</small>
                {p.reste > 0 && (
                  <div className="sp-pay">
                    <select aria-label={'Mode de paiement de ' + personName(split, p.i)} value={mode[p.i] || 'cash'} onChange={(e) => setMode({ ...mode, [p.i]: e.target.value })}>
                      {Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}
                    </select>
                    <button type="button" className="btn pr" onClick={() => payPart(p)}>Encaisser</button>
                  </div>
                )}
                <div className="sp-pay">
                  <button type="button" className="btn" onClick={() => print(p.i)}>🖨 Son ticket</button>
                  {p.paid > 0 && <button type="button" className="btn" onClick={() => unpay(p)}>Annuler paiement</button>}
                </div>
              </section>
            ))}
          </div>
          {sp.other > 0 && <p className="note">Déjà réglé hors partage : {ar(sp.other)}</p>}
          {err && <div className="err" role="alert">{err}</div>}
        </div>
        <div className="mf">
          {b.split && <button type="button" className="btn danger" onClick={() => { if (commit({ ...d, split: null, lines: d.lines.map(({ sh, ...l }) => l) })) onClose() }}>Retirer le partage</button>}
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => print('all')}>Imprimer toutes les parts</button>
          <button type="button" className="btn pr" onClick={() => commit(d)}>{saved ? 'Enregistré ✓' : 'Enregistrer le partage'}</button>
        </div>
      </div>
      {paper && <PrintPortal kind="ticket" b={paper.b} db={db} person={paper.person} />}
    </div>
  )
}
