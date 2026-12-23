import { useEffect, useRef } from 'react'
import Icon from './Icon'
import { ar, dayInfo, tmc } from '../data'
import { CURRENCIES, CUR_FLAGS, setCurrency } from '../currency'
import './Header.css'

const GROUPS = { th: 'Thérapeutes', cl: 'Clients', bk: 'Réservations' }

/**
 * En-tête de l'application (recherche · compteurs · date/heure · devises · utilisateur).
 * Entièrement contrôlé par App.jsx : aucune donnée n'est stockée ici.
 */
export default function Header({
  me, role, company, menuOpen, onMenu,
  search, stats, clock, curCode, onLogout, onPlanning
}) {
  // En-tête fixe : ombre dès que la page défile, repli en paysage sur téléphone,
  // et marge de défilement pour qu'un champ sélectionné ne reste jamais caché dessous
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current, root = document.documentElement
    const scroll = () => {
      const y = window.scrollY
      el.classList.toggle('up', y > 4)
      if (y > 160) el.classList.add('mini')
      else if (y < 4) el.classList.remove('mini')
    }
    const size = () => { root.style.scrollPaddingTop = el.offsetHeight + 'px' }
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null
    if (ro) ro.observe(el)
    size(); scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => { window.removeEventListener('scroll', scroll); if (ro) ro.disconnect(); root.style.scrollPaddingTop = '' }
  }, [])
  const { q, setQ, open, setOpen, hi, setHi, found, pick, onKey } = search
  const { nRes, nPaid, nArr, nDone, nUnpaid, ca, isPer, showCA } = stats
  const stag = me.role === 'stag'
  const kpis = [
    { k: 'res', n: nRes, l: 'Réservées' },
    !stag && { k: 'pay', n: nPaid, l: 'Payées' },
    { k: 'arr', n: nArr, l: 'Arrivées' },
    { k: 'done', n: nDone, l: 'Parties' },
    !stag && { k: 'unp', n: nUnpaid, l: 'À payer' },
    showCA && { k: 'ca', n: ar(ca), l: isPer ? 'CA période' : 'CA du jour', wide: true }
  ].filter(Boolean)
  const d = dayInfo(clock.iso)
  const listOpen = open && !!q.trim()

  return (
    <header className="hdr" ref={ref}>
     <div className="hd-in">
      <div className="hd-a">
        <button type="button" className={'hd-menu' + (menuOpen ? ' on' : '')} aria-label={menuOpen ? 'Replier le menu' : 'Déplier le menu'}
          aria-expanded={menuOpen} aria-controls="sidebar" title={menuOpen ? 'Replier le menu' : 'Déplier le menu'} onClick={onMenu}>
          <Icon size={22}><path d="M4 6h16M4 12h16M4 18h16" /></Icon>
        </button>

        <div className="hd-brand">{company.name}<small>{company.licence}</small></div>

        <div className="hd-searchwrap">
          <label className="hd-search">
            <Icon sw={2.2}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Icon>
            <input
              type="text" inputMode="search" enterKeyHint="search" placeholder="Rechercher client, thérapeute, quartier" aria-label="Rechercher"
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={q}
              role="combobox" aria-expanded={listOpen} aria-controls="search-res" aria-autocomplete="list"
              onChange={(e) => { setQ(e.target.value); setHi(0); setOpen(true) }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 160)}
              onKeyDown={(e) => { if (e.key === 'Enter') onPlanning(); onKey(e) }}
            />
            {q && (
              <button type="button" className="hd-clear" aria-label="Effacer la recherche" onMouseDown={(e) => e.preventDefault()} onClick={() => { setQ(''); setHi(0) }}>
                <Icon size={14} sw={2.6}><path d="M6 6l12 12M18 6L6 18" /></Icon>
              </button>
            )}
          </label>
          {listOpen && (
            <div className="hd-res" id="search-res" role="listbox" onClickCapture={onPlanning} onMouseDown={(e) => e.preventDefault()}>
              {found.length === 0 && <div className="hd-none">Aucun résultat pour « {q} »</div>}
              {['th', 'cl', 'bk'].map((k) => {
                const rows = found.map((r, i) => ({ r, i })).filter((x) => x.r.k === k)
                if (!rows.length) return null
                return (
                  <div key={k}>
                    <div className="hd-gh">{GROUPS[k]}</div>
                    {rows.map(({ r, i }) => (
                      <button type="button" role="option" aria-selected={i === hi} key={k + r.id} className={i === hi ? 'on' : ''}
                        onMouseEnter={() => setHi(i)} onClick={() => pick(r)}>
                        <b>{r.a}</b><small>{r.k === 'bk' ? r.b2 : r.b}</small>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="hd-clock" aria-label={d.long + ' ' + tmc(clock.min)}>
          <span className="hd-date">{d.long}</span>
          <b>{tmc(clock.min)}</b>
        </div>

        <div className="hd-user">
          <span className="hd-avatar" aria-hidden="true">{(me.name || '?')[0]}</span>
          <span className="hd-un"><b>{me.name}</b><small>{role.n}</small></span>
          <button type="button" className="hd-quit" onClick={onLogout} title="Changer d'utilisateur / se déconnecter" aria-label="Quitter">
            <span className="hd-quit-t">Quitter</span>
            <Icon size={19} sw={2.2}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Icon>
          </button>
        </div>
      </div>

      <div className="hd-b">
        <div className="hd-kpis" role="group" aria-label="Compteurs">
          {kpis.map((x) => (
            <div key={x.k} className={'hd-kpi' + (x.wide ? ' ca' : '')}><b>{x.n}</b><span>{x.l}</span></div>
          ))}
        </div>

        {!stag && (
          <div className="hd-cur" role="group" aria-label="Devise d'affichage">
            <span className="hd-en">En</span>
            {CURRENCIES.map((c) => (
              <button key={c.code} type="button" className={'hd-c' + (curCode === c.code ? ' on' : '')} aria-pressed={curCode === c.code}
                title={'Afficher en ' + c.lab} onClick={() => setCurrency(c.code)}>
                <span className="flag sm" style={{ background: CUR_FLAGS[c.flag] }} />{c.code}
              </button>
            ))}
          </div>
        )}
      </div>
     </div>
    </header>
  )
}
