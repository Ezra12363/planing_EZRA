// Fond animé : grandes vagues vertes qui ondulent doucement (SVG, aucune image à télécharger)
export default function Waves() {
  return (
    <svg className="st-bg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wv-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c7a52" />
          <stop offset=".5" stopColor="#4aa87c" />
          <stop offset="1" stopColor="#c4e8d5" />
        </linearGradient>
        <linearGradient id="wv-band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f6b44" />
          <stop offset="1" stopColor="#8fd3b0" />
        </linearGradient>
        <linearGradient id="wv-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".6" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity=".1" />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#wv-sky)" />
      <g className="wv wv1">
        <path fill="url(#wv-band)" opacity=".55" d="M-200 250C120 190 380 330 700 330S1220 120 1640 170V330C1260 300 1060 470 720 470S160 330-200 400Z" />
      </g>
      <g className="wv wv2">
        <path fill="url(#wv-light)" d="M-200 470C160 360 420 560 780 520S1300 250 1640 300V360C1300 340 1100 590 760 600S180 450-200 540Z" />
        <path fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" d="M520 345C760 340 940 210 1180 180S1520 210 1640 190" />
      </g>
      <g className="wv wv3">
        <path fill="url(#wv-band)" opacity=".5" d="M-200 520C200 470 460 690 860 700S1400 560 1640 600V1100H-200Z" />
        <path fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="2.5" d="M-200 510C200 460 460 680 860 690S1400 550 1640 590" />
      </g>
      <g className="wv wv4">
        <path fill="#fff" opacity=".2" d="M-200 720C140 640 500 780 820 830S1360 760 1640 690V1100H-200Z" />
        <path fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" d="M-200 610C120 600 420 700 640 900" />
      </g>
    </svg>
  )
}
