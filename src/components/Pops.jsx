import { addDays, dayInfo, mondayOf, monthStart, MONTHS, VIEWS } from '../data'

import iconClass from './iconColor'

const Ic = ({ children, size = 18, sw = 2 }) => (
  <svg className={iconClass(children)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

// Calendrier (s'ouvre avec l'icône calendrier de la barre d'outils)
export function CalendarPop({ pop, calM, setCalM, date, today, countBy, onPick, onClose }) {
  const first = monthStart(calM.y, calM.m)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(mondayOf(first), i))
  const shift = (dm) => setCalM(({ y, m }) => { const t = y * 12 + (m - 1) + dm; return { y: Math.floor(t / 12), m: (t % 12) + 1 } })
  return (
    <>
      <div className="popbk" onClick={onClose} />
      <div className="pop cal" style={{ left: pop.x, top: pop.y }} role="dialog" aria-label="Calendrier">
        <div className="calh">
          <button type="button" onClick={() => shift(-12)} aria-label="Année précédente"><Ic size={15} sw={2.4}><path d="M11 6l-6 6 6 6M18 6l-6 6 6 6" /></Ic></button>
          <button type="button" onClick={() => shift(-1)} aria-label="Mois précédent"><Ic size={15} sw={2.6}><path d="M15 5l-7 7 7 7" /></Ic></button>
          <b>{MONTHS[calM.m - 1]} {calM.y}</b>
          <button type="button" onClick={() => shift(1)} aria-label="Mois suivant"><Ic size={15} sw={2.6}><path d="M9 5l7 7-7 7" /></Ic></button>
          <button type="button" onClick={() => shift(12)} aria-label="Année suivante"><Ic size={15} sw={2.4}><path d="M13 6l6 6-6 6M6 6l6 6-6 6" /></Ic></button>
        </div>
        <div className="calw">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="calg">
          {cells.map((iso) => {
            const d = dayInfo(iso), mm = +iso.slice(5, 7), n = countBy[iso] || 0
            const cls = (mm !== calM.m ? ' out' : '') + (d.we ? ' we' : '') + (iso === today ? ' now' : '') + (iso === date ? ' sel' : '')
            return (
              <button type="button" key={iso} className={'cd' + cls} onClick={() => onPick(iso)} title={d.long + (n ? ' · ' + n + ' réservation' + (n > 1 ? 's' : '') : '')}>
                {+iso.slice(8)}{n > 0 && <i />}
              </button>
            )
          })}
        </div>
        <div className="calf">
          <button type="button" className="btn" onClick={() => onPick(today)}>Aujourd'hui</button>
          <span className="calk"><i /> jour avec réservations</span>
          <button type="button" className="btn" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </>
  )
}

// Menu « période affichée » (semaine, quinzaine, 3 semaines, mois, trimestre, semestre, année)
export function ViewMenu({ pop, view, onPick, onCatalog, onBlock, onClose, only, blockLabel = 'Blocage thérapeute', blockSub = 'Dates et heures où elle ne travaille pas' }) {
  return (
    <>
      <div className="popbk" onClick={onClose} />
      <div className="pop vmenu" style={{ left: pop.x, top: pop.y }} role="menu" aria-label="Période affichée">
        {VIEWS.filter((v) => !only || only(v.k)).map((v) => {
          const act = v.k === view
          return (
            <button type="button" role="menuitemradio" aria-checked={act} key={v.k} className={'vi' + (act ? ' act' : '')} onClick={() => onPick(v.k)}>
              {act ? <Ic><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></Ic> : <Ic><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></Ic>}
              <span><b>{v.l}</b><small>{v.sub}</small></span>
              <Ic size={15} sw={2.4}><path d="M9 5l7 7-7 7" /></Ic>
            </button>
          )
        })}
        <div className="vsep" />
        <button type="button" role="menuitem" className="vi tarif" onClick={onCatalog}>
          <Ic><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></Ic>
          <span><b>Vue Tarif</b><small>Produits, codes et niveaux de prix</small></span>
          <Ic size={15} sw={2.4}><path d="M9 5l7 7-7 7" /></Ic>
        </button>
        <button type="button" role="menuitem" className="vi block" onClick={onBlock}>
          <Ic><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></Ic>
          <span><b>{blockLabel}</b><small>{blockSub}</small></span>
          <Ic size={15} sw={2.4}><path d="M9 5l7 7-7 7" /></Ic>
        </button>
      </div>
    </>
  )
}
