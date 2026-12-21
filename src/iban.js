// IBAN alphanumérique : MGXX – XXXX – XXXX – XXXX – XXXX – XXXX – XXX (Madagascar)  ·  FRXX – XXXX – … (France)
export const IBAN_SEP = ' – '
export const ibanClean = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34)
export const ibanFormat = (v) => (ibanClean(v).match(/.{1,4}/g) || []).join(IBAN_SEP)
export const IBAN_LEN = { MG: 27, FR: 27, CH: 21, BE: 16, DE: 22, ES: 24, IT: 27, NO: 15, GB: 22, MU: 30 }
// contrôle mod-97 (norme ISO 13616)
export function ibanValid(v) {
  const s = ibanClean(v)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false
  if (IBAN_LEN[s.slice(0, 2)] && IBAN_LEN[s.slice(0, 2)] !== s.length) return false
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => c.charCodeAt(0) - 55)
  let m = 0
  for (const ch of r) m = (m * 10 + +ch) % 97
  return m === 1
}
// saisie : on garde le préfixe pays (MG / FR) et on regroupe par 4
export const ibanPlaceholder = (cc) => cc + 'XX' + (IBAN_SEP + 'XXXX').repeat(5) + IBAN_SEP + 'XXX'
