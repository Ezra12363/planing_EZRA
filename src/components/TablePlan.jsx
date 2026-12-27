// Plan de table restaurant : 3 salles, tickets directs et réservations
import { useState } from 'react'
import '../start.css'
import { mgNow, tmc, parseHM } from '../data'

// [code, x, y, places, forme : t = table, r = ronde, b = bar]
export const ZONES = {
  'Salle principale': [['01', 10, 20, 4], ['02', 90, 20, 4], ['03', 170, 20, 4], ['04', 250, 20, 4], ['05', 330, 20, 4], ['06', 170, 150, 6], ['09', 280, 135, 6], ['R3', 400, 145, 6, 'r'], ['C6', 25, 215, 6], ['R2', 180, 260, 6, 'r'], ['R4', 300, 260, 6, 'r'],
    ['C2', 20, 410, 2], ['C4', 200, 410, 2], ['C5', 290, 410, 2], ['C6b', 380, 410, 2], ...[1, 2, 3, 4, 5, 6].map((n) => ['BC' + n, 600, 20 + n * 45, 1, 'b']), ['BG1', 660, 180, 6, 'b']],
  Terrasse: [['C29', 200, 20, 4], ['C210', 300, 20, 4], ['C211', 420, 20, 4], ['C212', 200, 340, 6], ['C213', 330, 340, 8], ['R214', 480, 340, 6, 'r'], ['BG215', 700, 190, 6, 'b'], ['BG216', 760, 300, 4, 'b'], ['BG217', 760, 110, 4, 'b'],
    ...[218, 219, 220, 221, 222].map((n, i) => ['BC' + n, 640, 110 + i * 46, 1, 'b']), ...[227, 228, 229, 230].map((n, i) => ['BC' + n, 690 + i * 50, 60, 1, 'b']), ...[226, 223, 224, 225].map((n, i) => ['BC' + n, 690 + i * 50, 370, 1, 'b'])],
  'Coin VIP': [['VIP316', 110, 95, 6, 'r'], ['VIP317', 300, 95, 6, 'r'], ['VIP318', 450, 95, 6, 'r'], ['BG320', 420, 260, 4, 'b'], ['BG322', 390, 330, 2, 'b'], ['BG319', 540, 330, 2, 'b']]
}
// décor : [x, y, largeur, hauteur, couleur, texte]
const W = '#403333', S = '#ab8f8f', P = '#6ccdf2'
const DECOR = {
  'Salle principale': [[10, 105, 480, 14, W], [10, 375, 480, 14, W], [590, 390, 260, 14, W], [590, 390, 14, 110, W], [670, 440, 0, 0, '', 'CUISINE'], [430, 40, 0, 0, '', 'Sortie'], [520, 15, 90, 40, S], [620, 10, 0, 0, '', '🌺🌺']],
  Terrasse: [[200, 130, 340, 140, P, 'Piscine'], [90, 0, 12, 110, W], [0, 115, 100, 12, W], [20, 40, 0, 0, '', '🚽 Toilette'], [20, 170, 0, 0, '', 'Douche'], [30, 300, 0, 0, '', '⬇ Sortie'], [560, 10, 0, 0, '', '🌺🌺🌺🌺🌺']],
  'Coin VIP': [110, 300, 450].flatMap((x) => [[x, 40, 100, 38, S], [x, 160, 100, 38, S]]).concat([[40, 45, 0, 0, '', '🌺'], [580, 60, 0, 0, '', '🌺'], [20, 250, 0, 0, '', '⬅ Sortie VIP'], [450, 350, 0, 0, '', 'BAR VIP']])
}
const read = () => { try { return JSON.parse(localStorage.getItem('zt-resa')) || [] } catch { return [] } }

// réservations de démonstration (jaune), ajoutées une seule fois par jour
const demoResa = () => {
  const list = read(), date = mgNow().iso
  try {
    if (localStorage.getItem('zt-resa-demo') === date) return list
    const extra = [['09', 'Rakoto Hery', 750], ['C4', 'Martin Claire', 1140], ['C29', 'Randria Paul', 720], ['C213', 'Rasolofo Hery', 1170], ['VIP318', 'Durand Lalaina', 1200]]
      .filter(([c]) => !list.some((r) => r.res === 'tbl-' + c && r.date === date))
      .map(([c, name, start], i) => ({ id: Date.now() + i, res: 'tbl-' + c, date, type: 'heure', nights: 1, start, end: start + 90, name }))
    const all = [...list, ...extra]
    localStorage.setItem('zt-resa', JSON.stringify(all))
    localStorage.setItem('zt-resa-demo', date)
    return all
  } catch { return list }
}

