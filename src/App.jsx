import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  FLAGS, PAY, START, END, NH, NOON, ZOOM, PAS, STATUS, SORTS, TIERS, LV, ROLES, USERS0, ACTS, hh,
  fmt, num, ar, pct, tm, tmc, durTxt, docNo, tkNo, resNo, SETTINGS0, EMPLOYEES0, tierOf, levelOf, mgNow, addDays, dayInfo, VIEWS, viewRange, mondayOf, MONTHS,
  totals, syncMain, bookingAmt, lineFields, newId, seedDb, migrateDb, COUNTER_ID, COUNTER_CL
} from './data'
import BookingModal from './components/BookingModal'
import CatalogModal from './components/CatalogModal'
import BlockModal, { periodOf } from './components/BlockModal'
import SettingsModal from './components/SettingsModal'
import Login from './components/Login'
import zebu from './assets/zebutech.png'
import Tip from './components/Tip'
import Shop from './components/Shop'
import Pages from './components/Pages'
import { withDemo } from './demo'
import { CalendarPop, ViewMenu } from './components/Pops'
import { backdrop } from './components/backdrop'
import PeriodView, { withAmt } from './components/PeriodView'
import { CURRENCIES, CUR_FLAGS, setCurrency, useCurrency, refreshRates } from './currency'

const KEY = 'planning-therapeutes-v4'
// Numérotation CONTINUE : le compteur ne repart jamais à zéro, seule l'année change (2026 → 2027)
const flatCounters = (c) => {
  const o = { tk: 0, fct: 0, res: 0 }
  Object.entries(c || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object') { o.tk = Math.max(o.tk, v.tk || 0); o.fct = Math.max(o.fct, v.fct || 0) }   // anciens compteurs par année
    else if (k in o) o[k] = Math.max(o[k], +v || 0)
  })
  return o
}
// N° de réservation : le prochain numéro libre (jamais réutilisé, même après annulation)
const nextResNo = (d) => Math.max((d.counters && d.counters.res) || 0, ...d.bks.map((x) => x.no || 0)) + 1
// anciennes données : compteurs continus, réglages par défaut, n° de réservation chronologiques
const withResNos = (o) => {
  const c = flatCounters(o.counters)
  let n = Math.max(c.res, ...o.bks.map((x) => x.no || 0))
  const nos = new Map()
  ;[...o.bks].filter((x) => !x.no).sort((a, b) => (a.date + String(1e5 + a.sm)).localeCompare(b.date + String(1e5 + b.sm))).forEach((x) => nos.set(x.id, ++n))
  c.res = n
  const settings = { ...SETTINGS0, ...o.settings, company: { ...SETTINGS0.company, ...(o.settings || {}).company } }
  return { ...o, counters: c, settings, bks: o.bks.map((x) => ({ ...x, no: x.no || nos.get(x.id), noYear: x.noYear || +String(x.date).slice(0, 4) })) }
}
const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && o.v === 4 ? migrateDb(withResNos(o)) : null } catch { return null } }
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)) } catch { /* stockage indisponible */ } }

const SHOP = ['vente', 'prods', 'cats']
const norm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const parseTime = (v) => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0) }
const Field2 = ({ label, children }) => <div className="fld"><label>{label}</label>{children}</div>

function Icon({ size = 16, sw = 2, children, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      {children}
    </svg>
  )
}
const flagStyle = (k) => ({ background: FLAGS[k].bg })
const AV = ['#2E7D5B', '#3F6FB0', '#B58A2A', '#8A4FA0', '#C9524A', '#2A8C99']
const NEXT_ST = { res: 'arr', pay: 'arr', arr: 'done' }
const TOMORROW_OK = ['res', 'pay']       // dupliquer / déplacer vers un autre jour : Jaune et Bleue seulement
const STEPS = [1, 5, 10, 15, 30, 60]
// pas visible des graduations selon le zoom
const visStep = (pas, ppm, min) => STEPS.find((x) => x >= pas && x % pas === 0 && x * ppm >= min) || 60

// pas des traits : au plus 15 min, même quand le pas de réservation est de 1 h
const gridStep = (pas, ppm) => Math.min(visStep(pas, ppm, 5), 15)

function HourCell({ label, cur, hw, pas, pm, part }) {
  const ppm = hw / 60
  const ticks = []
  const vs = gridStep(pas, ppm)
  const ls = STEPS.find((x) => x >= vs && x % vs === 0 && x * ppm >= 32) || 60
  for (let m = vs; m < 60; m += vs) ticks.push({ m, lab: ls < 60 && m % ls === 0 })
  return (
    <div className={'hcell ' + (pm ? 'pm' : 'am') + (cur ? ' nowh' : '') + (part === 'Après-midi' ? ' noon' : '')} style={{ width: hw }}>
      <span className="hl">{label}</span>
      {part ? <em className={'part ' + (pm ? 'pm' : 'am')}>{part}</em> : null}
      {ticks.map((k) => (
        <i key={k.m} className={'tk' + (k.lab ? ' lab' : '')} style={{ left: k.m * ppm }}>{k.lab ? k.m : ''}</i>
      ))}
    </div>
  )
}

