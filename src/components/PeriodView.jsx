import { addDays, dayInfo, mondayOf, MONTHS, FLAGS, STATUS, NOON, tm, fmt, ar, bookingAmt } from '../data'

// Colonnes de la période : un JOUR (semaine → mois), une SEMAINE (trimestre) ou un MOIS (semestre, année)
export const unitOf = (view) => (view === 'tri' ? 'week' : view === 'sem2' || view === 'an' ? 'month' : 'day')

function columns(view, start, n) {
  const unit = unitOf(view)
  const end = addDays(start, n - 1)
  if (unit === 'day') {
    return Array.from({ length: n }, (_, i) => {
      const d = dayInfo(addDays(start, i))
      return { key: d.iso, from: d.iso, to: d.iso, top: d.dow, sub: d.dm, we: d.we, title: d.long }
    })
  }
  const cols = []
  let from = start
  while (from <= end) {
    let next, top, sub
    if (unit === 'week') {
      next = addDays(mondayOf(from), 7)
    } else {
      const [y, m] = from.split('-').map(Number)
      next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    }
    const last = addDays(next, -1)
    const to = last > end ? end : last
    if (unit === 'week') {
      top = 'Sem. ' + dayInfo(from).dm
      sub = 'au ' + dayInfo(to).dm
    } else {
      top = MONTHS[+from.slice(5, 7) - 1]
      sub = from.slice(0, 4)
    }
    cols.push({ key: from, from, to, top, sub, we: false, title: top + ' ' + sub })
    from = next
  }
  return cols
}

const WIDTH = (view, n) => (unitOf(view) === 'week' ? 76 : unitOf(view) === 'month' ? 92 : n <= 7 ? 128 : n <= 15 ? 76 : n <= 21 ? 66 : 54)

export default function PeriodView({ view, start, n, ths, bks, blocks, filter, today, selTh, nameW, caW, showCA, canCA, onDay, onBooking, onRange, onTh }) {
  const unit = unitOf(view)
  const cols = columns(view, start, n)
  const cw = WIDTH(view, n)
  const wide = unit === 'day' && n <= 7           // semaine : heure + client ; plus long : heure seule
  const maxChips = 3
  const left = nameW + (showCA ? caW : 0)
  const end = addDays(start, n - 1)
  const shown = bks.filter((b) => b.date >= start && b.date <= end && (filter === 'all' || b.st === filter))

  const byTh = new Map()
  for (const b of shown) {
    if (!byTh.has(b.th)) byTh.set(b.th, [])
    byTh.get(b.th).push(b)
  }
  const inCol = (list, c) => list.filter((b) => b.date >= c.from && b.date <= c.to)
  const sum = (list) => list.reduce((a, b) => a + b.amt, 0)
  const open = (c, thId) => (unit === 'day' ? onDay(c.from, thId) : onRange(unit === 'week' ? 'sem' : 'mois', c.from))

  return (
    <div className="scroller per" tabIndex={0} role="region" aria-label="Planning de la période, thérapeutes par date">
      <div className="psheet" style={{ minWidth: left + cols.length * cw, '--cw': cw + 'px', '--nw': nameW + 'px', '--caw': caW + 'px', '--left': left + 'px' }}>
        <div className="phead">
          <div className="left">
            <div className="hl-name">Thérapeute</div>
            {showCA && <div className="hl-ca">CA période</div>}
          </div>
          {cols.map((c) => (
            <button type="button" key={c.key} className={'pcol' + (c.we ? ' we' : '') + (today >= c.from && today <= c.to ? ' now' : '')} title={c.title} onClick={() => open(c)}>
              <b>{c.top}</b><span>{c.sub}</span>
            </button>
          ))}
        </div>

        {ths.map((t) => {
          const mine = byTh.get(t.id) || []
          return (
            <div className={'prow' + (selTh === t.id ? ' sel' : '')} id={'prow-' + t.id} key={t.id}>
              <div className="left">
                <button type="button" className="c-name" onClick={() => onTh(t.id)} aria-label={'Profil de ' + t.name}>
                  <span className="flag" style={{ background: FLAGS[t.fl].bg }} title={FLAGS[t.fl].n} />
                  <span className="nm"><b>{t.name}</b><small className={t.ok ? '' : 'out'}>{t.ok ? t.age + ' ans' : 'NON · ne travaille pas'}</small></span>
                </button>
                {showCA && <div className="c-ca">{fmt(sum(mine))}<small>{mine.length + ' rés.'}</small></div>}
              </div>
              {cols.map((c) => {
                const list = inCol(mine, c)
                const bl = unit === 'day' ? blocks.filter((x) => x.th === t.id && c.from >= x.from && c.from <= x.to) : []
                const cls = 'pcell' + (c.we ? ' we' : '') + (today >= c.from && today <= c.to ? ' now' : '') + (!t.ok && !list.length ? ' off' : '')
                return (
                  <div key={c.key} className={cls} onClick={() => open(c, t.id)}>
                    {bl.map((x) => (
                      <span key={x.id} className={'pblk ' + (x.sm < NOON ? 'am' : 'pm')} title={'Indisponible ' + tm(x.sm) + ' – ' + tm(x.em) + (x.reason ? ' · ' + x.reason : '')}>
                        {wide ? 'Indispo ' + tm(x.sm) + '–' + tm(x.em) : 'Ind.'}
                      </span>
                    ))}
                    {unit === 'day' && list.slice(0, maxChips).map((b) => (
                      <button type="button" key={b.id} className={'pchip ' + b.st} onClick={(e) => { e.stopPropagation(); onBooking(b) }}
                        title={tm(b.sm) + ' – ' + tm(b.sm + b.dm) + ' · ' + b.name + (b.q ? ' · ' + b.q : '') + ' · ' + STATUS[b.st].n + ' · ' + ar(b.amt)}>
                        <b>{tm(b.sm)}</b>{wide && <span>{b.name}</span>}
                      </button>
                    ))}
                    {unit === 'day' && list.length > maxChips && <span className="pmore">+{list.length - maxChips}</span>}
                    {unit !== 'day' && list.length > 0 && (
                      <span className="pagg">
                        <b>{list.length} rés.</b>
                        {canCA && <small>{fmt(sum(list) / 1000)} k</small>}
                      </span>
                    )}
                    <button type="button" className="popen" aria-label={'Ouvrir ' + t.name + ', ' + c.title} onClick={(e) => { e.stopPropagation(); open(c, t.id) }} />
                  </div>
                )
              })}
            </div>
          )
        })}

        <div className="pfoot">
          <div className="left"><span>{canCA ? 'Réservations · CA' : 'Réservations'}</span></div>
          {cols.map((c) => {
            const list = inCol(shown, c)
            return (
              <div className="ptot" key={c.key}>
                <span className="pill b">{list.length}</span>
                {canCA && <span className="pill c">{list.length ? fmt(sum(list) / 1000) + ' k' : '0'}</span>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export const withAmt = (bks, clOf) => bks.map((b) => ({ ...b, amt: bookingAmt(b), name: (clOf(b.cl) || {}).name || '?' }))
