// Couleur de chaque icône, reconnue d'après son dessin (les teintes sont dans styles.css)
import { Children } from 'react'

const RULES = [
  ['M2 12s4-7', 'blue'], ['M4 20h4', 'orange'], ['M3 11l9-8', 'green'],
  ['M5.6 5.6', 'red'], ['M9 9l6 6', 'red'], ['M6 6l12 12', 'red'], ['M4 7h16', 'red'], ['M9 21H5', 'red'], ['M12 21s7', 'red'],
  ['M5 12l4.5', 'green'], ['M5 12h14', 'green'], ['M8 12.5', 'green'],
  ['M3 10h', 'violet'], ['M5 15V6', 'violet'], ['M3 5h18l-7', 'violet'],
  ['M4 21c0-4 3.6-7', 'teal'], ['M2.5 20', 'pink'], ['M2.5 10h19', 'teal'], ['M12 8v13', 'pink'],
  ['M20.6 13.4', 'amber'], ['M12 3l8 4.5', 'orange'], ['M3 4h2', 'green'], ['M9 6h11', 'blue'], ['M3 6h6l2', 'amber'],
  ['M19.4 15', 'slate'], ['M20 20l-4-4', 'blue'], ['M12 7v4', 'blue'], ['M12 8v8', 'blue'],
  ['M4 6h16', 'green'], ['M5 20V11', 'violet'], ['M12 2v3', 'slate'], ['M15 5l-7', 'green'], ['M9 5l7', 'green'], ['M6 9l6', 'green'], ['M6 15l6', 'green'], ['M11 6l-6', 'green'], ['M13 6l6', 'green']
]

const paths = (nodes) => Children.toArray(nodes).map((n) => (n && n.props ? (n.props.d || '') + paths(n.props.children) : '')).join(' ')

export default function iconClass(children) {
  const d = paths(children), r = RULES.find(([k]) => d.includes(k))
  return r ? 'ic ic-' + r[1] : undefined
}
