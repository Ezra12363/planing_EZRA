import zebu from '../assets/zebutech.png'

// Fond animé du menu : hexagones, petites formes et logo en filigrane (SVG, léger)
const hex = (x, y, r) => Array.from({ length: 6 }, (_, i) => `${(x + r * Math.cos(i * Math.PI / 3)).toFixed(1)},${(y + r * Math.sin(i * Math.PI / 3)).toFixed(1)}`).join(' ')
// [x, y, rayon, opacité]
const HEX = [[40, 190, 95, .42], [215, 120, 80, .32], [130, 300, 80, .36], [330, 200, 70, .2], [50, 520, 65, .22], [45, 650, 50, .4], [150, 705, 50, .25],
  [700, 60, 80, .24], [810, 130, 80, .3], [920, 45, 80, .38], [1360, 40, 60, .24], [1205, 140, 55, .55], [1280, 205, 55, .42], [1365, 150, 50, .45], [1125, 205, 55, .3],
  [1210, 275, 55, .25], [1360, 290, 55, .35], [1290, 345, 55, .22], [1075, 560, 105, .36], [990, 690, 105, .5], [1165, 750, 105, .3], [1340, 580, 100, .34], [1260, 700, 90, .42]]
// logos en filigrane : [x, y, taille]
const LOGOS = [[250, 690, 120], [500, 620, 130], [830, 700, 140], [1230, 330, 100], [690, 330, 90], [1330, 560, 90]]
// petites formes : [type, x, y]
const BITS = [['o', 75, 90], ['+', 240, 55], ['x', 330, 115], ['o', 385, 40], ['x', 500, 55], ['d', 80, 240], ['o', 205, 150], ['d', 360, 285], ['+', 215, 405], ['o', 230, 515],
  ['x', 245, 600], ['o', 90, 725], ['d', 30, 665], ['+', 440, 760], ['o', 560, 735], ['d', 635, 725], ['x', 705, 750], ['+', 800, 745], ['o', 945, 745], ['d', 1150, 55], ['o', 1215, 130], ['x', 1395, 390], ['o', 1415, 560]]
const BIT = { o: <circle r="14" />, '+': <path d="M-8 0H8M0-8V8" />, x: <path d="M-6-6 6 6M6-6-6 6" />, d: <path d="M0-9 9 0 0 9-9 0Z" /> }

export default function Hexa() {
  return (
    <svg className="hx-bg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hx-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bfead4" />
          <stop offset=".55" stopColor="#9fd6bb" />
          <stop offset="1" stopColor="#86c6a6" />
        </linearGradient>
      </defs>
      <rect width="1440" height="800" fill="url(#hx-sky)" />
      <g fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="2.5">
        <path className="hx-slide" d="M1460 100H1080L950 400 1080 700H1460" />
        <path className="hx-slide b" d="M1460 100H1130L1000 400 1130 700H1460" />
      </g>
      {HEX.map(([x, y, r, o], i) => <polygon key={i} className="hx-cell" points={hex(x, y, r - 3)} fill="#fff" fillOpacity={o} style={{ animationDelay: `${-(i * 1.3) % 9}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
      {LOGOS.map(([x, y, s], i) => <g key={i} className="hx-float" style={{ animationDelay: `${-i * 2}s` }}>
        <polygon points={hex(x, y, s * .65)} fill="#fff" fillOpacity=".18" />
        <image href={zebu} x={x - s / 2} y={y - s / 2} width={s} height={s} opacity=".16" style={{ mixBlendMode: 'multiply' }} />
      </g>)}
      <g fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
        {BITS.map(([t, x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><g className="hx-bit" style={{ animationDelay: `${-i * .9}s`, animationDuration: `${5 + (i % 4)}s` }}>{BIT[t]}</g></g>)}
      </g>
    </svg>
  )
}
