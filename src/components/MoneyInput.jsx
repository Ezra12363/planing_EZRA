import { useState } from 'react'
import { money, parseMoney } from '../currency'

// Champ de saisie d'un montant : valeur stockée en MGA, affichée / saisie dans la devise choisie.
export default function MoneyInput({ value, onChange, ...rest }) {
  const [txt, setTxt] = useState(null)
  return (
    <input
      inputMode="decimal"
      {...rest}
      value={txt ?? money(value)}
      onFocus={(e) => { setTxt(money(value).replace(/\u00a0/g, '')); const t = e.target; setTimeout(() => { try { t.select() } catch { /* ignoré */ } }, 0) }}
      onChange={(e) => { setTxt(e.target.value); onChange(parseMoney(e.target.value)) }}
      onBlur={() => setTxt(null)}
    />
  )
}
