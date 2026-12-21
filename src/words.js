// Montant en lettres (français) : « 355 000 » → « Trois cent cinquante-cinq mille Ariary »
import { getCode, getRates, curOf } from './currency'

const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']

// 0–99
function below100(n) {
  if (n < 20) return U[n]
  const d = Math.floor(n / 10), u = n % 10
  if (d <= 6) return u === 0 ? T[d] : u === 1 ? T[d] + '-et-un' : T[d] + '-' + U[u]
  if (d === 7) return u === 1 ? 'soixante-et-onze' : 'soixante-' + U[10 + u]
  if (d === 8) return u === 0 ? 'quatre-vingts' : 'quatre-vingt-' + U[u]
  return 'quatre-vingt-' + U[10 + u]
}
// 0–999 ; `end` = le nombre termine le mot (« cents » / « quatre-vingts » prennent le s)
function below1000(n, end) {
  const c = Math.floor(n / 100), r = n % 100
  let out = ''
  if (c) out = (c === 1 ? 'cent' : U[c] + ' cent') + (r === 0 && end && c > 1 ? 's' : '')
  if (r) out += (out ? ' ' : '') + below100(r)
  if (n % 100 === 80 && !end) out = out.replace(/quatre-vingts$/, 'quatre-vingt')
  return out
}
export function numWords(n) {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'zéro'
  const parts = []
  const bn = Math.floor(n / 1e9), mi = Math.floor((n % 1e9) / 1e6), th = Math.floor((n % 1e6) / 1e3), rest = n % 1e3
  if (bn) parts.push(below1000(bn, false) + ' milliard' + (bn > 1 ? 's' : ''))
  if (mi) parts.push(below1000(mi, false) + ' million' + (mi > 1 ? 's' : ''))
  if (th) parts.push(th === 1 ? 'mille' : below1000(th, false) + ' mille')
  if (rest) parts.push(below1000(rest, true))
  return parts.join(' ')
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const NOUN = {
  MGA: ['Ariary', 'Ariary'], EUR: ['Euro', 'Euros'], USD: ['Dollar US', 'Dollars US'],
  CHF: ['Franc suisse', 'Francs suisses'], JPY: ['Yen', 'Yen']
}
// Montant (en MGA) → texte dans la devise d'affichage : « 65,78 (Soixante-cinq Euros et soixante-dix-huit cts) »
export function amountInWords(mga, code = getCode()) {
  const d = curOf(code)
  const v = Number(((Number(mga) || 0) / (getRates()[d.code] || 1)).toFixed(d.dec))
  const whole = Math.floor(Math.abs(v) + 1e-9)
  const cents = d.dec ? Math.round((Math.abs(v) - whole) * 100) : 0
  const noun = NOUN[d.code] || [d.lab, d.lab]
  let w = numWords(whole) + ' ' + (whole > 1 ? noun[1] : noun[0])
  if (cents) w += ' et ' + numWords(cents) + ' cts'
  return cap(w)
}