export default function TablePlan({ db, say, onTicket, onOpen }) {
  const [zone, setZone] = useState('Salle principale')
  const [date, setDate] = useState(() => mgNow().iso)
  const [list, setList] = useState(demoResa)
  const [sel, setSel] = useState(null)
  const [f, setF] = useState({ name: '', start: '12:00', end: '14:00' })
  const save = (l) => { setList(l); try { localStorage.setItem('zt-resa', JSON.stringify(l)) } catch { say('Enregistrement impossible sur cet appareil.', 'err') } }
  const tickets = (c) => (db.sales || []).filter((x) => x.table === c && x.date === date)
  const resas = (c) => list.filter((r) => r.res === 'tbl-' + c && r.date === date)
  const state = (c) => (tickets(c).some((x) => !x.fct) ? 'o' : resas(c).length ? 'r' : tickets(c).length ? 'p' : 'l')
  const STYLE = { o: ['#dc3545', '#fff'], r: ['#ffe066', '#222'], p: ['#2fa95c', '#fff'], l: ['#fff', '#222'] }
  const reserve = (e) => {
    e.preventDefault()
    const start = parseHM(f.start), end = parseHM(f.end)
    if (end <= start) return say('L’heure de fin doit suivre l’heure de début.', 'err')
    if (resas(sel).some((r) => r.start < end && r.end > start)) return say('Créneau déjà réservé.', 'err')
    save([...list, { id: Date.now(), res: 'tbl-' + sel, date, type: 'heure', nights: 1, start, end, name: f.name.trim() }])
    setF({ ...f, name: '' })
  }
  return (
    <main className="shop">
      <div className="row"><h2 className="grow">Plan de table restaurant</h2><input type="date" aria-label="Date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="btn ggreen" onClick={() => onTicket('Direct')}>+ Ticket direct</button></div>
      <div className="row">{Object.entries(ZONES).map(([z, t]) => (
        <button key={z} className={'btn grow' + (zone === z ? ' blue' : '')} onClick={() => setZone(z)}>{z} {[['o', '🔴'], ['l', '⚪'], ['p', '🟢'], ['r', '🟡']].map(([k, i]) => <small key={k}>{i}{t.filter((x) => state(x[0]) === k).length} </small>)}</button>
      ))}</div>
      <p>Cliquez sur une table pour ouvrir un ticket ou la réserver.</p>
      <div className="rs-scroll"><div style={{ position: 'relative', width: 960, height: 510, background: '#fff', color: '#222' }}>
        {DECOR[zone].map(([x, y, w, h, c, txt], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: w || undefined, height: h || undefined, background: c, fontWeight: 700, whiteSpace: 'nowrap', display: 'grid', placeItems: 'center' }}>{txt}</div>)}
        {ZONES[zone].map(([c, x, y, cap, k]) => {
          const st = state(c), bar = k === 'b', long = bar && c.startsWith('BG')
          return (
            <button key={c} onClick={() => setSel(c)} title={c + ', ' + cap + ' places'} style={{ position: 'absolute', left: x, top: y, width: long ? (c === 'BG215' || c === 'BG322' || c === 'BG319' ? 50 : 110) : bar ? 42 : 70, height: c === 'BG215' ? 180 : c === 'BG1' ? 230 : c === 'BG322' || c === 'BG319' ? 70 : bar ? 40 : 66,
              borderRadius: k === 'r' || (bar && !long) ? '50%' : 6, border: '3px solid #999', background: STYLE[st][0], color: STYLE[st][1], fontSize: bar ? 11 : 13, padding: 0, cursor: 'pointer' }}>
              <b>{c.replace('6b', '6')}</b>{!bar && <><br />{cap}P</>}
            </button>
          )
        })}
      </div></div>
      {sel && <div className="veil" onClick={() => setSel(null)}><form className="card win" onClick={(e) => e.stopPropagation()} onSubmit={reserve}>
        <div className="row"><h3 className="grow">Table {sel}</h3><button type="button" className="btn" onClick={() => setSel(null)}>Fermer</button></div>
        {tickets(sel).map((t) => <button type="button" className="btn" key={t.id} onClick={() => onOpen(t)}>Ouvrir le ticket {t.tk}{t.fct ? ' (facturé)' : ''}</button>)}
        <button type="button" className="btn ggreen" onClick={() => { onTicket(sel); setSel(null) }}>+ Nouveau ticket</button>
        {resas(sel).map((r) => <div className="row" key={r.id}><span className="grow">{tmc(r.start)}–{tmc(r.end)} {r.name}</span><button type="button" className="btn danger" onClick={() => save(list.filter((x) => x.id !== r.id))}>Annuler la réservation</button></div>)}
        <input required placeholder="Nom du client" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="row">{[['start', 'De'], ['end', 'À']].map(([k, l]) => <label key={k}>{l} <input type="time" required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}</div>
        <button className="btn blue">Réserver</button>
      </form></div>}
    </main>
  )
}
