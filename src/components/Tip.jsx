import Phone from './Phone'
import { useLayoutEffect, useRef, useState } from 'react'
import { FLAGS, fmt, ar, qtyTxt, lineTTC, PAY } from '../data'

// Infobulle d'une réservation : mesure sa taille réelle pour toujours rester entière dans la fenêtre
// (en dessous du bloc, sinon au-dessus, sinon sur le côté).
const dm = (d) => (d ? d.slice(8) + '/' + d.slice(5, 7) : '—')

export default function Tip({ t }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const W = el.offsetWidth, H = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, g = 8, a = t.rect
    let left = Math.min(Math.max(8, a.left), vw - W - 8)
    let top = a.bottom + g
    if (top + H > vh - 8) {
      top = a.top - g - H
      if (top < 8) {
        top = Math.max(8, Math.min(vh - H - 8, a.top))
        left = a.right + g + W <= vw - 8 ? a.right + g : Math.max(8, a.left - g - W)
      }
    }
    setPos({ left, top })
  }, [t.id, t.rect.left, t.rect.top, t.rect.right, t.rect.bottom])

  const row = (k, v) => <div className="rw"><span>{k}</span><b>{v}</b></div>
  return (
    <div ref={ref} className={'tip k-' + t.st} role="tooltip" style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? 'visible' : 'hidden' }}>
      <div className="tn">
        <span className="flag" style={{ background: FLAGS[t.c.fl].bg }} />{t.c.name}
        <em className={'tst ' + t.st}>{t.stn}</em>
      </div>
      {row('Téléphone', <Phone tel={t.c.tel} />)}
      {row('Nationalité', FLAGS[t.c.fl].lab)}
      {row('Date', t.date)}
      {row('Horaire', t.time + ' (' + t.dur + ')')}
      {row('Masseur(se) N°1', t.th)}
      {row('Masseur(se) N°2', t.th2 || '—')}
      {row('Coiffeur(se) N°1', t.th3 || '—')}
      {t.lines.filter((l) => l.h1).map((l, i) => <div className="rw" key={'h' + i}><span>{l.h1}–{l.h2 || '?'}</span><b>{l.label}</b></div>)}
      {t.no ? row('Réservation', t.no) : null}
      <hr />
      <div className="tl">
        {t.lines.map((l, i) => (
          <div className="rw" key={i}><span>{l.label} × {qtyTxt(l.qty)}</span><b>{fmt(lineTTC(l))}</b></div>
        ))}
      </div>
      {[['Acomptes', t.s.aco, t.acomptes], ['Arrhes', t.s.arr, t.arrhes]].map(([k, v, l]) => (
        <div key={k}>
          {row(k, v ? '-' + ar(v) : ar(0))}
          {(l || []).map((x, i) => <div className="rw det" key={i}><span>{x.no ? x.no + ' · ' : ''}{(PAY[x.m] || {}).n} le {dm(x.d)}</span><b>{ar(+x.a || 0)}</b></div>)}
        </div>
      ))}
      {row('Net à payer', ar(t.s.net))}
      <div className="rw tot"><span>Reste à payer</span><b>{ar(t.s.reste)}</b></div>
      <hr />
      {t.s.pays.length ? t.s.pays.map((x, i) => <div className="rw" key={'p' + i}><span>{i ? '' : 'Paiements'}</span><b>{(PAY[x.m] || {}).n} {ar(+x.a || 0)}</b></div>) : row('Paiement', t.pay)}
      {t.s.rendu ? row('Rendu', '-' + ar(t.s.rendu)) : null}
      {t.payNo ? row('N° payeur', t.payNo) : null}
      {t.txn ? row('Transaction', t.txn) : null}
      {row('N° facture', t.fct)}
      {t.logs && t.logs.length ? (
        <div className="tlog">
          {t.logs.map((g, i) => (
            <div key={i}>
              <b>{g.h}</b>
              {g.d ? <span>{g.d}</span> : null}
              {g.n ? <em>{g.n}</em> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
