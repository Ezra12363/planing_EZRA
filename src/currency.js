// Devise d'affichage. Toutes les données restent stockées en Ariary (MGA) ;
// seuls l'affichage et la saisie des montants sont convertis.
import { useSyncExternalStore } from 'react'

export const CURRENCIES = [
  { code: 'MGA', lab: 'Ariary', flag: 'MG', dec: 0 },
  { code: 'EUR', lab: 'Euro', flag: 'EU', dec: 2 },
  { code: 'USD', lab: 'Dollar US', flag: 'US', dec: 2 },
  { code: 'CHF', lab: 'Franc suisse', flag: 'CH', dec: 2 },
  { code: 'JPY', lab: 'Yen', flag: 'JP', dec: 0 }
]
export const CUR_FLAGS = {
  MG: 'linear-gradient(90deg,#fff 0 33%,transparent 33%),linear-gradient(180deg,#FC3D32 0 50%,#007E3A 50% 100%)',
  EU: 'radial-gradient(circle at 50% 50%,#039 0 30%,#FC0 32% 52%,#039 54%)',
  US: 'linear-gradient(#3C3B6E,#3C3B6E) 0 0/45% 55% no-repeat,repeating-linear-gradient(180deg,#B22234 0 7.7%,#fff 7.7% 15.4%)',
  CH: 'linear-gradient(#fff,#fff) 50% 50%/62% 18% no-repeat,linear-gradient(#fff,#fff) 50% 50%/18% 62% no-repeat,#D52B1E',
  JP: 'radial-gradient(circle at 50% 50%,#BC002D 0 30%,#fff 33%)'
}
// 1 unité de la devise = X MGA (valeurs indicatives, modifiables dans Réglages)
export const DEFAULT_RATES = { MGA: 1, EUR: 5200, USD: 4500, CHF: 5600, JPY: 29 }

const K_CUR = 'pt-currency', K_RATES = 'pt-rates', K_META = 'pt-rates-meta'
const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* stockage indisponible */ } }

let code = read(K_CUR, 'MGA')
if (!CURRENCIES.some((c) => c.code === code)) code = 'MGA'
let rates = { ...DEFAULT_RATES, ...read(K_RATES, {}), MGA: 1 }
// meta : date du taux (AAAA-MM-JJ), mode automatique (suit le taux du jour) et devises modifiées à la main
let meta = { date: '', auto: true, manual: {}, status: '', ...read(K_META, {}) }
let ver = 0
const subs = new Set()
const emit = () => { ver += 1; subs.forEach((f) => f()) }

export const getCode = () => code
export const getRates = () => rates
export const setCurrency = (c) => { if (!CURRENCIES.some((x) => x.code === c) || c === code) return; code = c; write(K_CUR, c); emit() }
const todayIso = () => {
  try {
    const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Indian/Antananarivo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
    const g = (t) => p.find((x) => x.type === t).value
    return g('year') + '-' + g('month') + '-' + g('day')
  } catch { return new Date().toISOString().slice(0, 10) }
}
const saveMeta = (o) => { meta = { ...meta, ...o }; write(K_META, meta) }
export const getMeta = () => meta
// taux modifié À LA MAIN : il reste valable tant qu'on ne repasse pas en automatique
export const setRate = (c, v) => {
  if (c === 'MGA' || !(v > 0)) return
  rates = { ...rates, [c]: v }; write(K_RATES, rates)
  saveMeta({ date: todayIso(), manual: { ...meta.manual, [c]: true } }); emit()
}
export const resetRates = () => { rates = { ...DEFAULT_RATES }; write(K_RATES, rates); saveMeta({ date: todayIso(), manual: {}, status: '' }); emit() }
export const setAutoRates = (on) => { saveMeta({ auto: !!on, ...(on ? { manual: {} } : {}) }); emit(); if (on) refreshRates(true) }
// Taux du jour récupérés automatiquement (service public de taux de change, sans clé).
// Les devises modifiées à la main ne sont jamais écrasées ; si le réseau est indisponible, les derniers taux restent en place.
const RATES_URL = 'https://open.er-api.com/v6/latest/MGA'
let busy = false
export const refreshRates = async (force) => {
  if (busy || !meta.auto) return false
  if (!force && meta.date === todayIso() && meta.status === 'ok') return true
  busy = true
  try {
    const r = await fetch(RATES_URL, { cache: 'no-store' })
    const j = await r.json()
    if (!j || !j.rates) throw new Error('réponse vide')
    const next = { ...rates }
    for (const c of CURRENCIES) {
      if (c.code === 'MGA' || meta.manual[c.code]) continue
      const perMga = j.rates[c.code]
      if (perMga > 0) next[c.code] = Math.round((1 / perMga) * 100) / 100
    }
    rates = next; write(K_RATES, rates)
    saveMeta({ date: todayIso(), status: 'ok' }); emit()
    return true
  } catch {
    saveMeta({ status: 'offline' }); emit()
    return false
  } finally { busy = false }
}
export const rateDateTxt = () => {
  const d = meta.date || todayIso()
  return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4)
}
// à appeler en haut d'un composant : le re-rend quand la devise / les taux changent
export const useCurrency = () => {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => ver)
  return code
}

const curDef = () => CURRENCIES.find((c) => c.code === code)
export const curOf = (c) => CURRENCIES.find((x) => x.code === c) || CURRENCIES[0]
// montant MGA -> texte dans UNE devise donnée (sans changer la devise d'affichage)
export const moneyIn = (n, c) => {
  const d = curOf(c), v = (Number(n) || 0) / (rates[d.code] || 1)
  const [i, f] = Math.abs(v).toFixed(d.dec).split('.')
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : '')
}
// documents imprimés : pas de « ,00 » inutile après la virgule
export const noZero = (s) => String(s).replace(/,00(?!\d)/g, '')
// montant MGA -> texte dans la devise choisie, SANS symbole (« 1 234 567 » / « 12,50 »)
export const money = (n) => {
  const v = (Number(n) || 0) / rates[code]
  const s = Math.abs(v).toFixed(curDef().dec)
  const [i, f] = s.split('.')
  const out = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : '')
  return (v < 0 && Number(s) !== 0 ? '-' : '') + out
}
// texte saisi (dans la devise choisie) -> montant MGA
export const parseMoney = (s) => {
  const n = parseFloat(String(s).replace(/[\s\u00a0]/g, '').replace(',', '.').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? Math.round(n * rates[code]) : 0
}
