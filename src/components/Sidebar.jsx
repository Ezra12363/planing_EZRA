import { useEffect, useRef } from 'react'
import Icon from './Icon'
import './Sidebar.css'

// pages « Articles » (sous-menu)
export const SHOP = ['vente', 'prods', 'cats']

const P = {
  plan: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  clients: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  th: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M18 14c2.4.3 3.8 2.2 3.8 5" /></>,
  pay: <><rect x="2.5" y="6" width="19" height="13" rx="2" /><path d="M2.5 10h19M6.5 15h4" /></>,
  fid: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v8h14v-8M12 8c-2-4-6-3-5 0 .5 1.4 3 1 5 0zM12 8c2-4 6-3 5 0-.5 1.4-3 1-5 0z" /></>,
  cat: <><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.3" /></>,
  art: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  vente: <path d="M3 4h2l2.5 11h10l2-8H6M9 20h.01M17 20h.01" />,
  prods: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  cats: <path d="M3 6h6l2 2h10v11H3z" />,
  set: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>
}

function Item({ label, icon, on, onClick, title, sub, cls = '', tone = 't' }) {
  return (
    <button type="button" className={'sb-item ' + cls + (sub ? ' sub' : '') + (on ? ' on' : '')} onClick={onClick}
      aria-label={label} title={title || label} aria-current={on ? 'page' : undefined}>
      <span className={'sb-ic ' + tone}><Icon size={sub ? 15 : 18}>{icon}</Icon></span><span className="sb-lbl">{label}</span>
    </button>
  )
}

/**
 * Menu latéral gauche.
 *  - ordinateur (> 1179 px) : rail replié (icônes) ou déplié (icônes + noms), poussé à côté du contenu
 *  - tablette (761–1179 px) : rail d'icônes fixe ; déplié, il passe PAR-DESSUS le contenu
 *  - téléphone (≤ 760 px)   : tiroir à gauche uniquement (bouton ☰ de l'en-tête)
 * Toute la navigation est pilotée par App.jsx (page, modal).
 */
