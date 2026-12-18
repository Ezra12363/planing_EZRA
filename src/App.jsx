import { useRef, useState } from 'react'
import {
  FLAGS, PAY, TH, CL, BK, START, NH, RATE_H, NOW, TIERS, LV, DAYS, DAYCOUNT,
  fmt, ar, pct, hh, tierOf, levelOf
} from './data'

function Icon({ size = 16, sw = 2, children, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      {children}
    </svg>
  )
}

const flagStyle = (k) => ({ background: FLAGS[k].bg })

export default function App() {
  const [s, setS] = useState({
    day: 1, gran: 'h', sort: 'az', filter: 'all', panel: 'summary', tab: 'th',
    selTh: null, selCl: null, tip: null, tipX: 0, tipY: 0, tipTop: 0
  })
  const drag = useRef(null)
  const set = (o) => () => setS((p) => ({ ...p, ...o }))

  const hw = s.gran === 'q' ? 264 : 132
  const laneW = hw * NH
  const sheetW = 340 + laneW
  const clOf = (id) => CL.find((c) => c.id === id)
  const thOf = (id) => TH.find((t) => t.id === id)

  const bkAll = BK.map((b) => ({ ...b, amt: b.d * RATE_H, c: clOf(b.cl), t: thOf(b.th) }))
  const nRes = bkAll.filter((b) => b.st === 'res').length
  const nPaid = bkAll.filter((b) => b.st === 'paid').length
  const nDone = bkAll.filter((b) => b.st === 'done').length
  const caDay = bkAll.reduce((a, b) => a + b.amt, 0)
  const commDay = bkAll.reduce((a, b) => a + (b.amt * TIERS[tierOf(b.t.ca)].rate) / 100, 0)

  const thSorted = TH.slice().sort(
    (a, b) =>
      (a.ok === b.ok ? 0 : a.ok ? -1 : 1) ||
      (s.sort === 'age' ? a.age - b.age : a.name.localeCompare(b.name))
  )
  const laneBg =
    'repeating-linear-gradient(90deg,#D3DBD7 0 1px,transparent 1px ' + hw + 'px)' +
    (s.gran === 'q' ? ',repeating-linear-gradient(90deg,#ECF0EE 0 1px,transparent 1px ' + hw / 4 + 'px)' : '')

  const hours = Array.from({ length: NH }, (_, i) => ({
    label: hh(START + i), cls: START + i === 10 ? 'cur' : ''
  }))
  const footCells = Array.from({ length: NH }, (_, i) => {
    const h = START + i
    const busy = new Set(bkAll.filter((b) => b.s < h + 1 && b.s + b.d > h).map((b) => b.th)).size
    const okCount = TH.filter((t) => t.ok).length
    const ca = bkAll.filter((b) => b.s <= h && b.s + b.d > h).length * RATE_H
    return { free: okCount - busy, busy, ca: ca ? fmt(ca / 1000) + ' k' : '0' }
  })

  const rankTh = TH.filter((t) => t.ok).sort((a, b) => b.ca - a.ca)
  const clView = (c) => {
    const lv = levelOf(c.ca)
    return { lvCls: LV[lv].c, lvName: LV[lv].n, caTxt: ar(c.ca), stamps: c.visits % 10 }
  }
  const rankCl = CL.slice().sort((a, b) => b.ca - a.ca).slice(0, 7)

  // ----- fiche client -----
  let cl = null
  if (s.selCl) {
    const c = clOf(s.selCl)
    const v = clView(c)
    const lv = levelOf(c.ca)
    const st = c.visits % 10
    const nx = LV[lv].next
    const types = ['Massage relaxant', 'Réflexologie', 'Massage thérapeutique']
    const prev = lv ? LV[lv - 1].next : 0
    cl = {
      ...v, c, nat: FLAGS[c.fl].lab, avg: ar(c.ca / c.visits),
      stampList: Array.from({ length: 10 }, (_, i) => ({
        cls: i < st ? 'on' : i === 9 ? 'gift' : '',
        txt: i === 9 ? '−50%' : i < st ? '✓' : String(i + 1)
      })),
      loyalMsg:
        st === 0
          ? 'Carte complète : 1 massage à −50 % disponible.'
          : 'Encore ' + (10 - st) + ' massage' + (10 - st > 1 ? 's' : '') + ' pour obtenir −50 % sur le 10e.',
      nextLevel:
        LV[lv].adv + (nx ? ' Il reste ' + ar(nx - c.ca) + ' pour passer au niveau ' + LV[lv + 1].n + '.' : ''),
      lvPct: nx ? Math.max(4, Math.min(100, ((c.ca - prev) / (nx - prev)) * 100)) : 100,
      hist: ['12/12', '05/12', '28/11'].map((d, i) => ({
        date: d, type: types[i], amt: fmt((i === 1 ? 2 : 1) * RATE_H),
        payCls: PAY[c.fav].c, payTxt: PAY[c.fav].t
      }))
    }
  }

  // ----- fiche thérapeute -----
  let th = null
  if (s.selTh) {
    const t = thOf(s.selTh)
    const k = tierOf(t.ca)
    const tr = TIERS[k]
    const nxt = TIERS[k + 1]
    th = {
      t, k, tr, nat: FLAGS[t.fl].lab, stat: t.ok ? 'Disponible' : 'Ne travaille pas',
      commTxt: ar((t.ca * tr.rate) / 100),
      pct: Math.min(t.ca / 5000000, 1) * 100,
      nextMsg: nxt
        ? 'Encore ' + ar(nxt.from - t.ca) + ' pour passer à ' + pct(nxt.rate) +
          (nxt.prime ? ' et gagner une prime de ' + ar(nxt.prime) : '') +
          '. Gain estimé sur ce CA : ' + ar((t.ca * (tr.rate - nxt.rate)) / 100) + '.'
        : 'Palier maximum atteint : commission réduite à ' + pct(tr.rate) + ' et prime de ' + ar(tr.prime) + ' acquise ce mois-ci.'
    }
  }

  // ----- infobulle -----
  let tip = null
  if (s.tip) {
    const b = bkAll.find((x) => x.id === s.tip)
    const p = b.pay ? PAY[b.pay] : null
    tip = {
      c: b.c, q: b.q, km: b.km, time: hh(b.s) + ' – ' + hh(b.s + b.d), type: b.type, th: b.t.name,
      calc: b.d + ' h × ' + fmt(RATE_H), amt: ar(b.amt),
      pay: p ? p.n + (b.st === 'res' ? '' : ' · payé') : 'En attente de paiement',
      cum: ar(b.c.ca), lv: LV[levelOf(b.c.ca)].n
    }
  }
  const above = s.tipY + 270 > window.innerHeight
  const tx = Math.min(s.tipX, window.innerWidth - 316)
  const tipStyle = {
    left: Math.max(8, tx), top: above ? s.tipTop - 6 : s.tipY + 6,
    transform: above ? 'translateY(-100%)' : 'none'
  }

  const d = DAYS[s.day]
  const isClient = s.panel === 'client' && !!cl
  const isTher = s.panel === 'therapist' && !!th
  const on = (cond) => (cond ? 'on' : '')

  const dragStart = (e) => {
    if (e.button !== 0 || (e.target.closest && e.target.closest('[data-booking]'))) return
    const el = e.currentTarget
    drag.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, el }
    el.style.cursor = 'grabbing'
  }
  const dragMove = (e) => {
    const g = drag.current
    if (!g) return
    g.el.scrollLeft = g.l - (e.clientX - g.x)
    g.el.scrollTop = g.t - (e.clientY - g.y)
  }
  const dragEnd = () => {
    if (drag.current) {
      drag.current.el.style.cursor = ''
      drag.current = null
    }
  }

  const BackBtn = () => (
    <button className="back" onClick={set({ panel: 'summary', tip: null })}>
      <Icon size={14} sw={2.6}><path d="M15 5l-7 7 7 7" /></Icon>Retour au cumul
    </button>
  )

  return (
    <>
      <div className="app">
        <nav className="rail" aria-label="Navigation admin">
          <div className="logo" aria-hidden="true">MB</div>
          <button className="rbtn on" aria-label="Planning" title="Planning">
            <Icon size={22}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>
          </button>
          <button className="rbtn" aria-label="Fichier clients" title="Fichier clients">
            <Icon size={22}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></Icon>
          </button>
          <button className="rbtn" aria-label="Thérapeutes" title="Thérapeutes">
            <Icon size={22}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M18 14c2.4.3 3.8 2.2 3.8 5" /></Icon>
          </button>
          <button className="rbtn" aria-label="Paiements" title="Paiements">
            <Icon size={22}><rect x="2.5" y="6" width="19" height="13" rx="2" /><path d="M2.5 10h19M6.5 15h4" /></Icon>
          </button>
          <button className="rbtn" aria-label="Fidélité et primes" title="Fidélité et primes">
            <Icon size={22}><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v8h14v-8M12 8c-2-4-6-3-5 0 .5 1.4 3 1 5 0zM12 8c2-4 6-3 5 0-.5 1.4-3 1-5 0z" /></Icon>
          </button>
          <button className="rbtn" aria-label="Réglages" title="Réglages">
            <Icon size={22}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Icon>
          </button>
        </nav>

        <div className="main">
          <header className="top">
            <div className="brand">Mada Bien-être<small>Admin · Massage à domicile</small></div>
            <label className="search">
              <Icon sw={2.2}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Icon>
              <input type="search" placeholder="Rechercher client, thérapeute, quartier" aria-label="Rechercher" />
            </label>
            <div className="kpis">
              <div className="kpi"><b>{nRes}</b><span>À payer</span></div>
              <div className="kpi"><b>{nPaid}</b><span>Payées</span></div>
              <div className="kpi"><b>{nDone}</b><span>Terminées</span></div>
              <div className="kpi"><b>{ar(caDay)}</b><span>CA du jour</span></div>
            </div>
            <div className="clock">Jeudi 17 décembre 26<b>10:30</b></div>
            <div className="user"><span className="avatar">A</span>admin</div>
          </header>

          <div className="content">
            <section className="plan" aria-label="Planning">
              <div className="tools">
                <h1>
                  Planning des thérapeutes
                  <small>{d[0]} {d[1]}/26 · {TH.length} thérapeutes · {TH.filter((t) => t.ok).length} disponibles aujourd'hui</small>
                </h1>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button className="ibtn" onClick={() => setS((p) => ({ ...p, day: Math.max(0, p.day - 1) }))} aria-label="Jour précédent">
                    <Icon sw={2.4}><path d="M15 5l-7 7 7 7" /></Icon>
                  </button>
                  <button className="ibtn" onClick={set({ day: 1 })}>Aujourd'hui</button>
                  <button className="ibtn" aria-label="Choisir une date dans le calendrier">
                    <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>
                  </button>
                  <button className="ibtn" onClick={() => setS((p) => ({ ...p, day: Math.min(6, p.day + 1) }))} aria-label="Jour suivant">
                    <Icon sw={2.4}><path d="M9 5l7 7-7 7" /></Icon>
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="lbl">Pas</span>
                  <div className="seg">
                    <button className={on(s.gran === 'h')} aria-pressed={s.gran === 'h'} onClick={set({ gran: 'h' })}>1 h</button>
                    <button className={on(s.gran === 'q')} aria-pressed={s.gran === 'q'} onClick={set({ gran: 'q' })}>15 min</button>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="lbl">Tri</span>
                  <div className="seg">
                    <button className={on(s.sort === 'az')} aria-pressed={s.sort === 'az'} onClick={set({ sort: 'az' })}>A–Z</button>
                    <button className={on(s.sort === 'age')} aria-pressed={s.sort === 'age'} onClick={set({ sort: 'age' })}>Âge</button>
                  </div>
                </div>
              </div>

              <div className="days" role="group" aria-label="Choisir le jour">
                {DAYS.map((dd, i) => (
                  <button
                    key={i}
                    className={'day ' + (i === s.day ? 'on' : i === 3 || i === 4 ? 'we' : '')}
                    onClick={set({ day: i })}
                    aria-pressed={i === s.day}
                  >
                    <b>{dd[0] + ' ' + dd[1]}</b>
                    <span>{(i === 1 ? bkAll.length : DAYCOUNT[i]) + ' réservations'}</span>
                  </button>
                ))}
              </div>

              <div className="legend">
                <span className="lbl">Statut</span>
                <button className={'fchip ' + on(s.filter === 'all')} onClick={set({ filter: 'all' })}>Tous</button>
                <button className={'fchip ' + on(s.filter === 'res')} onClick={set({ filter: 'res' })}>
                  <span className="lg"><span className="sw" style={{ background: '#E4E8EB', borderColor: '#7C8896' }} />Réservé (à payer)</span>
                </button>
                <button className={'fchip ' + on(s.filter === 'paid')} onClick={set({ filter: 'paid' })}>
                  <span className="lg"><span className="sw" style={{ background: '#CBEBD9', borderColor: '#247447' }} />Payé</span>
                </button>
                <button className={'fchip ' + on(s.filter === 'done')} onClick={set({ filter: 'done' })}>
                  <span className="lg"><span className="sw" style={{ background: '#D5E3F5', borderColor: '#3F6FB0' }} />Terminé</span>
                </button>
                <span className="lg"><span className="sw" style={{ background: '#fff' }} />Libre</span>
                <span className="lg"><span className="sw" style={{ background: 'repeating-linear-gradient(135deg,#CFD6D2 0 4px,#E3E8E5 4px 8px)' }} />Ne travaille pas</span>
              </div>
              <div className="legend">
                <span className="lbl">Paiement</span>
                <span className="lg"><span className="pay mv">MV</span>MVola</span>
                <span className="lg"><span className="pay om">OM</span>Orange Money</span>
                <span className="lg"><span className="pay at">AT</span>Airtel Money</span>
                <span className="lg"><span className="pay vs">VISA</span>Carte</span>
                <span className="lg"><span className="pay ca">Ar</span>Espèces</span>
                <span className="hint">
                  <Icon><rect x="6" y="2.5" width="12" height="19" rx="6" /><path d="M12 7v4" /></Icon>
                  Molette ou glisser pour défiler le planning
                </span>
              </div>

              <div
                className="scroller"
                onMouseDown={dragStart}
                onMouseMove={dragMove}
                onMouseUp={dragEnd}
                onMouseLeave={dragEnd}
                tabIndex={0}
                role="region"
                aria-label="Planning défilant, thérapeutes par heure"
              >
                <div className="sheet" style={{ width: sheetW }}>
                  <div className="hrow">
                    <div className="left">
                      <div className="hl-name">Thérapeute</div>
                      <div className="hl-ok">OK</div>
                      <div className="hl-ca">CA jour</div>
                    </div>
                    <div className="hours">
                      {hours.map((h, i) => (
                        <div key={i} className={'hcell ' + h.cls} style={{ width: hw }}>
                          <span>{h.label}</span>
                          {s.gran === 'q' && <span className="qs"><span>15</span><span>30</span><span>45</span></span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rows">
                    <div className="nowline" style={{ left: 340 + (NOW - START) * hw }}><i>10H30</i></div>
                    {thSorted.map((t) => {
                      const mine = bkAll.filter((b) => b.th === t.id)
                      return (
                        <div className="row" key={t.id}>
                          <div className="left">
                            <button className="c-name" onClick={set({ panel: 'therapist', selTh: t.id })} aria-label={'Fiche de ' + t.name}>
                              <span className="flag" style={flagStyle(t.fl)} title={FLAGS[t.fl].n} />
                              <span className="nm"><b>{t.name}</b><small>{t.age + ' ans'}</small></span>
                            </button>
                            <div className="c-ok"><span className={'dot ' + (t.ok ? 'y' : 'n')} />{t.ok ? 'OK' : 'NON'}</div>
                            <div className="c-ca">{fmt(mine.reduce((a, b) => a + b.amt, 0))}<small>{mine.length + ' rés.'}</small></div>
                          </div>
                          <div className="lane" style={{ width: laneW, backgroundImage: laneBg }}>
                            {!t.ok && (
                              <div className="off">
                                <Icon sw={2.2}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></Icon>
                                Ne travaille pas aujourd'hui
                              </div>
                            )}
                            {mine.map((b) => {
                              const p = b.pay ? PAY[b.pay] : null
                              return (
                                <button
                                  key={b.id}
                                  className={'blk ' + b.st + (s.filter !== 'all' && s.filter !== b.st ? ' dim' : '')}
                                  data-booking="1"
                                  style={{ left: (b.s - START) * hw + 2, width: b.d * hw - 4 }}
                                  onClick={set({ panel: 'client', selCl: b.cl, tip: null })}
                                  onMouseEnter={(e) => {
                                    const r = e.currentTarget.getBoundingClientRect()
                                    setS((q) => ({ ...q, tip: b.id, tipX: r.left, tipY: r.bottom, tipTop: r.top }))
                                  }}
                                  onMouseLeave={set({ tip: null })}
                                  aria-label={b.c.name + ', ' + b.q + ', ' + hh(b.s) + ' à ' + hh(b.s + b.d) + ', ' + ar(b.amt)}
                                >
                                  <span className="l1">
                                    <Icon size={11} sw={2.4}><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon>
                                    <span>{b.q}</span>
                                    {b.st === 'done' && (
                                      <Icon size={12} sw={3} style={{ marginLeft: 'auto' }}><path d="M5 12l4.5 4.5L19 7" /></Icon>
                                    )}
                                  </span>
                                  <span className="l2"><span className="flag sm" style={flagStyle(b.c.fl)} /><span className="t">{b.c.name}</span></span>
                                  <span className="l3">
                                    <span>{fmt(b.amt)}</span>
                                    <span className={'pay ' + (p ? p.c : 'np')} title={p ? p.n : 'Paiement en attente'}>{p ? p.t : 'À payer'}</span>
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="foot">
                    <div className="frow">
                      <div className="left">Thérapeutes libres / occupées</div>
                      <div className="hours">
                        {footCells.map((f, i) => (
                          <div className="fcell" key={i} style={{ width: hw }}>
                            <span className="pill g" title="Libres">{f.free}</span>
                            <span className="pill b" title="Occupées">{f.busy}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="frow">
                      <div className="left">CA par heure</div>
                      <div className="hours">
                        {footCells.map((f, i) => (
                          <div className="fcell" key={i} style={{ width: hw }}>
                            <span className="pill c">{f.ca}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <aside className="side" aria-label="Détails">
              {s.panel === 'summary' && (
                <>
                  <div className="sp-h"><h2>Cumul du chiffre d'affaires</h2></div>
                  <div className="stat3">
                    <div className="stat"><b>{ar(caDay)}</b><span>CA du jour</span></div>
                    <div className="stat"><b>{ar(commDay)}</b><span>Commission du jour</span></div>
                    <div className="stat"><b>{bkAll.length}</b><span>Réservations</span></div>
                  </div>
                  <div className="tabs" role="tablist">
                    <button className={on(s.tab === 'th')} onClick={set({ tab: 'th' })} role="tab" aria-selected={s.tab === 'th'}>Par thérapeute</button>
                    <button className={on(s.tab === 'cl')} onClick={set({ tab: 'cl' })} role="tab" aria-selected={s.tab === 'cl'}>Par client</button>
                  </div>
                  {s.tab === 'th' && (
                    <>
                      <p className="note">CA du mois. Quand le thérapeute atteint un palier, sa commission baisse et une prime peut s'ajouter.</p>
                      {rankTh.map((t, i) => {
                        const k = tierOf(t.ca)
                        return (
                          <button className="li" key={t.id} onClick={set({ panel: 'therapist', selTh: t.id })}>
                            <span className="r1">
                              <span className="rk">{i + 1}</span>
                              <span className="flag" style={flagStyle(t.fl)} title={FLAGS[t.fl].n} />
                              <span className="nm">{t.name}</span>
                              <span className={'chip t' + (k + 1)}>{pct(TIERS[k].rate)}</span>
                              <span className="am">{ar(t.ca)}</span>
                            </span>
                            <span className="bar">
                              <i style={{ width: Math.min(t.ca / 5000000, 1) * 100 + '%' }} />
                              <u style={{ left: '40%' }} /><u style={{ left: '80%' }} />
                            </span>
                          </button>
                        )
                      })}
                    </>
                  )}
                  {s.tab === 'cl' && (
                    <>
                      <p className="note">CA cumulé depuis l'inscription. Le niveau de la carte de fidélité suit ce cumul.</p>
                      {rankCl.map((c, i) => {
                        const v = clView(c)
                        return (
                          <button className="li" key={c.id} onClick={set({ panel: 'client', selCl: c.id })}>
                            <span className="r1">
                              <span className="rk">{i + 1}</span>
                              <span className="flag" style={flagStyle(c.fl)} title={FLAGS[c.fl].n} />
                              <span className="nm">{c.name}</span>
                              <span className={'chip ' + v.lvCls}>{v.lvName}</span>
                              <span className="am">{v.caTxt}</span>
                            </span>
                            <span className="note">{c.visits} massages · tampons {v.stamps}/10</span>
                          </button>
                        )
                      })}
                    </>
                  )}
                </>
              )}

              {isClient && (
                <>
                  <BackBtn />
                  <div className="pf">
                    <span className="flag lg" style={flagStyle(cl.c.fl)} title={FLAGS[cl.c.fl].n} />
                    <div><h2>{cl.c.name}</h2><small>{cl.nat} · {cl.c.tel}</small></div>
                  </div>
                  <div className="stat3">
                    <div className="stat"><b>{cl.caTxt}</b><span>CA cumulé</span></div>
                    <div className="stat"><b>{cl.c.visits}</b><span>Massages</span></div>
                    <div className="stat"><b>{cl.avg}</b><span>Panier moyen</span></div>
                  </div>
                  <div className="loyal">
                    <div className="hd"><span>Carte de fidélité</span><span className={'chip ' + cl.lvCls}>{cl.lvName}</span></div>
                    <div className="stamps">
                      {cl.stampList.map((st, i) => <div key={i} className={'st ' + st.cls}>{st.txt}</div>)}
                    </div>
                    <p style={{ fontSize: 12, color: '#CFE8DA', lineHeight: 1.45 }}>{cl.loyalMsg}</p>
                  </div>
                  <div className="card">
                    <h3>Niveau et avantages</h3>
                    <p className="note">{cl.nextLevel}</p>
                    <div className="bar"><i style={{ width: cl.lvPct + '%' }} /></div>
                  </div>
                  <div className="card">
                    <h3>Dernières réservations</h3>
                    {cl.hist.map((h, i) => (
                      <div className="hist" key={i}>
                        <b>{h.date}</b><span className="gr">{h.type}</span><b>{h.amt}</b>
                        <span className={'pay ' + h.payCls}>{h.payTxt}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn pr" style={{ flex: 1 }}>Appeler</button>
                    <button className="btn" style={{ flex: 1 }}>Ouvrir la fiche</button>
                  </div>
                </>
              )}

              {isTher && (
                <>
                  <BackBtn />
                  <div className="pf">
                    <span className="flag lg" style={flagStyle(th.t.fl)} title={FLAGS[th.t.fl].n} />
                    <div><h2>{th.t.name}</h2><small>{th.t.age} ans · {th.nat} · {th.stat}</small></div>
                  </div>
                  <div className="stat3">
                    <div className="stat"><b>{ar(th.t.ca)}</b><span>CA du mois</span></div>
                    <div className="stat"><b>{th.t.n}</b><span>Massages</span></div>
                    <div className="stat"><b>{th.commTxt}</b><span>Commission du mois</span></div>
                  </div>
                  <div className="card">
                    <h3>Objectif mensuel</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={'chip t' + (th.k + 1)}>Commission {pct(th.tr.rate)}</span>
                      <span className="chip t3" style={{ display: th.tr.prime ? 'inline-flex' : 'none' }}>Prime {ar(th.tr.prime)}</span>
                    </div>
                    <div className="bar" style={{ marginTop: 6 }}>
                      <i style={{ width: th.pct + '%' }} /><u style={{ left: '40%' }} /><u style={{ left: '80%' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                      <span>0</span><span>2 M</span><span>4 M</span><span>5 M</span>
                    </div>
                    <p className="note">{th.nextMsg}</p>
                  </div>
                  <div className="card">
                    <h3>Paliers de commission</h3>
                    {TIERS.map((p, i) => (
                      <div className={'tier ' + (i === th.k ? 'on' : '')} key={i}>
                        <span>{p.label}</span><b>{p.seuil}</b><b>{pct(p.rate)}</b>
                        <span>{p.prime ? '+ ' + ar(p.prime) : 'Pas de prime'}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn pr" style={{ flex: 1 }}>Voir son planning</button>
                    <button className="btn" style={{ flex: 1 }}>Marquer absente</button>
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      </div>

      {tip && (
        <div className="tip" style={tipStyle} role="tooltip">
          <div className="tn"><span className="flag" style={flagStyle(tip.c.fl)} />{tip.c.name}</div>
          <div className="rw"><span>Nationalité</span><b>{FLAGS[tip.c.fl].lab}</b></div>
          <div className="rw"><span>Position</span><b>{tip.q} · {tip.km}</b></div>
          <div className="rw"><span>Horaire</span><b>{tip.time}</b></div>
          <div className="rw"><span>Soin</span><b>{tip.type}</b></div>
          <div className="rw"><span>Thérapeute</span><b>{tip.th}</b></div>
          <hr />
          <div className="rw"><span>Montant ({tip.calc})</span><b>{tip.amt}</b></div>
          <div className="rw"><span>Paiement</span><b>{tip.pay}</b></div>
          <div className="rw"><span>CA cumulé client</span><b>{tip.cum} · {tip.lv}</b></div>
        </div>
      )}
    </>
  )
}