function Planning({ me, users, setUsers, onLogout }) {
  const role = ROLES[me.role]
  const [railOpen, setRailOpen] = useState(() => { try { const v = localStorage.getItem('rail-open'); return v === null ? window.innerWidth > 1179 : v === '1' } catch { return false } })
  const [artOpen, setArtOpen] = useState(false)
  const [page, setPage] = useState(null)          // null = planning
  const toggleRail = () => setRailOpen((v) => { try { localStorage.setItem('rail-open', v ? '0' : '1') } catch { /* ignoré */ } return !v })
  const canCA = role.ca
  // ----- adaptation à l'écran (téléphone / tablette) -----
  const curCode = useCurrency()            // re-rend tout le planning quand la devise change
  const [vw, setVw] = useState(() => window.innerWidth)
  useEffect(() => {
    const f = () => setVw(window.innerWidth)
    window.addEventListener('resize', f)
    window.addEventListener('orientationchange', f)
    return () => { window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f) }
  }, [])
  const compact = vw <= 900                  // colonne des thérapeutes réduite (tablette portrait / téléphone)
  const phone = vw <= 760
  const showCA = canCA && !compact
  const NW = compact ? 118 : 196, OKW = compact ? 36 : 52, CAW = 92
  const LEFT = NW + OKW + (showCA ? CAW : 0)   // largeur de la colonne des thérapeutes
  const [clock, setClock] = useState(mgNow)
  const [db, setDb] = useState(() => withDemo(load() || seedDb(mgNow().iso, mgNow().min), mgNow().iso))
  const [s, setS] = useState({
    date: mgNow().iso, mode: 'jour', view: 'sem', vs: viewRange('sem', mgNow().iso).start, pas: 60, sort: 'az', filter: 'all', panel: 'summary', tab: 'th',
    selTh: null, selCl: null, tip: null, tipR: null
  })
  const [pop, setPop] = useState(null)
  const [optOpen, setOptOpen] = useState(false)   // téléphone : options (pas, zoom, tri, filtres) repliées par défaut
  const [calM, setCalM] = useState(null)
  const [zoom, setZoom] = useState(ZOOM.def)
  const [drag, setDrag] = useState(null)
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const [sq, setSq] = useState('')             // recherche : client, thérapeute, quartier, n° de réservation / ticket
  const [sOpen, setSOpen] = useState(false)
  const [sHi, setSHi] = useState(0)
  const [hiBk, setHiBk] = useState(null)       // réservation trouvée (clignote quelques secondes)
  const dragRef = useRef(null)
  const panRef = useRef(null)
  const scrollRef = useRef(null)
  const rowsRef = useRef(null)
  const anchorRef = useRef(null)
  const zoomFn = useRef(null)
  const lpRef = useRef(null)            // minuteur d'appui long (tactile)
  const pinchRef = useRef(null)         // pincement à deux doigts (zoom)
  const lastTouchRef = useRef(0)        // dernier évènement tactile (ignore les souris émulées)
  const tapRef = useRef({ k: '', t: 0, x: 0 })
  const laneDown = useRef(null)

  useEffect(() => save(db), [db])
  useEffect(() => { refreshRates() }, [])        // taux de change du jour (si le mode automatique est actif)
  useEffect(() => { const i = setInterval(() => setClock(mgNow()), 20000); return () => clearInterval(i) }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && dragRef.current) { dragRef.current = null; setDrag(null) } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const flash = (msg, kind = 'ok') => setToast({ msg, kind, k: Date.now() })
  const set = (o) => () => setS((p) => ({ ...p, ...o }))

  // ----- jours (heure de Madagascar) -----
  const rng = viewRange(s.view, s.vs)
  const days = useMemo(() => Array.from({ length: rng.n }, (_, i) => dayInfo(addDays(s.vs, i))), [s.vs, rng.n])
  const day = dayInfo(s.date)
  const isToday = s.date === clock.iso
  const countBy = useMemo(() => {
    const m = {}
    for (const b of db.bks) m[b.date] = (m[b.date] || 0) + 1
    return m
  }, [db.bks])
  const goDate = (iso) => setS((p) => {
    const r = viewRange(p.view, p.vs)
    const inside = iso >= p.vs && iso < addDays(p.vs, r.n)
    return { ...p, mode: 'jour', date: iso, tip: null, selBk: null, vs: inside ? p.vs : viewRange(p.view, iso).start }
  })
  // choisir un filtre (ou une semaine / un mois) affiche TOUTE la période dans le planning
  const showPeriod = (v, iso) => setS((p) => {
    let d = iso || p.date
    const r = viewRange(v, d)
    if (iso && clock.iso >= r.start && clock.iso < addDays(r.start, r.n)) d = clock.iso   // période en cours : on reste sur aujourd'hui
    return { ...p, mode: 'periode', view: v, date: d, vs: r.start, tip: null, selBk: null }
  })
  const setView = (v) => { showPeriod(v); setPop(null) }
  // ‹ › et « Aujourd'hui » : jour par jour en vue jour, période par période en vue période
  const shiftPeriod = (dir) => setS((p) => {
    const r = viewRange(p.view, p.vs)
    const weeks = ['sem', 'q15', 's21'].includes(p.view)
    const target = weeks ? addDays(p.vs, dir * Math.floor(r.n / 7) * 7) : dir > 0 ? addDays(p.vs, r.n) : addDays(p.vs, -1)
    const nr = viewRange(p.view, target)
    const date = clock.iso >= nr.start && clock.iso < addDays(nr.start, nr.n) ? clock.iso : nr.start
    return { ...p, vs: nr.start, date }
  })
  const step = (dir) => (s.mode === 'periode' ? shiftPeriod(dir) : goDate(addDays(s.date, dir)))
  const goToday = () => (s.mode === 'periode' ? showPeriod(s.view, clock.iso) : goDate(clock.iso))
  const openPop = (type, e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const w = type === 'cal' ? 312 : 290, h = type === 'cal' ? 380 : 420
    setPop({ type, x: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), y: Math.max(8, Math.min(r.bottom + 6, window.innerHeight - h - 8)) })
    if (type === 'cal') { const [y, m] = s.date.split('-').map(Number); setCalM({ y, m }) }
  }
  useEffect(() => {
    if (!pop) return
    const k = (e) => { if (e.key === 'Escape') setPop(null) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [pop])
  const daysRef = useRef(null)
  useEffect(() => {
    const c = daysRef.current, b = c && c.querySelector('.day.on')
    if (b) c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2
  }, [s.date, s.vs, s.view])

  // ----- géométrie -----
  const hw = zoom, ppm = zoom / 60
  const laneW = hw * NH
  const sheetW = LEFT + laneW
  const clOf = (id) => db.clients.find((c) => c.id === id)
  const thOf = (id) => db.th.find((t) => t.id === id)

  // ----- tri des thérapeutes (celles qui travaillent d'abord) -----
  const cmp = {
    az: (a, b) => a.name.localeCompare(b.name),
    za: (a, b) => b.name.localeCompare(a.name),
    'age+': (a, b) => a.age - b.age || a.name.localeCompare(b.name),
    'age-': (a, b) => b.age - a.age || a.name.localeCompare(b.name)
  }[s.sort]
  const thSorted = db.th.slice().sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1) || cmp(a, b))
  const nTh = thSorted.length
  const rowIdx = Object.fromEntries(thSorted.map((t, i) => [t.id, i]))
  const nOk = db.th.filter((t) => t.ok).length
  const nOff = nTh - nOk

  // ----- réservations du jour (avec l'état de glisser-déposer en cours) -----
  const eff = (b) => (drag && drag.id === b.id ? { ...b, sm: drag.sm, dm: drag.dm, th: drag.th } : b)
  const bkAll = db.bks.filter((b) => b.date === day.iso).map((b) => {
    const e = eff(b)
    return { ...e, amt: bookingAmt(e), c: clOf(e.cl), t: thOf(e.th), type: e.lines[0] ? e.lines[0].label : '—', bad: !!(drag && drag.id === b.id && !drag.valid) }
  })
  const isPer = s.mode === 'periode'
  const perEnd = addDays(s.vs, rng.n - 1)
  const perBks = isPer ? withAmt(db.bks.filter((b) => b.date >= s.vs && b.date <= perEnd), (id) => db.clients.find((c) => c.id === id)) : []
  const shownBks = isPer ? perBks : bkAll        // les compteurs suivent ce qui est affiché
  const perLabel = 'du ' + dayInfo(s.vs).full + ' au ' + dayInfo(perEnd).full
  const viewName = (VIEWS.find((v) => v.k === s.view) || VIEWS[0]).l
  const nRes = shownBks.filter((b) => b.st === 'res').length
  const nPaid = shownBks.filter((b) => b.st === 'pay').length
  const nArr = shownBks.filter((b) => b.st === 'arr').length
  const nDone = shownBks.filter((b) => b.st === 'done').length
  const nUnpaid = shownBks.filter((b) => !b.pay).length
  // DISPO = thérapeutes OK sans réservation : à l'instant même (aujourd'hui) ou toute la journée (autre jour)
  const busyNow = new Set([
    ...bkAll.filter((b) => !isToday || (b.sm <= clock.min && clock.min < b.sm + b.dm)).map((b) => b.th),
    ...(db.blocks || []).filter((x) => day.iso >= x.from && day.iso <= x.to && (isToday ? x.sm <= clock.min && clock.min < x.em : x.sm <= START * 60 && x.em >= END * 60)).map((x) => x.th)
  ])
  const nDispo = db.th.filter((t) => t.ok && !busyNow.has(t.id)).length
  const salesDay = (db.sales || []).filter((x) => x.date === day.iso)
  const salesShown = isPer ? (db.sales || []).filter((x) => x.date >= s.vs && x.date <= perEnd) : salesDay
  const caDay = shownBks.reduce((a, b) => a + b.amt, 0) + salesShown.reduce((a, x) => a + totals(x.lines).ttc, 0)
  const commDay = shownBks.reduce((a, b) => a + (b.amt * TIERS[tierOf((thOf(b.th) || {}).ca || 0)].rate) / 100, 0)

  // fond de ligne : repère de midi et après-midi
  const laneBg = useMemo(() => {
    const noon = (NOON - START * 60) * ppm
    return 'linear-gradient(90deg,transparent ' + (noon - 1) + 'px,#6F8FD0 ' + (noon - 1) + 'px,#6F8FD0 ' + (noon + 1) + 'px,rgba(96,130,200,.07) ' + (noon + 1) + 'px)'
  }, [ppm])

  // traits verticaux : de vrais éléments, car les dégradés de 1px disparaissent selon le zoom
  const gridLines = useMemo(() => {
    const sub = gridStep(s.pas, ppm)
    const lines = []
    for (let m = 0; m <= NH * 60; m += sub) {
      lines.push(<i key={m} className={'vl' + (m % 60 === 0 ? ' h' : m % 30 === 0 ? ' half' : '')} style={{ left: m * ppm }} aria-hidden="true" />)
    }
    return lines
  }, [s.pas, ppm])

  const curH = isToday ? Math.floor(clock.min / 60) : -1
  const footCells = Array.from({ length: NH }, (_, i) => {
    const a = (START + i) * 60, z = a + 60
    const ov = bkAll.filter((b) => b.sm < z && b.sm + b.dm > a)
    const busy = new Set(ov.map((b) => b.th)).size
    const ca = ov.reduce((t, b) => t + (b.amt * (Math.min(z, b.sm + b.dm) - Math.max(a, b.sm))) / b.dm, 0)
    return { free: nOk - busy, busy, ca: ca ? fmt(ca / 1000) + ' k' : '0' }
  })

  // ----- classements / fiches -----
  const rankTh = db.th.filter((t) => t.ok).sort((a, b) => b.ca - a.ca)
  const clView = (c) => { const lv = levelOf(c.ca); return { lvCls: LV[lv].c, lvName: LV[lv].n, caTxt: num(c.ca), stamps: c.visits % 10 } }
  const rankCl = db.clients.filter((c) => c.id !== COUNTER_ID).sort((a, b) => b.ca - a.ca).slice(0, 7)
  const counterCl = db.clients.find((c) => c.id === COUNTER_ID) || COUNTER_CL

  let cl = null
  if (s.selCl) {
    const c = clOf(s.selCl)
    const v = clView(c), lv = levelOf(c.ca), st = c.visits % 10, nx = LV[lv].next
    const types = ['Massage relaxant', 'Réflexologie', 'Massage thérapeutique']
    const prev = lv ? LV[lv - 1].next : 0
    cl = {
      ...v, c, nat: FLAGS[c.fl].lab, avg: num(c.visits ? c.ca / c.visits : 0),
      stampList: Array.from({ length: 10 }, (_, i) => ({ cls: i < st ? 'on' : i === 9 ? 'gift' : '', txt: i === 9 ? '−50%' : i < st ? '✓' : String(i + 1) })),
      loyalMsg: st === 0 ? 'Carte complète : 1 massage à −50 % disponible.' : 'Encore ' + (10 - st) + ' massage' + (10 - st > 1 ? 's' : '') + ' pour obtenir −50 % sur le 10e.',
      nextLevel: LV[lv].adv + (nx ? ' Il reste ' + num(nx - c.ca) + ' pour passer au niveau ' + LV[lv + 1].n + '.' : ''),
      lvPct: nx ? Math.max(4, Math.min(100, ((c.ca - prev) / (nx - prev)) * 100)) : 100,
      hist: ['12/12', '05/12', '28/11'].map((d, i) => ({ date: d, type: types[i], amt: fmt((i === 1 ? 2 : 1) * 100000), payCls: PAY[c.fav].c, payTxt: PAY[c.fav].t }))
    }
  }

  let th = null
  if (s.selTh) {
    const t = thOf(s.selTh)
    const k = tierOf(t.ca), tr = TIERS[k], nxt = TIERS[k + 1]
    const mine = bkAll.filter((b) => b.th === t.id)
    th = {
      t, k, tr, nat: FLAGS[t.fl].lab,
      commTxt: num((t.ca * tr.rate) / 100), pct: Math.min(t.ca / 5000000, 1) * 100,
      dayN: mine.length, dayCa: mine.reduce((a, b) => a + b.amt, 0),
      nextMsg: nxt
        ? 'Encore ' + num(nxt.from - t.ca) + ' pour passer à ' + pct(nxt.rate) + (nxt.prime ? ' et gagner une prime de ' + num(nxt.prime) : '') +
          '. Gain estimé sur ce CA : ' + num((t.ca * (tr.rate - nxt.rate)) / 100) + '.'
        : 'Palier maximum atteint : commission réduite à ' + pct(tr.rate) + ' et prime de ' + num(tr.prime) + ' acquise ce mois-ci.'
    }
  }

  // ----- infobulle : « tracena iza nanao azy » (qui a fait quoi) -----
  const logLines = (b) => (b.log || []).slice(-3).map((g) => {
    const h = ACTS[g.act] + ' par ' + g.by + ' (' + g.role + ')'
    if (g.act === 'move') return { h, d: g.at + ' · de ' + g.from, n: 'DEPLACER : si le matin n’est pas possible → l’après-midi ou DEMAIN selon le choix du client.' + (g.reason ? ' Motif : ' + g.reason : '') }
    if (g.act === 'dup') return { h, d: g.at + ' · copie de ' + g.from, n: 'DUPLIQUER : même HEURE et même LIEU.' }
    return { h, d: g.at + (g.from ? ' · ' + g.from : '') }
  })
  const logAct = (act, extra) => ({ act, by: me.name, role: role.short, at: clock.txt, ...extra })
  const jr = (g, b) => ({ ...g, cl: (clOf(b.cl) || {}).name || '', th: (thOf(b.th) || {}).name || '', date: b.date, sm: b.sm })

  // ----- infobulle -----
  const selB = s.selBk ? bkAll.find((x) => x.id === s.selBk) : null
  let tip = null
  if (s.tip && !drag) {
    const b = bkAll.find((x) => x.id === s.tip)
    if (b) {
      const p = b.pay ? PAY[b.pay] : null
      const t = totals(b.lines)
      tip = {
        id: b.id, no: b.no ? resNo(db.settings.resPre, b.noYear || db.settings.year, b.no) : '', c: b.c, q: b.q, km: b.km, date: day.full, time: tm(b.sm) + ' – ' + tm(b.sm + b.dm), dur: durTxt(b.dm),
        lines: b.lines, th: b.t.name, st: b.st, stn: STATUS[b.st].n,
        ht: ar(t.ht), tva: ar(t.tva), amt: ar(b.amt), pay: p ? p.n + ' · payé' : 'En attente de paiement', payNo: b.payNo, txn: b.txn,
        tk: b.tk ? docNo(db.settings.tkPre, b.tkYear, b.tk) : 'Non attribué', fct: b.fct ? docNo(db.settings.fctPre, b.fctYear, b.fct) : 'Non émise',
        cum: canCA ? ar(b.c.ca) : null, lv: LV[levelOf(b.c.ca)].n, rect: s.tipR, logs: logLines(b)
      }
    }
  }
  const on = (cond) => (cond ? 'on' : '')

  // ----- règles de placement -----
  const canPlace = (id, thId, sm, dm, date) => {
    const t = db.th.find((x) => x.id === thId)
    if (!t || !t.ok) return 'Cette thérapeute ne travaille pas ce jour.'
    if (sm < START * 60 || sm + dm > END * 60) return 'Hors de la plage horaire (' + tm(START * 60) + ' – ' + tm(END * 60) + ').'
    const bl = (db.blocks || []).find((x) => x.th === thId && date >= x.from && date <= x.to && sm < x.em && sm + dm > x.sm)
    if (bl) return 'Thérapeute indisponible (' + periodOf(bl).toLowerCase() + ' ' + tm(bl.sm) + ' – ' + tm(bl.em) + (bl.reason ? ' · ' + bl.reason : '') + ').'
    const k = db.bks.find((o) => o.id !== id && o.date === date && o.th === thId && sm < o.sm + o.dm && sm + dm > o.sm)
    if (k) { const c = clOf(k.cl); return 'Chevauche la réservation de ' + (c ? c.name : '?') + ' (' + tm(k.sm) + ' – ' + tm(k.sm + k.dm) + ').' }
    return ''
  }
  const mkMain = (dm) => {
    const pr = db.catalog.find((x) => x.unit === 'h') || db.catalog[0]
    return { ...lineFields(pr, 0, db), lvl: 0, qty: Math.round((dm / 60) * 100) / 100, disc: 0, main: true }
  }
  const patchBk = (id, fn) => setDb((p) => ({ ...p, bks: p.bks.map((x) => (x.id === id ? fn(x) : x)) }))

  // ----- zoom (curseur, boutons, Ctrl + molette) -----
  const laneLeft = () => rowsRef.current.querySelector('.lane').getBoundingClientRect().left
  // échelle d'affichage réelle (CSS zoom sur .app) : px écran / px CSS
  const uiScale = () => { const el = rowsRef.current; return el && el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1 }
  const minAt = (x) => START * 60 + (x - laneLeft()) / (ppm * uiScale())
  const applyZoom = (z, cx) => {
    const nz = Math.max(ZOOM.min, Math.min(ZOOM.max, Math.round(z)))
    if (nz === zoom) return
    const R = scrollRef.current.getBoundingClientRect()
    const k = uiScale()
    const x = cx ?? R.left + LEFT * k + (R.width - LEFT * k) / 2
    anchorRef.current = { min: minAt(x), x }
    setZoom(nz)
  }
  zoomFn.current = { applyZoom, zoom }
  useLayoutEffect(() => {
    const a = anchorRef.current
    if (!a) return
    anchorRef.current = null
    const k = uiScale()
    scrollRef.current.scrollLeft += (laneLeft() - (a.x - (a.min - START * 60) * (zoom / 60) * k)) / k
  }, [zoom])
  useEffect(() => {
    const el = scrollRef.current
    const w = (e) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      const z = zoomFn.current
      z.applyZoom(z.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX)
    }
    el.addEventListener('wheel', w, { passive: false })
    // tactile : pincer = zoom ; pendant un glisser (après appui long) on bloque le défilement de la page
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const ts = (e) => {
      if (e.touches.length === 2) {
        clearTimeout(lpRef.current); dragRef.current = null; setDrag(null)
        pinchRef.current = { d0: dist(e.touches) || 1, z0: zoomFn.current.zoom }
      }
    }
    const tmv = (e) => {
      if (pinchRef.current && e.touches.length === 2) {
        if (e.cancelable) e.preventDefault()
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2
        zoomFn.current.applyZoom(pinchRef.current.z0 * (dist(e.touches) / pinchRef.current.d0), cx)
      } else if (dragRef.current && dragRef.current.touch && dragRef.current.armed) {
        if (e.cancelable) e.preventDefault()
      }
    }
    const te = (e) => { if (e.touches.length < 2) pinchRef.current = null }
    el.addEventListener('touchstart', ts, { passive: true })
    window.addEventListener('touchmove', tmv, { passive: false })
    el.addEventListener('touchend', te)
    el.addEventListener('touchcancel', te)
    return () => {
      el.removeEventListener('wheel', w)
      el.removeEventListener('touchstart', ts)
      window.removeEventListener('touchmove', tmv)
      el.removeEventListener('touchend', te)
      el.removeEventListener('touchcancel', te)
    }
  }, [])
  // position initiale : autour de l'heure actuelle (aujourd'hui) ou 08H
  useLayoutEffect(() => {
    if (s.mode !== 'jour') return
    scrollRef.current.scrollLeft = ((isToday ? Math.max(START * 60, clock.min - 90) : 8 * 60) - START * 60) * ppm
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.date, s.mode])

  // ----- glisser pour défiler le planning (fond) -----
  const panStart = (e) => {
    if (e.button !== 0 || Date.now() - lastTouchRef.current < 1000 || (e.target.closest && e.target.closest('[data-booking]'))) return
    const el = e.currentTarget
    panRef.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, el }
    el.style.cursor = 'grabbing'
  }
  const panMove = (e) => {
    const g = panRef.current
    if (!g) return
    const k = uiScale()
    g.el.scrollLeft = g.l - (e.clientX - g.x) / k
    g.el.scrollTop = g.t - (e.clientY - g.y) / k
  }
  const panEnd = () => { if (panRef.current) { panRef.current.el.style.cursor = ''; panRef.current = null } }

  // ----- glisser-déposer / redimensionner une réservation -----
  const onBlkDown = (e, b) => {
    if (e.button !== 0 || !e.isPrimary || pinchRef.current || e.target.closest('[data-act]')) return
    const touch = e.pointerType === 'touch'
    const rz = e.target.dataset.rz
    const mode = rz === 'l' ? 'l' : rz === 'r' ? 'r' : 'move'
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ignoré */ }
    const g = { id: b.id, mode, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, moved: false, touch, armed: !touch, orig: { sm: b.sm, dm: b.dm, th: b.th }, date: b.date, locked: !!b.fct, grab: minAt(e.clientX) - b.sm, last: null }
    dragRef.current = g
    clearTimeout(lpRef.current)
    if (touch) {
      lastTouchRef.current = Date.now()
      // tactile : le doigt qui glisse fait défiler ; il faut un APPUI LONG pour déplacer / redimensionner
      lpRef.current = setTimeout(() => {
        if (dragRef.current !== g || g.moved) return
        g.armed = true
        try { if (navigator.vibrate) navigator.vibrate(20) } catch { /* ignoré */ }
        setDrag({ id: g.id, sm: g.orig.sm, dm: g.orig.dm, th: g.orig.th, valid: true, x: g.px, y: g.py, touch: true })
      }, 340)
    }
    setS((p) => (p.tip ? { ...p, tip: null } : p))
  }
  const onBlkMove = (e) => {
    const g = dragRef.current
    if (!g) return
    g.px = e.clientX; g.py = e.clientY
    if (g.touch && !g.armed) {
      // le doigt a bougé avant l'appui long : c'est un défilement, on laisse faire le navigateur
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 9) { clearTimeout(lpRef.current); dragRef.current = null }
      return
    }
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 4) return
      if (g.mode !== 'move' && g.locked) {
        dragRef.current = null
        flash('Facture émise : la durée ne peut plus être modifiée.', 'err')
        return
      }
      g.moved = true
    }
    const step = s.pas, m = minAt(e.clientX), lo = START * 60, hi = END * 60
    let { sm, dm, th: tid } = g.orig
    if (g.mode === 'move') {
      sm = Math.max(lo, Math.min(hi - dm, Math.round((m - g.grab) / step) * step))
      // la réservation reste sur la ligne de SON thérapeute : déplacement horizontal (heure) uniquement
    } else if (g.mode === 'r') {
      dm = Math.max(step, Math.min(hi, Math.round(m / step) * step) - sm)
    } else {
      const end = sm + dm
      sm = Math.min(Math.max(lo, Math.round(m / step) * step), end - step)
      dm = end - sm
    }
    const sc = scrollRef.current, R = sc.getBoundingClientRect()
    if (e.clientX > R.right - 48) sc.scrollLeft += 16
    else if (e.clientX < R.left + (LEFT + 48) * uiScale()) sc.scrollLeft -= 16
    const err = canPlace(g.id, tid, sm, dm, g.date)
    g.last = { sm, dm, th: tid, err }
    setDrag((pv) => (pv && pv.sm === sm && pv.dm === dm && pv.th === tid && pv.x === e.clientX && pv.y === e.clientY
      ? pv : { id: g.id, sm, dm, th: tid, valid: !err, err, x: e.clientX, y: e.clientY }))
  }
  const onBlkUp = (e, b) => {
    const g = dragRef.current
    clearTimeout(lpRef.current)
    dragRef.current = null
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* déjà relâché */ }
    setDrag(null)
    if (!g) return
    if (!g.moved) {
      if (g.touch) {
        // double-tap = modifier ; simple tap ou appui long = sélectionner (barre d'actions en bas)
        const now = Date.now(), tp = tapRef.current
        const dbl = g.armed ? false : tp.k === b.id && now - tp.t < 380
        tapRef.current = dbl ? { k: '', t: 0, x: 0 } : { k: b.id, t: now, x: 0 }
        if (dbl) { setS((p) => ({ ...p, selBk: null })); openEdit(b.id); return }
        setS((p) => ({ ...p, panel: 'client', selCl: b.cl, tip: null, selBk: b.id, selBy: 'touch' }))
        return
      }
      setS((p) => ({ ...p, panel: 'client', selCl: b.cl, tip: null, selBk: null, selBy: 'mouse' }))
      return
    }
    const L = g.last
    if (!L) return
    if (L.err) { flash(L.err, 'err'); return }
    if (L.sm === g.orig.sm && L.dm === g.orig.dm && L.th === g.orig.th) return
    if (g.mode !== 'move' && L.dm !== g.orig.dm) { setModal({ type: 'rz', id: g.id, sm: L.sm, dm: L.dm, o: g.orig }); return }
    patchBk(g.id, (x) => ({ ...x, sm: L.sm, dm: L.dm, th: L.th, lines: x.fct ? x.lines : syncMain(x.lines, L.dm) }))
    flash('Réservation ' + (g.mode === 'move' ? 'déplacée' : 'modifiée') + ' : ' + tm(L.sm) + ' – ' + tm(L.sm + L.dm) + ' · ' + thOf(L.th).name)
  }
  const onBlkCancel = () => { clearTimeout(lpRef.current); dragRef.current = null; setDrag(null) }
  // double-tap sur une case libre (tactile) = nouvelle réservation
  const onLaneDown = (e) => {
    if (e.pointerType !== 'touch') return
    lastTouchRef.current = Date.now()
    laneDown.current = { x: e.clientX, y: e.clientY, t: Date.now() }
  }
  const onLaneUp = (e, t) => {
    const d = laneDown.current
    laneDown.current = null
    if (e.pointerType !== 'touch' || !d || Date.now() - d.t > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return
    const now = Date.now(), tp = tapRef.current
    if (tp.k === 'lane-' + t.id && now - tp.t < 380 && Math.abs(tp.x - e.clientX) < 40) {
      tapRef.current = { k: '', t: 0, x: 0 }
      onLaneDbl(e, t)
    } else {
      tapRef.current = { k: 'lane-' + t.id, t: now, x: e.clientX }
      setS((p) => (p.selBk ? { ...p, selBk: null } : p))
    }
  }
  const onBlkKey = (e, b) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter') { e.preventDefault(); openEdit(b.id) }
    else if (e.key === 'Delete') { e.preventDefault(); askCancel(b.id) }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const d = (e.key === 'ArrowRight' ? 1 : -1) * s.pas
      let sm = b.sm, dm = b.dm
      if (e.shiftKey) { if (b.fct) return flash('Facture émise : durée verrouillée.', 'err'); dm = Math.max(s.pas, dm + d) } else sm += d
      const err = canPlace(b.id, b.th, sm, dm, b.date)
      if (err) return flash(err, 'err')
      if (dm !== b.dm) return setModal({ type: 'rz', id: b.id, sm, dm, o: { sm: b.sm, dm: b.dm, th: b.th } })
      patchBk(b.id, (x) => ({ ...x, sm, dm, lines: x.fct ? x.lines : syncMain(x.lines, dm) }))
    }
  }

  // ----- actions sur les réservations -----
  const openEdit = (id) => {
    const b = db.bks.find((x) => x.id === id)
    if (b) setModal({ type: 'bk', isNew: false, init: { ...b, lines: b.lines.map((l) => ({ ...l })) } })
  }
  const openNew = (thId, sm, dm) => setModal({
    type: 'bk', isNew: true,
    init: {
      id: newId(), date: day.iso, th: thId, sm, dm, cl: '', q: '', km: '', st: 'res', pay: null, payNo: '', txn: '',
      tk: null, tkYear: null, fct: null, fctYear: null, fctAt: '', mode: db.settings.defMode, lines: [mkMain(dm)]
    }
  })
  const newBtn = () => {
    const t = thSorted.find((x) => x.ok)
    if (!t) return flash('Aucune thérapeute ne travaille.', 'err')
    const sm = isToday ? Math.min((END - 1) * 60, Math.max(START * 60, Math.ceil(clock.min / 60) * 60)) : 9 * 60
    if (isPer) goDate(s.date)
    openNew(t.id, sm, 60)
  }
  // depuis la vue période : ouvrir un jour (heures et minutes), sur la bonne thérapeute / réservation
  const openDay = (iso, thId, sm) => {
    goDate(iso)
    setTimeout(() => {
      const el = thId && document.getElementById('row-' + thId)
      if (el) el.scrollIntoView({ block: 'center' })
      if (sm != null && scrollRef.current) scrollRef.current.scrollLeft = Math.max(0, (sm - START * 60) * ppm - 140)
    }, 60)
  }
  const openBooking = (b) => {
    openDay(b.date, b.th, b.sm)
    setS((p) => ({ ...p, panel: 'client', selCl: b.cl }))
    setHiBk(b.id)
    setTimeout(() => setHiBk(null), 5000)
  }
  const onLaneDbl = (e, t) => {
    if (e.type === 'dblclick' && Date.now() - lastTouchRef.current < 900) return   // déjà traité au tactile
    if (e.target.closest('[data-booking]')) return
    if (!t.ok) return flash(t.name + ' ne travaille pas aujourd’hui.', 'err')
    const sm = Math.max(START * 60, Math.round(minAt(e.clientX) / s.pas) * s.pas)
    const nxt = db.bks.filter((o) => o.date === day.iso && o.th === t.id && o.sm >= sm).sort((a, b) => a.sm - b.sm)[0]
    const dm = Math.min(60, nxt ? nxt.sm - sm : 60, END * 60 - sm)
    const err = canPlace('', t.id, sm, Math.max(dm, 1), day.iso)
    if (err || dm < s.pas) return flash(err || 'Pas assez de place ici.', 'err')
    openNew(t.id, sm, dm)
  }
  const saveBooking = (f, issue, keep) => {
    if (!f.cl) return { err: 'Choisissez un client.' }
    if (!f.lines.length) return { err: 'Ajoutez au moins une ligne.' }
    if (f.dm < 1) return { err: 'La durée doit être positive.' }
    const err = canPlace(f.id, f.th, f.sm, f.dm, f.date)
    if (err) return { err }
    const y = db.settings.year
    const c = { tk: db.counters.tk || 0, fct: db.counters.fct || 0 }
    const b = { ...f }
    if (b.st === 'res' && b.pay) b.st = 'pay'            // payé = bleue
    if (b.st === 'pay' && !b.pay) b.st = 'res'
    if (!b.no) { b.no = nextResNo(db); b.noYear = y }      // nouvelle réservation → nouveau numéro
    const noTk = !b.tk, noFct = issue && !b.fct
    if (noTk) { c.tk += 1; b.tk = c.tk; b.tkYear = y }
    if (noFct) { c.fct += 1; b.fct = c.fct; b.fctYear = y; b.fctAt = clock.txt }
    setDb((p) => ({
      ...p, counters: { ...p.counters, tk: c.tk, fct: c.fct, res: Math.max(p.counters.res || 0, b.no) },
      bks: p.bks.some((x) => x.id === b.id) ? p.bks.map((x) => (x.id === b.id ? b : x)) : [...p.bks, b]
    }))
    if (billed.current) { billed.current(); billed.current = null }
    if (!keep) setModal(null)
    flash((noFct ? 'Facture émise · ' + docNo(db.settings.fctPre, y, b.fct) : 'Réservation enregistrée') + (noTk ? ' · ' + tkNo(y, b.tk) : ''))
    return { err: '', b }
  }
  const addJournal = (g, b) => setDb((p) => ({ ...p, journal: [jr(g, b), ...(p.journal || [])].slice(0, 300) }))
  // ANNULATION : possible seulement pour JAUNE (Réservé)
  const askCancel = (id, back) => {
    const b = db.bks.find((x) => x.id === id)
    if (!b) return
    if (b.st !== 'res') return flash('Annulation impossible : seule une réservation JAUNE (Réservé) peut être annulée.', 'err')
    setModal({ type: 'del', id, back })
  }
  const deleteBooking = (id) => {
    const b = db.bks.find((x) => x.id === id)
    if (!b) return setModal(null)
    if (b.fct) { setModal(null); return flash('Facture ' + docNo(db.settings.fctPre, b.fctYear, b.fct) + ' déjà émise : annulation impossible.', 'err') }
    setDb((p) => ({ ...p, bks: p.bks.filter((x) => x.id !== id) }))
    addJournal(logAct('cancel'), b)
    setModal(null)
    flash('Réservation annulée par ' + me.name + '.')
  }
  const advance = (b) => {
    const nx = NEXT_ST[b.st]
    if (nx) { patchBk(b.id, (x) => ({ ...x, st: nx })); flash(STATUS[nx].n + ' : ' + (b.c ? b.c.name : '')) }
  }
  // ----- RECHERCHE (client · thérapeute · quartier · n° de réservation / ticket / facture) -----
  const found = useMemo(() => {
    const q = norm(sq).trim()
    if (!q) return []
    const out = []
    db.th.filter((t) => norm(t.name + ' ' + t.zone + ' ' + t.tel).includes(q)).slice(0, 5)
      .forEach((t) => out.push({ k: 'th', id: t.id, a: t.name, b: t.age + ' ans · ' + (t.ok ? 'OK' : 'OUT') + ' · ' + t.zone }))
    db.clients.filter((c) => norm(c.name + ' ' + c.tel).includes(q)).slice(0, 5)
      .forEach((c) => out.push({ k: 'cl', id: c.id, a: c.name, b: c.tel }))
    const cm = new Map(db.clients.map((c) => [c.id, c])), tm2 = new Map(db.th.map((t) => [t.id, t]))
    db.bks.filter((b) => {
      const c = cm.get(b.cl), t = tm2.get(b.th)
      const no = (b.no ? resNo(db.settings.resPre, b.noYear || db.settings.year, b.no) : '') + ' ' + (b.tk ? docNo(db.settings.tkPre, b.tkYear || db.settings.year, b.tk) : '') + ' ' + (b.fct ? docNo(db.settings.fctPre, b.fctYear || db.settings.year, b.fct) : '')
      return norm([c && c.name, t && t.name, b.q, no].join(' ')).includes(q)
    }).sort((a, b) => (a.date === s.date ? 0 : 1) - (b.date === s.date ? 0 : 1) || a.date.localeCompare(b.date) || a.sm - b.sm)
      .slice(0, 8)
      .forEach((b) => out.push({ k: 'bk', id: b.id, b, a: (cm.get(b.cl) || {}).name || '?', b2: dayInfo(b.date).dm + ' · ' + tm(b.sm) + ' · ' + ((tm2.get(b.th) || {}).name || '?') + (b.q ? ' · ' + b.q : '') }))
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sq, db.bks, db.clients, db.th, s.date])
  const pickFound = (r) => {
    setSOpen(false)
    if (r.k === 'th') {
      setS((p) => ({ ...p, panel: 'summary', tab: 'th', selTh: r.id }))
      setTimeout(() => { const el = document.getElementById((isPer ? 'prow-' : 'row-') + r.id); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60)
    } else if (r.k === 'cl') {
      setS((p) => ({ ...p, panel: 'client', selCl: r.id, tip: null }))
    } else {
      goDate(r.b.date)
      setS((p) => ({ ...p, panel: 'client', selCl: r.b.cl, tip: null }))
      setHiBk(r.b.id)
      setTimeout(() => {
        const el = document.getElementById('row-' + r.b.th)
        if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        if (scrollRef.current) scrollRef.current.scrollTo({ left: Math.max(0, (r.b.sm - START * 60) * ppm - 140), behavior: 'smooth' })
      }, 120)
      setTimeout(() => setHiBk(null), 5000)
    }
  }
  const searchKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSOpen(true); setSHi((h) => Math.min(found.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSHi((h) => Math.max(0, h - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[sHi]) pickFound(found[sHi]) }
    else if (e.key === 'Escape') { setSOpen(false); if (!sq) e.currentTarget.blur(); else setSq('') }
  }

  // ----- VENTE COMPTOIR DIRECT : facturation sans réservation -----
  const newSale = () => ({
    id: newId(), counter: true, date: clock.iso, sm: clock.min, dm: 0, th: '', cl: COUNTER_ID, q: '', km: '', st: 'pay', pay: 'cash', payNo: '', txn: '',
    tk: null, tkYear: null, fct: null, fctYear: null, fctAt: '', mode: db.settings.defMode, lines: []
  })
  const openCounter = (sale) => setModal({ type: 'cd', init: sale ? { ...sale, lines: sale.lines.map((l) => ({ ...l })) } : newSale() })
  const billed = useRef(null)               // vide le ticket de l'écran Vente après enregistrement
  const saveSale = (f, issue, keep) => {
    if (!f.lines.length) return { err: 'Ajoutez au moins une ligne.' }
    if (!f.cl) return { err: 'Choisissez un client.' }
    const y = db.settings.year
    const c = { tk: db.counters.tk || 0, fct: db.counters.fct || 0 }
    const b = { ...f, counter: true, st: f.pay ? 'pay' : 'res' }
    const noTk = !b.tk, noFct = issue && !b.fct
    if (noTk) { c.tk += 1; b.tk = c.tk; b.tkYear = y }
    if (noFct) { c.fct += 1; b.fct = c.fct; b.fctYear = y; b.fctAt = clock.txt }
    setDb((p) => ({
      ...p, counters: { ...p.counters, tk: c.tk, fct: c.fct },
      sales: (p.sales || []).some((x) => x.id === b.id) ? p.sales.map((x) => (x.id === b.id ? b : x)) : [...(p.sales || []), b]
    }))
    if (!keep) setModal(null)
    flash((noFct ? 'Facture émise · ' + docNo(db.settings.fctPre, y, b.fct) : 'Vente comptoir enregistrée') + (noTk ? ' · ' + tkNo(y, b.tk) : ''))
    return { err: '', b }
  }
  const deleteSale = (id) => {
    const b = (db.sales || []).find((x) => x.id === id)
    if (!b) return setModal(null)
    if (b.fct) return flash('Facture ' + docNo(db.settings.fctPre, b.fctYear, b.fct) + ' déjà émise : suppression impossible.', 'err')
    if (!window.confirm('Supprimer cette vente comptoir ?')) return
    setDb((p) => ({ ...p, sales: p.sales.filter((x) => x.id !== id) }))
    setModal(null)
    flash('Vente comptoir supprimée.')
  }
  const addClient = (c) => {
    const id = 'c' + Date.now().toString(36)
    setDb((p) => ({ ...p, clients: [...p.clients, { id, visits: 0, ca: 0, fav: 'cash', ...c }] }))
    flash('Nouveau client créé : ' + c.name)
    return id
  }
  // PROLONGATION / RÉDUCTION : validée par OUI / NON
  const applyResize = (m) => {
    const b = db.bks.find((x) => x.id === m.id)
    setModal(null)
    if (!b) return
    const ext = m.dm > m.o.dm
    const g = logAct(ext ? 'ext' : 'red', { from: hh(m.o.sm) + '–' + hh(m.o.sm + m.o.dm) + ' → ' + hh(m.sm) + '–' + hh(m.sm + m.dm) })
    patchBk(m.id, (x) => ({ ...x, sm: m.sm, dm: m.dm, lines: x.fct ? x.lines : syncMain(x.lines, m.dm), log: [...(x.log || []), g] }))
    addJournal(g, b)
    flash((ext ? 'Prolongation' : 'Réduction') + ' validée : ' + tm(m.sm) + ' – ' + tm(m.sm + m.dm))
  }
  // DUPLIQUER / DÉPLACER vers un autre jour : Jaune et Bleue seulement
  const askDay = (mode, b) => {
    if (!TOMORROW_OK.includes(b.st)) return flash((mode === 'dup' ? 'Dupliquer' : 'Déplacer') + ' est possible seulement pour JAUNE (Réservé) ou BLEUE (Réservé Payé).', 'err')
    if (mode === 'move' && b.fct) return flash('Facture émise : déplacement impossible.', 'err')
    setModal({ type: 'dm', mode, id: b.id, date: addDays(b.date, 1), sm: b.sm, th: b.th, reason: '', step: 1, err: '' })
  }
  const runDay = (m) => {
    const b = db.bks.find((x) => x.id === m.id)
    if (!b) return setModal(null)
    const sm = m.mode === 'dup' ? b.sm : m.sm, th = m.mode === 'dup' ? b.th : m.th
    if (m.date === b.date) return setModal({ ...m, step: 1, err: 'Choisissez un AUTRE jour.' })
    const err = canPlace(m.mode === 'move' ? b.id : '', th, sm, b.dm, m.date)
    if (err) return setModal({ ...m, step: 1, err })
    const from = dayInfo(b.date).full + ' ' + tm(b.sm)
    if (m.mode === 'dup') {
      const g = logAct('dup', { from })
      const nb = {
        ...b, id: newId(), no: nextResNo(db), noYear: db.settings.year, date: m.date, st: 'res', pay: null, payNo: '', txn: '', tk: null, tkYear: null, fct: null, fctYear: null, fctAt: '',
        lines: b.lines.map((l) => ({ ...l })), log: [g]
      }
      setDb((p) => ({ ...p, counters: { ...p.counters, res: nb.no }, bks: [...p.bks, nb] }))
      addJournal(g, nb)
      flash('Réservation dupliquée par ' + me.name + ' · ' + dayInfo(m.date).full + ' ' + tm(sm))
    } else {
      const g = logAct('move', { from, reason: m.reason })
      patchBk(b.id, (x) => ({ ...x, date: m.date, sm, th, log: [...(x.log || []), g] }))
      addJournal(g, b)
      flash('Réservation déplacée par ' + me.name + ' · ' + dayInfo(m.date).full + ' ' + tm(sm))
    }
    setModal(null)
    goDate(m.date)
  }
  const selectTh = (id) => {
    setS((p) => ({ ...p, panel: 'summary', tab: 'th', selTh: p.selTh === id ? null : id }))
    if (s.selTh !== id) setTimeout(() => { const el = document.getElementById((isPer ? 'prow-' : 'row-') + id); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, 30)
  }
  const toggleOk = (id) => {
    const t = thOf(id)
    const n = db.bks.filter((b) => b.th === id && b.date >= clock.iso).length
    if (t.ok && n) return flash('Déplacez d’abord les ' + n + ' réservation(s) de ' + t.name + '.', 'err')
    setDb((p) => ({ ...p, th: p.th.map((x) => (x.id === id ? { ...x, ok: !x.ok } : x)) }))
    flash(t.name + (t.ok ? ' ne travaille pas aujourd’hui.' : ' travaille aujourd’hui.'))
  }
  const resetDemo = () => {
    if (!window.confirm('Remettre toutes les données de démonstration à zéro ?')) return
    const n = mgNow()
    setDb(withDemo(seedDb(n.iso, n.min), n.iso))
    setModal(null)
    flash('Données réinitialisées.')
  }

  const BackBtn = () => (
    <button className="back" onClick={set({ panel: 'summary', tip: null })}>
      <Icon size={14} sw={2.6}><path d="M15 5l-7 7 7 7" /></Icon>Retour au cumul
    </button>
  )

  return (
    <>
      <div className={'app' + (page ? ' paged' : '')}>
        <nav className={'rail' + (railOpen ? ' open' : '')} aria-label="Navigation admin">
          <div className="logo" title={db.settings.company.name}>
            <img src={zebu} alt={railOpen ? '' : db.settings.company.name} />
            <span className="ltxt"><b>{db.settings.company.name}</b><small>{db.settings.company.licence}</small></span>
          </div>
          <button className={'rbtn' + (page || (modal && ['cat', 'set'].includes(modal.type)) ? '' : ' on')} onClick={() => setPage(null)} aria-label="Planning" title="Planning">
            <Icon size={22}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon><span className="lbl">Planning</span>
          </button>
          <button className={'rbtn' + (page === 'clients' ? ' on' : '')} onClick={() => setPage('clients')} aria-label="Fichier clients" title="Fichier clients">
            <Icon size={22}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></Icon><span className="lbl">Fichier clients</span>
          </button>
          <button className={'rbtn' + (page === 'th' ? ' on' : '')} onClick={() => setPage('th')} aria-label="Thérapeutes" title="Thérapeutes">
            <Icon size={22}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M18 14c2.4.3 3.8 2.2 3.8 5" /></Icon><span className="lbl">Thérapeutes</span>
          </button>
          {role.ca && <button className={'rbtn' + (page === 'pay' ? ' on' : '')} onClick={() => setPage('pay')} aria-label="Paiements" title="Paiements">
            <Icon size={22}><rect x="2.5" y="6" width="19" height="13" rx="2" /><path d="M2.5 10h19M6.5 15h4" /></Icon><span className="lbl">Paiements</span>
          </button>}
          {role.ca && <button className={'rbtn' + (page === 'fid' ? ' on' : '')} onClick={() => setPage('fid')} aria-label="Fidélité et primes" title="Fidélité et primes">
            <Icon size={22}><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v8h14v-8M12 8c-2-4-6-3-5 0 .5 1.4 3 1 5 0zM12 8c2-4 6-3 5 0-.5 1.4-3 1-5 0z" /></Icon><span className="lbl">Fidélité et primes</span>
          </button>}
          {role.cat && <button className={'rbtn' + (modal && modal.type === 'cat' ? ' on' : '')} aria-label="Produits et tarifs" title="Produits et tarifs (codes MC, famille, TVA, niveaux de prix)" onClick={() => setModal({ type: 'cat' })}>
            <Icon size={22}><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.3" /></Icon><span className="lbl">Produits et tarifs</span>
          </button>}
          <button className={'rbtn parent' + (SHOP.includes(page) ? ' on' : '')} aria-label="Articles" title="Articles" aria-expanded={artOpen} onClick={() => { if (!railOpen) toggleRail(); setArtOpen(!railOpen || !artOpen) }}>
            <Icon size={22}><path d="M12 3l8 4.5v9L12 21l-8-4.500v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></Icon><span className="lbl">Articles {artOpen ? '▴' : '▾'}</span>
          </button>
          {(artOpen || vw <= 760) && <div className="sub">
            {[['vente', 'Vente', 'M3 4h2l2.500 11h10l2-8H6M9 20h.01M17 20h.01'], ['prods', 'Produits', 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'], ['cats', 'Catégories', 'M3 6h6l2 2h10v11H3z']]
              .filter(([k]) => k === 'vente' || role.cat).map(([k, lab, d]) => (
                <button key={k} className={'rbtn' + (page === k ? ' on' : '')} aria-label={lab} title={lab} onClick={() => setPage(k)}><Icon size={18}><path d={d} /></Icon><span className="lbl">{lab}</span></button>
              ))}
          </div>}
          {role.ca && <button className={'rbtn bottom' + (modal && modal.type === 'set' ? ' on' : '')} aria-label="Réglages" title="Réglages : numérotation, facture, devises, entreprise, utilisateurs" onClick={() => setModal({ type: 'set' })}>
            <Icon size={22}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Icon><span className="lbl">Réglages</span>
          </button>}
        </nav>

        <div className="main">
          <header className="top">
            <button type="button" className="ibtn htoggle" aria-label={railOpen ? 'Replier le menu' : 'Déplier le menu'} aria-expanded={railOpen} title={railOpen ? 'Replier le menu' : 'Déplier le menu'} onClick={toggleRail}>
              <Icon size={22}><path d="M4 6h16M4 12h16M4 18h16" /></Icon>
            </button>
            <div className="brand">{db.settings.company.name}<small>{db.settings.company.licence}</small></div>
            <div className="searchwrap">
              <label className="search">
                <Icon sw={2.2}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Icon>
                <input
                  type="search" placeholder="Rechercher client, thérapeute, quartier" aria-label="Rechercher" autoComplete="off" value={sq}
                  role="combobox" aria-expanded={sOpen && !!sq} aria-controls="search-res"
                  onChange={(e) => { setSq(e.target.value); setSHi(0); setSOpen(true) }}
                  onFocus={() => setSOpen(true)} onBlur={() => setTimeout(() => setSOpen(false), 160)} onKeyDown={(e) => { if (e.key === 'Enter') setPage(null); searchKey(e) }}
                />
              </label>
              {sOpen && sq.trim() && (
                <div className="sres" id="search-res" role="listbox" onClickCapture={() => setPage(null)} onMouseDown={(e) => e.preventDefault()}>
                  {found.length === 0 && <div className="ssn">Aucun résultat pour « {sq} »</div>}
                  {['th', 'cl', 'bk'].map((k) => {
                    const rows = found.map((r, i) => ({ r, i })).filter((x) => x.r.k === k)
                    if (!rows.length) return null
                    return (
                      <div key={k}>
                        <div className="sgh">{k === 'th' ? 'Thérapeutes' : k === 'cl' ? 'Clients' : 'Réservations'}</div>
                        {rows.map(({ r, i }) => (
                          <button type="button" role="option" aria-selected={i === sHi} key={k + r.id} className={i === sHi ? 'on' : ''} onMouseEnter={() => setSHi(i)} onClick={() => pickFound(r)}>
                            <b>{r.a}</b><small>{r.k === 'bk' ? r.b2 : r.b}</small>
                          </button>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            <div className="kpis">
              <div className="kpi"><b>{nRes}</b><span>Réservées</span></div>
              {me.role !== 'stag' && <div className="kpi"><b>{nPaid}</b><span>Payées</span></div>}
              <div className="kpi"><b>{nArr}</b><span>Arrivées</span></div>
              <div className="kpi"><b>{nDone}</b><span>Parties</span></div>
              {me.role !== 'stag' && <div className="kpi"><b>{nUnpaid}</b><span>À payer</span></div>}
              {canCA && <div className="kpi"><b>{ar(caDay)}</b><span>{isPer ? 'CA période' : 'CA du jour'}</span></div>}
            </div>
            <div className="clock">{dayInfo(clock.iso).long}<b>{tmc(clock.min)}</b></div>
            {me.role !== 'stag' && (
            <div className="curbar" role="group" aria-label="Devise d'affichage">
              <span className="curl">En</span>
              {CURRENCIES.map((c) => (
                <button key={c.code} type="button" className={'cur' + (curCode === c.code ? ' on' : '')} aria-pressed={curCode === c.code} title={'Afficher en ' + c.lab} onClick={() => setCurrency(c.code)}>
                  <span className="flag sm" style={{ background: CUR_FLAGS[c.flag] }} />{c.code}
                </button>
              ))}
            </div>
            )}
            <div className="user">
              <span className="avatar">{me.name[0]}</span>
              <span className="un"><b>{me.name}</b><small>{role.n}</small></span>
              <button className="ibtn sm" onClick={onLogout} title="Changer d'utilisateur / se déconnecter">Quitter</button>
            </div>
          </header>

          {SHOP.includes(page) && <Shop page={page} db={db} setDb={setDb} canEdit={role.cat} canSell={canCA} onBill={(lines, done) => { billed.current = done; setModal({ type: 'cd', init: { ...newSale(), lines } }) }} />}
          {page && !SHOP.includes(page) && <Pages key={page} page={page} db={db} canCA={canCA} />}

          <div className="content">
            <section className="plan" aria-label="Planning" data-opt={optOpen ? '1' : '0'} data-mode={s.mode}>
              <div className="tools">
                <h1>
                  Planning des thérapeutes
                  <small>
                    {isPer ? viewName + ' · ' + perLabel : day.dow + ' ' + day.dm + '/' + day.iso.slice(2, 4)} · {nTh} thérapeutes
                    <span className="wk ok" title="OK : thérapeutes qui travaillent ce jour"><i />{nOk} OK</span>
                    <span className="wk no" title="OUT : thérapeutes qui ne travaillent pas ce jour"><i />{nOff} OUT</span>
                    <span className="wk dp day-only" title={isToday ? 'DISPO : thérapeutes OK libres en ce moment' : 'DISPO : thérapeutes OK sans réservation ce jour'}><i />{nDispo} DISPO</span>
                  </small>
                </h1>
                <div className="grp">
                  <button className="ibtn" onClick={() => step(-1)} aria-label={isPer ? 'Période précédente' : 'Jour précédent'}>
                    <Icon sw={2.4}><path d="M15 5l-7 7 7 7" /></Icon>
                  </button>
                  <button className="ibtn" onClick={goToday}>Aujourd'hui</button>
                  <button className={'ibtn' + (pop && pop.type === 'cal' ? ' act' : '')} aria-label="Choisir une date dans le calendrier" aria-haspopup="dialog" aria-expanded={!!(pop && pop.type === 'cal')} title="Calendrier" onClick={(e) => openPop('cal', e)}>
                    <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>
                  </button>
                  <button className="ibtn" onClick={() => step(1)} aria-label={isPer ? 'Période suivante' : 'Jour suivant'}>
                    <Icon sw={2.4}><path d="M9 5l7 7-7 7" /></Icon>
                  </button>
                </div>
                {!isPer && (
                  <button className="ibtn backper" onClick={() => showPeriod(s.view)} title="Revenir à toute la période">
                    <Icon size={14} sw={2.6}><path d="M15 5l-7 7 7 7" /></Icon>Voir : {viewName}
                  </button>
                )}
                <div className="grp opt-item day-only">
                  <span className="lbl">Pas</span>
                  <div className="seg">
                    {PAS.map((p) => (
                      <button key={p.k} className={on(s.pas === p.k)} aria-pressed={s.pas === p.k} onClick={set({ pas: p.k })} title={'Déplacer et redimensionner par pas de ' + p.l}>{p.l}</button>
                    ))}
                  </div>
                </div>
                <div className="grp zoom opt-item day-only">
                  <span className="lbl">Zoom</span>
                  <button className="ibtn" onClick={() => applyZoom(zoom / 1.25)} aria-label="Réduire l'échelle du temps">−</button>
                  <input type="range" min={ZOOM.min} max={ZOOM.max} step="1" value={zoom} onChange={(e) => applyZoom(+e.target.value)} aria-label="Curseur de zoom : heures et minutes" />
                  <button className="ibtn" onClick={() => applyZoom(zoom * 1.25)} aria-label="Agrandir l'échelle du temps">+</button>
                  <span className="zv">{Math.round((zoom / ZOOM.def) * 100)} %</span>
                </div>
                <div className="grp opt-item">
                  <span className="lbl">Tri</span>
                  <div className="seg">
                    {SORTS.map((o) => (
                      <button key={o.k} className={on(s.sort === o.k)} aria-pressed={s.sort === o.k} title={o.t} onClick={set({ sort: o.k })}>{o.l}</button>
                    ))}
                  </div>
                </div>
                <button className="btn blue" onClick={() => openCounter()} title="Vente Comptoir Direct : facturation sans réservation">Vente comptoir</button>
                <button className="btn pr" onClick={newBtn}>+ Réservation</button>
                <button className="ibtn optbtn" aria-expanded={optOpen} onClick={() => setOptOpen((o) => !o)}>
                  Options <Icon size={14} sw={2.6}>{optOpen ? <path d="M6 15l6-6 6 6" /> : <path d="M6 9l6 6 6-6" />}</Icon>
                </button>
              </div>

                            <div className="dwrap">
                <button className={'ibtn vbtn' + (pop && pop.type === 'view' ? ' act' : '')} aria-haspopup="menu" aria-expanded={!!(pop && pop.type === 'view')} title="Changer la période affichée (semaine, quinzaine, mois…)" onClick={(e) => openPop('view', e)}>
                    <Icon size={15}><path d="M3 5h18l-7 8v6l-4-2v-4z" /></Icon>
                    {(VIEWS.find((v) => v.k === s.view) || VIEWS[0]).l}
                    <Icon size={13} sw={2.6}><path d="M6 9l6 6 6-6" /></Icon>
                  </button>
                <div className="days" ref={daysRef} role="group" aria-label="Choisir le jour">
                {days.map((dd) => {
                  const n = countBy[dd.iso] || 0
                  return (
                    <button key={dd.iso} className={'day ' + (dd.iso === s.date && !isPer ? 'on' : dd.iso === clock.iso ? 'now' : '') + (dd.we ? ' we' : '')} onClick={() => goDate(dd.iso)} aria-pressed={dd.iso === s.date && !isPer}>
                      <b>{dd.dow + ' ' + dd.dm}</b>
                      <span>{n + ' réservation' + (n > 1 ? 's' : '')}</span>
                    </button>
                  )
                })}
              </div>
              </div>

              <div className="legend opt-item">
                <span className="lbl">Statut</span>
                <button className={'fchip ' + on(s.filter === 'all')} onClick={set({ filter: 'all' })}>Tous</button>
                {Object.entries(STATUS).map(([k, v]) => (
                  <button key={k} className={'fchip ' + on(s.filter === k)} onClick={set({ filter: k })}>
                    <span className="lg"><span className="sw" style={{ background: v.sw, borderColor: v.bd }} />{v.n}</span>
                  </button>
                ))}
                <span className="lg"><span className="sw" style={{ background: '#fff' }} />Libre</span>
                <span className="lg"><span className="sw" style={{ background: 'repeating-linear-gradient(135deg,#CFD6D2 0 4px,#E3E8E5 4px 8px)' }} />Ne travaille pas</span>
                <span className="lg"><span className="dot y" />OK</span>
                <span className="lg"><span className="dot n" />NON</span>
              </div>
              <div className="legend opt-item">
                <span className="lbl">Paiement</span>
                <span className="lg"><span className="pay mv">MV</span>MVola</span>
                <span className="lg"><span className="pay om">OM</span>Orange Money</span>
                <span className="lg"><span className="pay at">AT</span>Airtel Money</span>
                <span className="lg"><span className="pay vs">VISA</span>Carte</span>
                <span className="lg"><span className="pay ca">ESP</span>Espèces</span>
                <span className="hint day-only">
                  <Icon><rect x="6" y="2.5" width="12" height="19" rx="6" /><path d="M12 7v4" /></Icon>
                  <span className="h-mouse">Glisser = déplacer · bords = durée · Ctrl + molette = zoom · double-clic case libre = nouvelle réservation</span>
                  <span className="h-touch">Appui long puis glisser = déplacer · bords = durée · pincer = zoom · double-tap case libre = nouvelle réservation</span>
                </span>
              </div>

              {isPer && (
                <PeriodView
                  view={s.view} start={s.vs} n={rng.n} ths={thSorted} bks={perBks} blocks={db.blocks || []} filter={s.filter} today={clock.iso} selTh={s.selTh}
                  nameW={NW} caW={CAW} showCA={showCA} canCA={canCA}
                  onDay={openDay} onBooking={openBooking} onRange={showPeriod} onTh={selectTh}
                />
              )}

              <div
                className="scroller jour" ref={scrollRef}
                onMouseDown={panStart} onMouseMove={panMove} onMouseUp={panEnd} onMouseLeave={panEnd}
                onPointerDown={(e) => { if (e.pointerType === 'touch') lastTouchRef.current = Date.now() }}
                tabIndex={0} role="region" aria-label="Planning défilant, thérapeutes par heure"
              >
                <div className={'sheet' + (day.we ? ' we' : '')} style={{ width: sheetW, '--left': LEFT + 'px', '--nw': NW + 'px', '--okw': OKW + 'px', '--caw': CAW + 'px' }}>
                  <div className="hrow">
                    <div className="left">
                      <div className="hl-name">Thérapeute</div>
                      <div className="hl-ok" title={nOk + ' OK · ' + nOff + ' OUT · ' + nDispo + ' DISPO'}>OK</div>
                      {showCA && <div className="hl-ca">CA jour</div>}
                    </div>
                    <div className="hours">
                      {Array.from({ length: NH }, (_, i) => (
                        <HourCell key={i} label={tm((START + i) * 60).replace('H00', 'H')} cur={START + i === curH} hw={hw} pas={s.pas} pm={START + i >= 12} part={START + i === START ? 'Matin' : START + i === 12 ? 'Après-midi' : ''} />
                      ))}
                    </div>
                  </div>

                  <div className="rows" ref={rowsRef}>
                    {isToday && clock.min >= START * 60 && clock.min <= END * 60 && (
                      <div className="nowline" style={{ left: LEFT + (clock.min - START * 60) * ppm }}><i>{tm(clock.min)}</i></div>
                    )}
                    {thSorted.map((t) => {
                      const mine = bkAll.filter((b) => b.th === t.id)
                      return (
                        <div className={'row' + (s.selTh === t.id ? ' sel' : '')} id={'row-' + t.id} key={t.id}>
                          <div className="left">
                            <button className="c-name" onClick={() => selectTh(t.id)} aria-label={'Profil de ' + t.name}>
                              <span className="flag" style={flagStyle(t.fl)} title={FLAGS[t.fl].n} />
                              <span className="nm"><b>{t.name}</b><small>{t.age + ' ans'}</small></span>
                            </button>
                            <div className={'c-ok ' + (t.ok ? 'y' : 'n')}><span className={'dot ' + (t.ok ? 'y' : 'n')} />{t.ok ? 'OK' : 'NON'}</div>
                            {showCA && <div className="c-ca">{fmt(mine.reduce((a, b) => a + b.amt, 0))}<small>{mine.length + ' rés.'}</small></div>}
                          </div>
                          <div className="lane" style={{ width: laneW, backgroundImage: laneBg }} onDoubleClick={(e) => onLaneDbl(e, t)} onPointerDown={onLaneDown} onPointerUp={(e) => onLaneUp(e, t)} onPointerCancel={() => { laneDown.current = null }}>
                            {gridLines}
                            {!t.ok && (
                              <div className="off">
                                <Icon sw={2.2}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></Icon>
                                Ne travaille pas aujourd'hui
                              </div>
                            )}
                            {(db.blocks || []).filter((x) => x.th === t.id && day.iso >= x.from && day.iso <= x.to).map((x) => (
                              [['am', x.sm, Math.min(x.em, NOON)], ['pm', Math.max(x.sm, NOON), x.em]].filter(([, a, z]) => z > a).map(([k, a, z], i) => (
                                <div key={x.id + k} className={'blkd ' + k} style={{ left: (a - START * 60) * ppm, width: (z - a) * ppm }} title={'Indisponible · ' + (k === 'am' ? 'matin' : 'après-midi') + ' ' + tm(x.sm) + ' – ' + tm(x.em) + (x.reason ? ' · ' + x.reason : '')}>
                                  <span>{i === 0 || k === 'pm' ? 'Indisponible' + (x.reason ? ' · ' + x.reason : '') : ''}</span>
                                </div>
                              ))
                            ))}
                          </div>
                        </div>
                      )
                    })}

                    <div className="layer" style={{ left: LEFT, width: laneW }}>
                      {bkAll.map((b) => {
                        const p = b.pay ? PAY[b.pay] : null
                        const w = b.dm * ppm
                        const dragging = drag && drag.id === b.id
                        const nx = NEXT_ST[b.st]
                        return (
                          <div
                            key={b.id} role="button" tabIndex={0} data-booking="1"
                            className={'blk ' + b.st + (s.filter !== 'all' && s.filter !== b.st ? ' dim' : '') + (dragging ? ' drg' : '') + (s.selBk === b.id && s.selBy === 'touch' ? ' sel' : '') + (b.bad ? ' bad' : '') + (hiBk === b.id ? ' found' : '') + (w < 110 ? ' nar' : '') + (w < 56 ? ' tiny' : '')}
                            style={{
                              left: (b.sm - START * 60) * ppm + 2, width: Math.max(6, w - 4),
                              top: 'calc(' + rowIdx[b.th] + ' * 100% / ' + nTh + ' + 3px)', height: 'calc(100% / ' + nTh + ' - 6px)'
                            }}
                            onPointerDown={(e) => onBlkDown(e, b)} onPointerMove={onBlkMove}
                            onPointerUp={(e) => onBlkUp(e, b)} onPointerCancel={onBlkCancel}
                            onDoubleClick={() => openEdit(b.id)} onKeyDown={(e) => onBlkKey(e, b)}
                            onContextMenu={(e) => e.preventDefault()}
                            onPointerEnter={(e) => {
                              if (e.pointerType !== 'mouse' || dragRef.current) return
                              const r = e.currentTarget.getBoundingClientRect()
                              setS((q) => ({ ...q, tip: b.id, tipR: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }))
                            }}
                            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setS((q) => (q.tip ? { ...q, tip: null } : q)) }}
                            aria-label={(b.c ? b.c.name : '') + ', ' + b.q + ', ' + tm(b.sm) + ' à ' + tm(b.sm + b.dm) + ', ' + ar(b.amt) + ', ' + STATUS[b.st].n + '. Entrée pour modifier, Suppr pour supprimer.'}
                          >
                            <i className="rz l" data-rz="l" />
                            <span className="acts" data-act="1">
                              {nx && (
                                <button type="button" data-act="1" title={nx === 'arr' ? 'Marquer : thérapeute arrivée' : 'Marquer : thérapeute partie'} aria-label="Changer le statut" onClick={() => advance(b)}>
                                  <Icon size={13} sw={2.6}>{nx === 'arr' ? <path d="M5 12l4.5 4.5L19 7" /> : <path d="M5 12h14M13 6l6 6-6 6" />}</Icon>
                                </button>
                              )}
                              <button type="button" data-act="1" title="Dupliquer sur un autre jour (même heure, même lieu)" aria-label="Dupliquer la réservation" onClick={() => askDay('dup', b)}>
                                <Icon size={13} sw={2.2}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></Icon>
                              </button>
                              <button type="button" data-act="1" title="Déplacer vers un autre jour" aria-label="Déplacer la réservation" onClick={() => askDay('move', b)}>
                                <Icon size={13} sw={2.2}><rect x="3" y="5" width="14" height="14" rx="2" /><path d="M3 10h14M8 3v4M12 3v4M19 12l3 3-3 3M22 15h-7" /></Icon>
                              </button>
                              <button type="button" data-act="1" title="Modifier (double-clic)" aria-label="Modifier la réservation" onClick={() => openEdit(b.id)}>
                                <Icon size={13} sw={2.4}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></Icon>
                              </button>
                              <button type="button" data-act="1" className="del" title="Annuler la réservation (Jaune seulement)" aria-label="Annuler la réservation" onClick={() => askCancel(b.id)}>
                                <Icon size={13} sw={2.4}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>
                              </button>
                            </span>
                            <span className="l1">
                              <Icon size={11} sw={2.4}><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon>
                              <span>{b.q}</span>
                              {b.st === 'done' && <Icon size={12} sw={3} style={{ marginLeft: 'auto' }}><path d="M5 12l4.5 4.5L19 7" /></Icon>}
                            </span>
                            <span className="l2"><span className="flag sm" style={flagStyle(b.c.fl)} /><span className="t">{b.c.name}</span></span>
                            <span className="l3">
                              <span>{fmt(b.amt)}</span>
                              <span className={'pay ' + (p ? p.c : 'np')} title={p ? p.n : 'Paiement en attente'}>{p ? p.t : 'À payer'}</span>
                            </span>
                            <i className="rz r" data-rz="r" />
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="foot">
                    <div className="frow">
                      <div className="left">{compact ? 'Libres / occup.' : 'Thérapeutes libres / occupées'}</div>
                      <div className="hours">
                        {footCells.map((f, i) => (
                          <div className="fcell" key={i} style={{ width: hw }}>
                            <span className="pill g" title="Libres">{f.free}</span>
                            <span className="pill b" title="Occupées">{f.busy}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {canCA && (
                    <div className="frow">
                      <div className="left">CA / heure</div>
                      <div className="hours">
                        {footCells.map((f, i) => (
                          <div className="fcell" key={i} style={{ width: hw }}><span className="pill c">{f.ca}</span></div>
                        ))}
                      </div>
                    </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {canCA && <aside className="side" aria-label="Détails">
              {s.panel === 'summary' && (
                <>
                  <div className="sp-h"><h2>Cumul du chiffre d'affaires</h2></div>

                  {th && (
                    <div className="thprof">
                      <div className="pf">
                        <span className="avl" style={{ background: AV[(th.t.id.charCodeAt(0) + th.t.id.charCodeAt(2)) % AV.length] }}>{th.t.name[0]}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h2>{th.t.name} <span className="flag" style={flagStyle(th.t.fl)} title={FLAGS[th.t.fl].n} /></h2>
                          <small>{th.t.age} ans · {th.nat}</small>
                        </div>
                        <span className={'okchip ' + (th.t.ok ? 'y' : 'n')}><span className={'dot ' + (th.t.ok ? 'y' : 'n')} />{th.t.ok ? 'OK · travaille' : 'NON · ne travaille pas'}</span>
                        <button className="ibtn sm" onClick={() => setS((p) => ({ ...p, selTh: null }))} aria-label="Fermer le profil">
                          <Icon size={13} sw={2.6}><path d="M6 6l12 12M18 6L6 18" /></Icon>
                        </button>
                      </div>
                      <div className="stat3">
                        <div className="stat"><b>{num(th.t.ca)}</b><span>CA du mois</span></div>
                        <div className="stat"><b>{th.t.n}</b><span>Massages</span></div>
                        <div className="stat"><b>{th.commTxt}</b><span>Commission du mois</span></div>
                      </div>
                      <div className="stat3">
                        <div className="stat"><b>{th.dayN}</b><span>Réservations du jour</span></div>
                        <div className="stat"><b>{num(th.dayCa)}</b><span>CA du jour</span></div>
                        <div className="stat"><b>{pct(th.tr.rate)}</b><span>Commission actuelle</span></div>
                      </div>
                      <div className="pdet">
                        <div><span>Téléphone</span><b>{th.t.tel}</b></div>
                        <div><span>Ancienneté</span><b>Depuis {th.t.since} · {Math.max(0, +clock.iso.slice(0, 4) - th.t.since)} ans</b></div>
                        <div><span>Note moyenne</span><b>★ {String(th.t.rate).replace('.', ',')} / 5</b></div>
                        <div><span>Langues</span><b>{th.t.langs.join(', ')}</b></div>
                        <div><span>Zone habituelle</span><b>{th.t.zone}</b></div>
                        <div className="spc">{th.t.spec.map((x) => <span key={x} className="chip t2">{x}</span>)}</div>
                      </div>
                      <div className="bar"><i style={{ width: th.pct + '%' }} /><u style={{ left: '40%' }} /><u style={{ left: '80%' }} /></div>
                      <p className="note">{th.nextMsg}</p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn pr" style={{ flex: 1 }} onClick={() => { const el = document.getElementById((isPer ? 'prow-' : 'row-') + th.t.id); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }}>Voir son planning</button>
                        <button className="btn" style={{ flex: 1 }} onClick={() => toggleOk(th.t.id)}>{th.t.ok ? 'Marquer absente' : 'Marquer présente'}</button>
                      </div>
                    </div>
                  )}

                  <div className="stat3">
                    <div className="stat"><b>{num(caDay)}</b><span>{isPer ? 'CA période' : 'CA du jour'}</span></div>
                    <div className="stat"><b>{num(commDay)}</b><span>{isPer ? 'Commission période' : 'Commission du jour'}</span></div>
                    <div className="stat"><b>{shownBks.length}</b><span>Réservations</span></div>
                  </div>
                  <div className="stat3 ctr">
                    <div className="stat ok" title="Thérapeutes qui travaillent ce jour"><b>{nOk}</b><span>OK</span></div>
                    <div className="stat no" title="Thérapeutes qui ne travaillent pas ce jour"><b>{nOff}</b><span>OUT</span></div>
                    <div className="stat dp" title={isToday ? 'Thérapeutes OK libres en ce moment' : 'Thérapeutes OK sans réservation ce jour'}><b>{nDispo}</b><span>DISPO</span></div>
                  </div>
                  <div className="tabs" role="tablist">
                    <button className={on(s.tab === 'th')} onClick={set({ tab: 'th' })} role="tab" aria-selected={s.tab === 'th'}>Par thérapeute</button>
                    <button className={on(s.tab === 'cl')} onClick={set({ tab: 'cl' })} role="tab" aria-selected={s.tab === 'cl'}>Par client</button>
                  </div>
                  {s.tab === 'th' && (
                    <>
                      <p className="note">CA du mois. Quand la thérapeute atteint un palier, sa commission baisse et une prime peut s'ajouter.</p>
                      {rankTh.map((t, i) => {
                        const k = tierOf(t.ca)
                        return (
                          <button className={'li' + (s.selTh === t.id ? ' sel' : '')} key={t.id} onClick={() => selectTh(t.id)}>
                            <span className="r1">
                              <span className="rk">{i + 1}</span>
                              <span className="flag" style={flagStyle(t.fl)} title={FLAGS[t.fl].n} />
                              <span className="nm">{t.name}</span>
                              <span className={'chip t' + (k + 1)}>{pct(TIERS[k].rate)}</span>
                              <span className="am">{num(t.ca)}</span>
                            </span>
                            <span className="bar">
                              <i style={{ width: Math.min(t.ca / 5000000, 1) * 100 + '%' }} />
                              <u style={{ left: '40%' }} /><u style={{ left: '80%' }} />
                            </span>
                            <span className="sub"><span className="dot y" />{t.age} ans · {FLAGS[t.fl].lab} · {t.n} massages</span>
                          </button>
                        )
                      })}
                      {db.th.filter((t) => !t.ok).map((t) => (
                        <button className={'li inactive' + (s.selTh === t.id ? ' sel' : '')} key={t.id} onClick={() => selectTh(t.id)}>
                          <span className="r1">
                            <span className="rk">–</span>
                            <span className="flag" style={flagStyle(t.fl)} />
                            <span className="nm">{t.name}</span>
                            <span className="chip t1">NON</span>
                          </span>
                          <span className="sub"><span className="dot n" />{t.age} ans · {FLAGS[t.fl].lab} · ne travaille pas</span>
                        </button>
                      ))}
                    </>
                  )}
                  {s.tab === 'cl' && (
                    <>
                      <p className="note">CA cumulé depuis l'inscription. Le niveau de la carte de fidélité suit ce cumul.</p>
                      <button className="li cdl" onClick={() => openCounter()}>
                        <span className="r1"><span className="rk">★</span><span className="nm">{counterCl.name}</span><span className="chip t2">Vente directe</span></span>
                        <span className="note">Facturation sans réservation · {salesDay.length} vente{salesDay.length > 1 ? 's' : ''} aujourd'hui</span>
                      </button>
                      {rankCl.map((c, i) => {
                        const v = clView(c)
                        return (
                          <button className="li" key={c.id} onClick={() => setS((p) => ({ ...p, panel: 'client', selCl: c.id }))}>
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

              {s.panel === 'client' && cl && (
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
                    <div className="stamps">{cl.stampList.map((st, i) => <div key={i} className={'st ' + st.cls}>{st.txt}</div>)}</div>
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
            </aside>}
          </div>
        </div>
      </div>

      {tip && <Tip key={tip.id} t={tip} />}

      {selB && s.selBy === 'touch' && !drag && !modal && (() => {
        const nx = NEXT_ST[selB.st]
        const go = (fn) => () => { setS((p) => ({ ...p, selBk: null })); fn() }
        return (
          <div className="abar" role="toolbar" aria-label="Actions sur la réservation">
            <div className="ab-i">
              <b>{selB.c ? selB.c.name : 'Client'}</b>
              <span>{tm(selB.sm)} – {tm(selB.sm + selB.dm)} · {thOf(selB.th).name} · {ar(selB.amt)}</span>
            </div>
            <div className="ab-b">
              {nx && <button type="button" className="pr" onClick={go(() => advance(selB))}><Icon size={18} sw={2.6}>{nx === 'arr' ? <path d="M5 12l4.5 4.5L19 7" /> : <path d="M5 12h14M13 6l6 6-6 6" />}</Icon>{nx === 'arr' ? 'Arrivée' : 'Partie'}</button>}
              <button type="button" onClick={go(() => openEdit(selB.id))}><Icon size={18} sw={2.4}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /></Icon>Modifier</button>
              <button type="button" onClick={go(() => askDay('dup', selB))}><Icon size={18} sw={2.2}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></Icon>Dupliquer</button>
              <button type="button" onClick={go(() => askDay('move', selB))}><Icon size={18} sw={2.2}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>Autre jour</button>
              <button type="button" className="del" onClick={go(() => askCancel(selB.id))}><Icon size={18} sw={2.4}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>Annuler</button>
              <button type="button" className="x" aria-label="Fermer" onClick={() => setS((p) => ({ ...p, selBk: null }))}><Icon size={18} sw={2.6}><path d="M6 6l12 12M18 6L6 18" /></Icon></button>
            </div>
          </div>
        )
      })()}

      {drag && (
        <div className={'dragtip' + (drag.valid ? '' : ' bad')} style={{ left: Math.max(8, Math.min(drag.x + (drag.touch ? -60 : 16), window.innerWidth - 300)), top: drag.touch ? Math.max(8, drag.y - 96) : drag.y + 18 }}>
          {tm(drag.sm)} – {tm(drag.sm + drag.dm)} · {thOf(drag.th).name}
          {!drag.valid && <small>{drag.err}</small>}
        </div>
      )}

      {modal && modal.type === 'bk' && (
        <BookingModal init={modal.init} isNew={modal.isNew} db={db} onClose={() => setModal(null)} onSave={saveBooking} onAddClient={addClient} onDelete={(id) => askCancel(id, modal)} />
      )}
      {modal && modal.type === 'cd' && (
        <BookingModal key={modal.init.id} counter init={modal.init} isNew={!(db.sales || []).some((x) => x.id === modal.init.id)} db={db}
          sales={salesDay} onPickSale={(x) => openCounter(x)} onNewSale={() => openCounter()}
          onClose={() => { billed.current = null; setModal(null) }} onSave={saveSale} onAddClient={addClient} onDelete={deleteSale} />
      )}
      {modal && modal.type === 'blk' && <BlockModal db={db} setDb={setDb} today={clock.iso} date={s.date} onClose={() => setModal(null)} />}
      {modal && modal.type === 'cat' && <CatalogModal db={db} setDb={setDb} onClose={() => setModal(null)} />}
      {modal && modal.type === 'set' && <SettingsModal db={db} setDb={setDb} users={users} setUsers={setUsers} me={me} onClose={() => setModal(null)} onReset={resetDemo} />}
      {modal && modal.type === 'del' && (() => {
        const b = db.bks.find((x) => x.id === modal.id)
        const c = b && clOf(b.cl)
        return (
          <div className="mback top" {...backdrop(() => setModal(modal.back || null))}>
            <div className="modal sm" role="alertdialog" aria-label="Annulation de la réservation">
              <div className="mh"><h2>ANNULATION DE LA RÉSERVATION</h2></div>
              <div className="mb">
                {b ? (
                  <>
                    <p className="vq">Validez-vous l’annulation de la réservation ?</p>
                    <p><b>{c ? c.name : 'Client'}</b> · {thOf(b.th).name} · {dayInfo(b.date).full} · {tm(b.sm)} – {tm(b.sm + b.dm)} · {ar(bookingAmt(b))}</p>
                    {b.fct ? <span className="err" style={{ display: 'block' }}>Une facture est déjà émise ({docNo(db.settings.fctPre, b.fctYear, b.fct)}) : l’annulation sera refusée.</span> : <span className="note">Annulation faite par {me.name} (enregistrée dans le journal).</span>}
                  </>
                ) : <p>Réservation introuvable.</p>}
              </div>
              <div className="mf">
                <span style={{ flex: 1 }} />
                <button className="btn no" onClick={() => setModal(modal.back || null)}>NON</button>
                <button className="btn yes" autoFocus onClick={() => deleteBooking(modal.id)}>OUI</button>
              </div>
            </div>
          </div>
        )
      })()}

      {modal && modal.type === 'rz' && (() => {
        const b = db.bks.find((x) => x.id === modal.id)
        if (!b) return null
        const c = clOf(b.cl)
        const ext = modal.dm > modal.o.dm
        const moveEnd = modal.sm === modal.o.sm                    // bord droit déplacé
        const a = ext ? modal.sm : moveEnd ? modal.o.sm + modal.o.dm : modal.o.sm
        const z = ext ? modal.sm + modal.dm : moveEnd ? modal.sm + modal.dm : modal.sm
        return (
          <div className="mback top" {...backdrop(() => setModal(null))}>
            <div className="modal sm vmsg" role="alertdialog" aria-label={ext ? 'Prolongation' : 'Réduction'}>
              <div className="mh"><h2>{ext ? 'PROLONGATION' : 'RÉDUCTION'}</h2></div>
              <div className="mb vc">
                <p>Validez-vous la Réservation de <b>{c ? c.name : 'Client'}</b></p>
                <p className="big">De {hh(a)} à {hh(z)}</p>
                <p className="note">Horaire : {tm(modal.o.sm)} – {tm(modal.o.sm + modal.o.dm)} → {tm(modal.sm)} – {tm(modal.sm + modal.dm)} · {thOf(b.th).name}</p>
              </div>
              <div className="mf" style={{ justifyContent: 'center' }}>
                <button className="btn yes" autoFocus onClick={() => applyResize(modal)}>OUI</button>
                <button className="btn no" onClick={() => setModal(null)}>NON</button>
              </div>
            </div>
          </div>
        )
      })()}

      {modal && modal.type === 'dm' && (() => {
        const b = db.bks.find((x) => x.id === modal.id)
        if (!b) return null
        const c = clOf(b.cl)
        const dup = modal.mode === 'dup'
        const upd = (o) => setModal((m) => ({ ...m, err: '', ...o }))
        return (
          <div className="mback top" {...backdrop(() => setModal(null))}>
            <div className="modal sm vmsg" role="dialog" aria-label={dup ? 'Dupliquer la réservation' : 'Déplacer la réservation'}>
              <div className="mh"><h2>{dup ? 'DUPLIQUER' : 'DÉPLACER'} LA RÉSERVATION <small>{c ? c.name : ''} · {dayInfo(b.date).full} · {tm(b.sm)} – {tm(b.sm + b.dm)} · {b.q}</small></h2></div>
              {modal.step === 1 ? (
                <>
                  <div className="mb">
                    <p className="note">{dup
                      ? 'DUPLIQUER : même HEURE et même LIEU, sur un autre jour. La copie est une nouvelle réservation (jaune, non payée).'
                      : 'DÉPLACER : si le matin n’est pas possible, la réservation passe à l’après-midi ou à DEMAIN, selon le choix du client.'}</p>
                    <div className="grid g2">
                      <Field2 label="Nouvelle date"><input type="date" value={modal.date} onChange={(e) => e.target.value && upd({ date: e.target.value })} /></Field2>
                      {dup
                        ? <Field2 label="Heure · lieu"><input readOnly value={tm(b.sm) + ' · ' + (b.q || '—')} /></Field2>
                        : <Field2 label="Début"><input type="time" min={tmc(START * 60)} max={tmc(END * 60)} value={tmc(modal.sm)} onChange={(e) => upd({ sm: parseTime(e.target.value) })} /></Field2>}
                    </div>
                    {!dup && (
                      <div className="grid g2">
                        <Field2 label="Thérapeute">
                          <select value={modal.th} onChange={(e) => upd({ th: e.target.value })}>
                            {db.th.filter((x) => x.ok || x.id === b.th).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                          </select>
                        </Field2>
                        <Field2 label="Choix du client">
                          <select value={modal.reason} onChange={(e) => upd({ reason: e.target.value })}>
                            <option value="">—</option>
                            <option value="Matin impossible → après-midi">Matin impossible → après-midi</option>
                            <option value="Reporté à DEMAIN">Reporté à DEMAIN</option>
                            <option value="Autre jour (choix du client)">Autre jour (choix du client)</option>
                          </select>
                        </Field2>
                      </div>
                    )}
                    {modal.err && <div className="err" role="alert">{modal.err}</div>}
                  </div>
                  <div className="mf">
                    <span style={{ flex: 1 }} />
                    <button className="btn" onClick={() => setModal(null)}>Annuler</button>
                    <button className="btn pr" onClick={() => {
                      if (modal.date === b.date) return upd({ err: 'Choisissez un AUTRE jour.' })
                      const e2 = canPlace(dup ? '' : b.id, dup ? b.th : modal.th, dup ? b.sm : modal.sm, b.dm, modal.date)
                      if (e2) return upd({ err: e2 })
                      setModal((m) => ({ ...m, step: 2, err: '' }))
                    }}>Valider</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb vc">
                    <p className="vq">Validez-vous {dup ? 'de dupliquer' : 'de déplacer'} la réservation ?</p>
                    <p className="big">{dayInfo(modal.date).full} · {tm(dup ? b.sm : modal.sm)} – {tm((dup ? b.sm : modal.sm) + b.dm)}</p>
                    <p className="note">{thOf(dup ? b.th : modal.th).name}{modal.reason ? ' · ' + modal.reason : ''} · fait par {me.name}</p>
                  </div>
                  <div className="mf" style={{ justifyContent: 'center' }}>
                    <button className="btn yes" autoFocus onClick={() => runDay(modal)}>OUI</button>
                    <button className="btn no" onClick={() => setModal(null)}>NON</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )
      })()}

      {pop && pop.type === 'cal' && calM && (
        <CalendarPop pop={pop} calM={calM} setCalM={setCalM} date={s.date} today={clock.iso} countBy={countBy}
          onPick={(iso) => { goDate(iso); setPop(null) }} onClose={() => setPop(null)} />
      )}
      {pop && pop.type === 'view' && (
        <ViewMenu pop={pop} view={s.view} onPick={setView} onCatalog={() => { setPop(null); setModal({ type: 'cat' }) }} onBlock={() => { setPop(null); setModal({ type: 'blk' }) }} onClose={() => setPop(null)} />
      )}

      {toast && <div className={'toast ' + toast.kind} role="status" key={toast.k}>{toast.msg}</div>}
    </>
  )
}

// ===================== Connexion (profils utilisateurs) =====================
const UKEY = 'planning-users-v1', SKEY = 'planning-session-v1', EKEY = 'planning-employees5-v1'
export default function App() {
  const [users, setUsers] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem(UKEY))
      if (!(Array.isArray(u) && u.length)) return USERS0
      if (localStorage.getItem(EKEY)) return u
      localStorage.setItem(EKEY, '1')                       // une seule fois : ajoute les 5 employés
      const have = new Set(u.map((x) => x.id))
      return [...u, ...EMPLOYEES0.filter((x) => !have.has(x.id) && !u.some((y) => y.code === x.code))]
    } catch { return USERS0 }
  })
  const [uid, setUid] = useState(() => { try { return sessionStorage.getItem(SKEY) } catch { return null } })
  useEffect(() => { try { localStorage.setItem(UKEY, JSON.stringify(users)) } catch { /* stockage indisponible */ } }, [users])
  const me = users.find((u) => u.id === uid)
  const login = (code) => {
    const u = users.find((x) => x.code === code)
    if (!u) return false
    try { sessionStorage.setItem(SKEY, u.id) } catch { /* ignoré */ }
    setUid(u.id)
    return true
  }
  const logout = () => { try { sessionStorage.removeItem(SKEY) } catch { /* ignoré */ } setUid(null) }
  if (!me) return <Login onLogin={login} users={users} />
  return <Planning key={me.id} me={me} users={users} setUsers={setUsers} onLogout={logout} />
}
