import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { ar, dayInfo, tmc } from '../data'
import { CURRENCIES, CUR_FLAGS, setCurrency } from '../currency'
import './Header.css'

const GROUPS = { th: 'Thérapeutes', cl: 'Clients', bk: 'Réservations' }

/**
 * En-tête de l'application (recherche · compteurs · date/heure · devises · utilisateur).
 * Entièrement contrôlé par App.jsx : aucune donnée n'est stockée ici.
 */
export default function Header({ bare,
  plan,
  me, role, company, menuOpen, onMenu,
  search, stats, clock, curCode, onLogout, onPlanning, onSettings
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
  // Compteurs et devises : affichés sur grand écran, repliés sur téléphone (choix mémorisé)
  const [showStats, setShowStats] = useState(() => {
    try { const v = window.localStorage.getItem('hdr-stats'); if (v) return v === '1' } catch { /* ignoré */ }
    return window.innerWidth > 760
  })
  const toggleStats = () => setShowStats((v) => {
    try { window.localStorage.setItem('hdr-stats', v ? '0' : '1') } catch { /* ignoré */ }
    return !v
  })
  const [searching, setSearching] = useState(false)
  const input = useRef(null)
  useEffect(() => { if (searching && input.current) input.current.focus() }, [searching])

  // Menu du compte : se ferme au toucher à côté, avec Échap ou le bouton « retour » d'Android
  const [account, setAccount] = useState(false)
  const userBox = useRef(null)
  useEffect(() => {
    if (!account) return
    let popped = false
    const out = (e) => { if (!userBox.current.contains(e.target)) setAccount(false) }
    const key = (e) => { if (e.key === 'Escape') setAccount(false) }
    const pop = () => { popped = true; setAccount(false) }
    try { window.history.pushState({ hdAccount: 1 }, '') } catch { /* ignoré */ }
    document.addEventListener('pointerdown', out)
    window.addEventListener('keydown', key)
    window.addEventListener('popstate', pop)
    return () => {
      document.removeEventListener('pointerdown', out)
      window.removeEventListener('keydown', key)
      window.removeEventListener('popstate', pop)
      try { if (!popped && window.history.state && window.history.state.hdAccount) window.history.back() } catch { /* ignoré */ }
    }
  }, [account])

  const { q, setQ, open, setOpen, hi, setHi, found, pick, onKey, hint } = search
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
  const listOpen = !hint && open && !!q.trim()

  return (
    <header className={'hdr' + (plan ? ' onplan' : '') + (showStats ? '' : ' nostats') + (searching || q ? ' searching' : '') + (bare ? ' hd-mute' : '')} ref={ref}>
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
              ref={input} type="text" inputMode="search" enterKeyHint="search" placeholder={hint || 'Rechercher client, thérapeute, quartier'} aria-label="Rechercher"
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={q}
              role="combobox" aria-expanded={listOpen} aria-controls="search-res" aria-autocomplete="list"
              onChange={(e) => { setQ(e.target.value); setHi(0); setOpen(true) }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => { setOpen(false); setSearching(false) }, 160)}
              onKeyDown={(e) => { if (hint) { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') setQ(''); return }
                if (e.key === 'Enter') onPlanning(); onKey(e) }}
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

        <button type="button" className="hd-ib hd-find" aria-label="Rechercher" aria-expanded={searching} onClick={() => setSearching((v) => !v)}>
          <Icon size={22}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Icon>
        </button>
        <button type="button" className="hd-ib hd-stats" aria-label={showStats ? 'Masquer les compteurs' : 'Afficher les compteurs'} aria-pressed={showStats} onClick={toggleStats}>
          <Icon size={22}><path d="M5 20V11M12 20V4M19 20v-6" /></Icon>
        </button>

        <div className="hd-clock" aria-label={d.long + ' ' + tmc(clock.min)}>
          <span className="hd-date">{d.long}</span>
          <b>{tmc(clock.min)}</b>
        </div>

        <div className="hd-user" ref={userBox}>
          <button type="button" className="hd-me" aria-haspopup="true" aria-expanded={account} aria-controls="hd-account" aria-label={'Mon compte : ' + me.name} onClick={() => setAccount((v) => !v)}>
            <span className="hd-avatar" aria-hidden="true">{(me.name || '?')[0]}</span>
            <span className="hd-un"><b>{me.name}</b><small>{role.n}</small></span>
            <span className="hd-chev" aria-hidden="true"><Icon size={16} sw={2.6}><path d="M6 9l6 6 6-6" /></Icon></span>
          </button>
          {account && (
            <div className="hd-acc" id="hd-account" role="dialog" aria-label="Mon compte">
              <div className="hd-who">
                <span className="hd-avatar" aria-hidden="true">{(me.name || '?')[0]}</span>
                <span><b>{me.name}</b><small>{role.n}</small><small>{company.name}</small></span>
              </div>
              <div className="hd-when">{d.long} · {tmc(clock.min)}</div>
              {!stag && (
                <div className="hd-sec">
                  <span className="hd-gh">Devise d’affichage</span>
                  <div className="hd-curs">
                    {CURRENCIES.map((c) => (
                    <button key={c.code} type="button" className={'hd-c' + (curCode === c.code ? ' on' : '')} aria-pressed={curCode === c.code}
                      title={'Afficher en ' + c.lab} onClick={() => setCurrency(c.code)}>
                      <span className="flag sm" style={{ background: CUR_FLAGS[c.flag] }} />{c.code}
                    </button>
                  ))}
                  </div>
                </div>
              )}
              <button type="button" className="hd-row" role="switch" aria-checked={showStats} onClick={toggleStats}>
                <Icon size={20}><path d="M5 20V11M12 20V4M19 20v-6" /></Icon>
                <span>Compteurs{stag ? '' : ' et devises'}</span><i className={'hd-sw' + (showStats ? ' on' : '')} aria-hidden="true" />
              </button>
              {onSettings && (
                <button type="button" className="hd-row" onClick={() => { setAccount(false); setTimeout(onSettings, 0) }}>
                  <Icon size={20}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" /></Icon>
                  <span>Réglages</span>
                </button>
              )}
              <button type="button" className="hd-row out" onClick={onLogout}>
                <Icon size={20}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Icon>
                <span>Se déconnecter</span>
              </button>
            </div>
          )}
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