export default function Sidebar({
  company, logo, role, vw, page, setPage, modal, setModal,
  railOpen, toggleRail, drawer, setDrawer, artOpen, setArtOpen
}) {
  const phone = vw <= 760
  const overlay = vw <= 1179
  const open = phone ? drawer : railOpen
  const modalType = modal && modal.type

  // fermer après un choix (tiroir téléphone / rail déplié par-dessus le contenu sur tablette)
  const close = () => { if (phone) setDrawer(false); else if (overlay && railOpen) toggleRail() }
  const go = (fn) => () => { fn(); close() }

  // Échap ferme le tiroir / le rail superposé
  const openOverlay = open && overlay
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    if (!openOverlay) return
    const k = (e) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [openOverlay])

  // téléphone : le tiroir bloque le défilement de la page, et le bouton « retour » d'Android le ferme
  useEffect(() => {
    if (!(phone && drawer)) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    let popped = false
    try { window.history.pushState({ sbDrawer: 1 }, '') } catch { /* ignoré */ }
    const onPop = () => { popped = true; setDrawer(false) }
    window.addEventListener('popstate', onPop)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('popstate', onPop)
      try { if (!popped && window.history.state && window.history.state.sbDrawer) window.history.back() } catch { /* ignoré */ }
    }
  }, [phone, drawer, setDrawer])
  // quitter le mode téléphone (rotation…) : on referme le tiroir
  useEffect(() => { if (!phone && drawer) setDrawer(false) }, [phone, drawer, setDrawer])

  const articlesClick = () => {
    if (!open) toggleRail()
    setArtOpen(!open || !artOpen)
  }

  const subs = [['vente', 'Vente'], ['prods', 'Produits'], ['cats', 'Catégories']].filter(([k]) => k === 'vente' || role.cat)
  const showSub = open && (artOpen || SHOP.includes(page))

  return (
    <>
      <div className={'sb-slot' + (open ? ' open' : '')}>
        <div className="sb-back" onClick={close} aria-hidden="true" />
        <nav id="sidebar" className={'sb' + (open ? ' open' : '')} aria-label="Navigation principale">
          <div className="sb-logo" title={company.name}>
            <img src={logo} alt={open ? '' : company.name} />
            <span className="sb-ltxt"><b>{company.name}</b><small>{company.licence}</small></span>
            <button type="button" className="sb-x" aria-label="Fermer le menu" onClick={close}>
              <Icon size={20} sw={2.4}><path d="M6 6l12 12M18 6L6 18" /></Icon>
            </button>
          </div>

          <div className="sb-list">
            <Item label="Accueil" tone="b" icon={<path d="M3 11l9-8 9 8M5 10v10h14V10" />} on={page === 'home'} onClick={go(() => setPage('home'))} />
            <Item label="Dashboard du jour" tone="r" icon={P.plan} on={page === 'dash'} onClick={go(() => setPage('dash'))} />
            {role.ca && <Item label="Dashboard mensuel" tone="v" icon={P.plan} on={page === 'mois'} onClick={go(() => setPage('mois'))} />}
            <div className="sb-sec">Réception</div>
            <Item label="Plannings" tone="v" icon={P.plan} on={page === 'hotel'} onClick={go(() => setPage('hotel'))} />
            <Item label="Plan de table" tone="o" icon={P.plan} on={page === 'resto'} onClick={go(() => setPage('resto'))} />
            <Item label="Vente Comptoir Directe" tone="g" icon={P.vente} on={page === 'vente'} onClick={go(() => setPage('vente'))} />
            <Item label="Notes en cours" tone="b" icon={P.prods} on={page === 'notes'} onClick={go(() => setPage('notes'))} />
            <Item label="Factures en cours" tone="r" icon={P.cats} on={page === 'factures'} onClick={go(() => setPage('factures'))} />
            <Item label="Fichier clients" tone="g" icon={P.clients} on={page === 'clients'} onClick={go(() => setPage('clients'))} />
            <Item label="Types de massage" tone="v" icon={P.th} on={page === 'mtypes'} onClick={go(() => setPage('mtypes'))} />
            <div className="sb-sec">États divers</div>
            {role.ca && <Item label="Encaissements" tone="b" icon={P.pay} on={page === 'pay'} onClick={go(() => setPage('pay'))} />}
            <Item label="Liste réservations" tone="g" icon={P.prods} on={page === 'resas'} onClick={go(() => setPage('resas'))} />
            <Item label="Prévisionnel" tone="m" icon={P.plan} on={page === 'prev'} onClick={go(() => setPage('prev'))} />
            <div className="sb-sec">CA et facturations</div>
            {role.ca && <Item label="CA réalisé et facturé" tone="b" icon={P.pay} on={page === 'carea'} onClick={go(() => setPage('carea'))} />}
            <Item label="Statistiques diverses" tone="r" icon={P.cat} on={page === 'stats'} onClick={go(() => setPage('stats'))} />
            {role.ca && <Item label="Fidélité et primes" tone="o" icon={P.fid} on={page === 'fid'} onClick={go(() => setPage('fid'))} />}
            <div className="sb-sec">Gestion</div>
            <Item label="Employé(e)s" tone="o" icon={P.th} on={page === 'th'} onClick={go(() => setPage('th'))} />
            {role.ca && <Item label="Utilisateurs" tone="t" icon={P.clients} on={page === 'users'} onClick={go(() => setPage('users'))} />}
            {role.cat && <Item label="Produits et tarifs" tone="o" icon={P.cat} on={modalType === 'cat'} onClick={go(() => setModal({ type: 'cat' }))} />}
            <button type="button" className={'sb-item parent' + (SHOP.includes(page) ? ' on' : '')} aria-label="Articles" title="Articles" aria-expanded={showSub} onClick={articlesClick}>
              <span className="sb-ic m"><Icon size={18}>{P.art}</Icon></span>
              <span className="sb-lbl">Articles</span>
              <span className={'sb-chev' + (showSub ? ' up' : '')} aria-hidden="true"><Icon size={16} sw={2.6}><path d="M6 9l6 6 6-6" /></Icon></span>
            </button>
            {showSub && (
              <div className="sb-sub">
                {subs.map(([k, lab]) => <Item key={k} sub label={lab} icon={P[k]} on={page === k} onClick={go(() => setPage(k))} />)}
              </div>
            )}
            <Item label="Maintenance" tone="b" icon={P.set} on={page === 'maint'} onClick={go(() => setPage('maint'))} />
            {role.ca && <Item label="Réglages" tone="t" icon={P.set} on={modalType === 'set'} title="Réglages : numérotation, facture, devises, entreprise, utilisateurs" onClick={go(() => setModal({ type: 'set' }))} />}
          </div>
        </nav>
      </div>
    </>
  )
}
