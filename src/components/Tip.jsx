import { useLayoutEffect, useRef, useState } from 'react'
import { FLAGS, fmt, ar, qtyTxt, lineTTC } from '../data'

// Infobulle d'une réservation : mesure sa taille réelle pour toujours rester entière dans la fenêtre
// (en dessous du bloc, sinon au-dessus, sinon sur le côté).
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
    <div ref={ref} className="tip" role="tooltip" style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? 'visible' : 'hidden' }}>
      <div className="tn">
        <span className="flag" style={{ background: FLAGS[t.c.fl].bg }} />{t.c.name}
        <em className={'tst ' + t.st}>{t.stn}</em>
      </div>
      {row('Téléphone', t.c.tel)}
      {row('Nationalité', FLAGS[t.c.fl].lab)}
      {row('Position', t.q + (t.km ? ' · ' + t.km : ''))}
      {row('Date', t.date)}
      {row('Horaire', t.time + ' (' + t.dur + ')')}
      {row('Thérapeute', t.th)}
<<<<<<< HEAD
      {t.no ? row('Réservation', t.no) : null}
=======
      {t.no ? row('Réservation', '#' + t.no) : null}
>>>>>>> c116fd41cecd95769f066f0bba5d4fdcce717e03
      <hr />
      <div className="tl">
        {t.lines.map((l, i) => (
          <div className="rw" key={i}><span>{l.label} × {qtyTxt(l.qty)}</span><b>{fmt(lineTTC(l))}</b></div>
        ))}
      </div>
      {row('Total HT', t.ht)}
      {row('TVA', t.tva)}
      <div className="rw tot"><span>Montant TTC</span><b>{t.amt}</b></div>
      <hr />
      {row('Paiement', t.pay)}
      {t.payNo ? row('N° payeur', t.payNo) : null}
      {t.txn ? row('Transaction', t.txn) : null}
      {row('N° ticket', t.tk)}
      {row('N° facture', t.fct)}
      {t.cum ? row('CA cumulé client', t.cum + ' · ' + t.lv) : null}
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
