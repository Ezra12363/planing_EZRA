// Téléphone au format international avec le drapeau de l'indicatif
import { FLAGS, natSort } from '../data'

const DIAL = Object.fromEntries(('261MG 262RE 230MU 248SC 269KM 33FR 32BE 41CH 44GB 49DE 39IT 34ES 351PT 31NL 1US 7RU 86CN 91IN 81JP 82KR 66TH 84VN 62ID 63PH 60MY 65SG 92PK 27ZA 254KE 255TZ 258MZ 221SN 225CI 237CM 212MA 213DZ 216TN 20EG 234NG 243CD 250RW 251ET 971AE 966SA 961LB 90TR 55BR 54AR 52MX 61AU 64NZ').split(' ').map((s) => [s.replace(/\D/g, ''), s.replace(/\d/g, '')]))

// un numéro commençant par 0 est un numéro malgache → +261
export const telTxt = (tel) => { const t = String(tel || '').trim(); return /^0\d/.test(t) ? '+261 ' + t.slice(1) : t }

export default function Phone({ tel, flag = true }) {
  const t = telTxt(tel), d = t.replace(/\D/g, '')
  const k = t.startsWith('+') ? DIAL[d.slice(0, 3)] || DIAL[d.slice(0, 2)] || DIAL[d.slice(0, 1)] : null
  return <span className="tel">{flag && k && FLAGS[k] ? <span className="flag sm" style={{ background: FLAGS[k].bg }} title={FLAGS[k].n} /> : null}{t || '—'}</span>
}

const CODE = Object.fromEntries(Object.entries(DIAL).map(([d, k]) => [k, d]))
const Fl = ({ k }) => <span className="flag sm" style={{ background: (FLAGS[k] || FLAGS.MG).bg }} />

// liste déroulante avec drapeaux (un <select> ne peut pas les afficher)
export function Pick({ value, codes, onChange }) {
  const keys = natSort(Object.keys(FLAGS).filter((k) => !codes || CODE[k]))
  const txt = (k) => (codes ? '+' + CODE[k] : (FLAGS[k] || {}).lab || '—')
  return (
    <details className="pick">
      <summary><Fl k={value} />{txt(value)} ▾</summary>
      <div>{keys.map((k) => <button type="button" key={k} onClick={(e) => { onChange(k); e.currentTarget.closest('details').open = false }}><Fl k={k} />{FLAGS[k].lab}{codes ? ' +' + CODE[k] : ''}</button>)}</div>
    </details>
  )
}

export function PhoneInput({ value, fl, onChange }) {
  const v = /^0\d/.test(value || '') ? '+261 ' + value.slice(1) : value || ''
  const code = v.startsWith('+') ? [3, 2, 1].map((n) => v.slice(1, 1 + n)).find((c) => DIAL[c]) : null
  const k = code ? DIAL[code] : CODE[fl] ? fl : 'MG'
  const rest = code ? v.slice(code.length + 1).replace(/^ /, '') : v
  return (
    <span className="telin">
      <Pick codes value={k} onChange={(n) => onChange('+' + CODE[n] + ' ' + rest)} />
      <input type="tel" aria-label="Numéro de téléphone" value={rest} placeholder="34 00 000 00" onChange={(e) => onChange('+' + CODE[k] + ' ' + e.target.value.replace(/[^\d ]/g, '').replace(/^0/, ''))} />
    </span>
  )
}
